import {
  apiJson,
  enforceJsonPostGuards,
  readBoundedText,
  versionedApi,
  withApiQuota,
} from "../_request-guards.js";

const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const DESTINATION = /^[a-z0-9][a-z0-9-]{0,119}$/;
const COOKIE = "__Secure-meguruto-ballot";

export const onRequestPost = versionedApi(async ({ request, env }) => {
  const rejected = enforceJsonPostGuards(request);
  if (rejected) return rejected;
  const body = await readBoundedText(request, 1024);
  if (!body.ok) return apiJson({}, 400);
  let input;
  try {
    input = JSON.parse(body.text);
  } catch {
    return apiJson({}, 400);
  }
  const create = input?.action === "create";
  if (
    !create &&
    !(
      (input?.action === "read" || input?.action === "vote") &&
      typeof input.token === "string" &&
      UUID.test(input.token) &&
      (input.action === "read" ||
        (typeof input.choice === "string" && DESTINATION.test(input.choice)))
    )
  )
    return apiJson({}, 400);

  const policy = {
    scope: create ? "shortlist-create" : "shortlist-ballot",
    limit: create ? 10 : 45,
    windowMs: 60000,
  };
  return withApiQuota(request, policy, () =>
    handlePoll(request, env, input, create),
  );
});

async function handlePoll(request, env, input, create) {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_PUBLISHABLE_KEY } =
    env;
  if (
    !SUPABASE_URL ||
    !SUPABASE_SERVICE_ROLE_KEY ||
    !SUPABASE_PUBLISHABLE_KEY
  ) {
    return apiJson({}, 503);
  }

  let rpc = "shortlist_poll_ballot";
  let args;
  let headers = {};
  try {
    if (create) {
      const choices = input.choices;
      if (
        !Array.isArray(choices) ||
        choices.length < 2 ||
        choices.length > 3 ||
        new Set(choices).size !== choices.length ||
        !choices.every((id) => typeof id === "string" && DESTINATION.test(id))
      ) {
        return apiJson({}, 400);
      }
      const authorization = request.headers.get("Authorization");
      if (!authorization?.startsWith("Bearer ")) return apiJson({}, 401);
      const account = await fetch(new URL("/auth/v1/user", SUPABASE_URL), {
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: authorization,
        },
        signal: AbortSignal.timeout(4000),
      });
      if (account.status === 401 || account.status === 403)
        return apiJson({}, 401);
      if (!account.ok) return apiJson({}, 503);
      const owner = await account.json();
      if (!UUID.test(owner?.id ?? "") || owner.is_anonymous)
        return apiJson({}, 401);
      const destinations = await Promise.all(
        choices.map((id) =>
          env.ASSETS.fetch(
            new URL(`/data/destinations/${id}.json`, request.url),
          ),
        ),
      );
      if (
        destinations.some(
          (asset) =>
            !asset.ok ||
            !asset.headers.get("Content-Type")?.includes("application/json"),
        )
      ) {
        return apiJson({}, 400);
      }
      rpc = "create_shortlist_poll";
      args = { poll_owner: owner.id, poll_choices: choices };
    } else {
      const cookie = request.headers
        .get("Cookie")
        ?.split(/;\s*/)
        .find((part) => part.startsWith(`${COOKIE}=`))
        ?.slice(COOKIE.length + 1);
      const voter = cookie && UUID.test(cookie) ? cookie : crypto.randomUUID();
      headers = {
        "Set-Cookie": `${COOKIE}=${voter}; Path=/api/shortlist-poll; Max-Age=604800; HttpOnly; Secure; SameSite=Strict`,
      };
      args = {
        poll_token: input.token,
        voter_id: voter,
        picked: input.action === "vote" ? input.choice : null,
      };
    }

    const response = await fetch(new URL(`/rest/v1/rpc/${rpc}`, SUPABASE_URL), {
      method: "POST",
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return apiJson({}, response.status === 400 ? 400 : 503);
    const data = await response.json();
    if (data === null) return apiJson({}, 404);
    return apiJson(data, 200, headers);
  } catch {
    return apiJson({}, 503);
  }
}
