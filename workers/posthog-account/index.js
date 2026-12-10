const INGEST_URL = "https://eu.i.posthog.com/i/v0/e/";
const API_URL = "https://eu.posthog.com/api/projects";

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
    const response = await fetch(INGEST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: token,
        distinct_id: accountId,
        event,
        properties: {
          ...properties,
          $process_person_profile: true,
          $geoip_disable: true,
        },
        timestamp: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(5000),
    });
    // A successful legacy capture response acknowledges ingestion. Its
    // JSON status has varied across PostHog versions.
    if (!response.ok) {
      return new Response(null, { status: 502 });
    }
    await this.storage.put("acceptedCapture", true);
    return new Response(null, { status: 204 });
  }

  async erase({ accountId, projectId, key }) {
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
      if (!Array.isArray(results) || results.length === 0) {
        throw new Error("Accepted events are awaiting ingestion");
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
