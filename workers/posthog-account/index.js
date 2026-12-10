const INGEST_URL = "https://eu.i.posthog.com/i/v1/analytics/events";
const API_URL = "https://eu.posthog.com/api/projects";

async function captureEvent({ accountId, token, event, properties }) {
  if (!token) throw new Error("Missing PostHog capture token");
  const uuid = crypto.randomUUID();
  const now = new Date().toISOString();
  const response = await fetch(INGEST_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "Meguruto analytics",
      "PostHog-Sdk-Info": "meguruto-worker/1.0.0",
      "PostHog-Request-Id": crypto.randomUUID(),
      "PostHog-Attempt": "1",
      "PostHog-Request-Timestamp": now,
    },
    body: JSON.stringify({
      created_at: now,
      batch: [
        {
          uuid,
          event,
          distinct_id: accountId,
          timestamp: now,
          options: { process_person_profile: true },
          properties: { ...properties, $geoip_disable: true },
        },
      ],
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("PostHog capture request failed");
  const result = (await response.json()).results?.[uuid];
  if (
    typeof result?.result !== "string" ||
    result.result === "drop" ||
    result.result === "retry"
  ) {
    throw new Error("PostHog did not store the event");
  }
  return result.details !== "person_processing_disabled";
}

export class PostHogAccount {
  constructor(ctx) {
    this.storage = ctx.storage;
    this.pending = Promise.resolve();
  }

  fetch(request) {
    // A deletion shares the same queue as captures on every tab and device.
    // Keep the queue occupied until PostHog acknowledges the request.
    const result = this.pending.then(() => this.handle(request));
    this.pending = result.catch(() => {});
    return result;
  }

  async handle(request) {
    const { pathname } = new URL(request.url);
    if (request.method !== "POST") return new Response(null, { status: 405 });
    const body = await request.json();

    try {
      if (pathname === "/capture") return await this.capture(body);
      if (pathname === "/erase") return await this.erase(body);
      return new Response(null, { status: 404 });
    } catch {
      // The Pages caller receives only the status. Provider response bodies
      // can contain account data and must never be logged.
      return new Response(null, { status: 502 });
    }
  }

  async capture({ accountId, token, event, properties }) {
    if (await this.storage.get("blocked")) {
      return new Response(null, { status: 410 });
    }
    const personProcessing = await captureEvent({
      accountId,
      token,
      event,
      properties,
    });
    await this.storage.put("acceptedCapture", true);
    if (!personProcessing) await this.storage.put("unprofiledCapture", true);
    return new Response(null, { status: 204 });
  }

  async erase({ accountId, projectId, key, token }) {
    if (await this.storage.get("erasureQueued")) {
      return Response.json({ queued: true });
    }
    // Write the fence before contacting PostHog. Failed erasures can be
    // retried while a stale authenticated device remains fenced out.
    await this.storage.put("blocked", true);
    const personUrl = `${API_URL}/${projectId}/persons/`;
    const headers = {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    };
    const acceptedCapture = await this.storage.get("acceptedCapture");
    if (acceptedCapture && !(await this.storage.get("profileObserved"))) {
      const lookup = new URL(personUrl);
      lookup.searchParams.set("distinct_id", accountId);
      const response = await fetch(lookup, {
        headers,
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) throw new Error("Unavailable profile lookup");
      const { results } = await response.json();
      if (!Array.isArray(results)) throw new Error("Invalid profile response");
      if (results.length === 0) {
        if (
          (await this.storage.get("unprofiledCapture")) &&
          !(await this.storage.get("profileRepairQueued"))
        ) {
          // PostHog can only erase these stored events once they have a
          // person profile. This internal $set is queued for erasure too.
          const personProcessing = await captureEvent({
            accountId,
            token,
            event: "$set",
            properties: { $set: {} },
          });
          if (personProcessing)
            await this.storage.put("profileRepairQueued", true);
        }
        throw new Error("PostHog profile is unavailable for erasure");
      }
      await this.storage.put("profileObserved", true);
    }

    const response = await fetch(`${personUrl}bulk_delete/`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        distinct_ids: [accountId],
        delete_events: true,
      }),
      signal: AbortSignal.timeout(5000),
    });
    const result = response.status === 202 ? await response.json() : null;
    if (
      !result ||
      !Array.isArray(result.deletion_errors) ||
      result.deletion_errors.length > 0 ||
      !Number.isInteger(result.persons_found) ||
      result.persons_found < 0 ||
      result.persons_found !== result.persons_queued_for_deletion ||
      (result.persons_found > 0 && result.events_queued_for_deletion !== true)
    ) {
      throw new Error("PostHog did not accept the deletion request");
    }
    const queued = Boolean(result.persons_found || acceptedCapture);
    if (queued) await this.storage.put("erasureQueued", true);
    return Response.json({ queued });
  }
}

// This Worker is invoked exclusively through its Pages binding.
export default { fetch: () => new Response(null, { status: 404 }) };
