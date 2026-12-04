const enc = new TextEncoder();

/** Compares every byte of the longer input; never returns early on a mismatch. */
export function timingSafeEqual(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  }
  return diff === 0;
}

export async function verifySlackRequest(
  secret: string,
  headers: Headers,
  rawBody: string,
  nowMs = Date.now(),
): Promise<boolean> {
  const ts = headers.get("x-slack-request-timestamp");
  const sig = headers.get("x-slack-signature");
  if (!ts || !sig || !/^\d+$/.test(ts)) return false;
  if (Math.abs(nowMs / 1000 - Number(ts)) > 300) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(`v0:${ts}:${rawBody}`),
  );
  const hex = [...new Uint8Array(mac)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return timingSafeEqual(`v0=${hex}`, sig);
}

export async function slackCall(
  token: string,
  method: string,
  body: unknown,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`https://slack.com/api/${method}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    return { ok: !!json.ok, error: json.error };
  } catch {
    return { ok: false, error: "network" };
  }
}

/** Ephemeral reply through the payload's response_url (no token needed). */
export async function respondEphemeral(
  responseUrl: string | undefined,
  text: string,
): Promise<void> {
  if (!responseUrl?.startsWith("https://hooks.slack.com/")) return;
  try {
    await fetch(responseUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        response_type: "ephemeral",
        replace_original: false,
        text,
      }),
    });
  } catch {
    // Nothing else to do: the user simply sees no reply.
  }
}

export type Block = { type: string; block_id?: string; [k: string]: unknown };

export const ACTIONS_BLOCK_ID = "review_actions";
export const LOOP_ACTIONS_BLOCK_ID = "loop_actions";

const context = (blockId: string, text: string): Block => ({
  type: "context",
  block_id: blockId,
  elements: [{ type: "mrkdwn", text }],
});

/** Replaces only the actions block with a status line; all other blocks untouched. */
export const retireActions = (blocks: Block[], text: string): Block[] =>
  blocks.map((b) =>
    b.block_id === ACTIONS_BLOCK_ID || b.block_id === LOOP_ACTIONS_BLOCK_ID
      ? context("review_status", text)
      : b,
  );

export const appendContext = (blocks: Block[], text: string): Block[] => [
  ...blocks,
  context(`review_feedback_${Date.now()}`, text),
];

export const slackTime = (): string => {
  const s = Math.floor(Date.now() / 1000);
  return `<!date^${s}^{date_short_pretty} {time}|${new Date(s * 1000).toISOString()}>`;
};

export function feedbackModal(
  n: number,
  privateMetadata: string,
): Record<string, unknown> {
  return {
    type: "modal",
    callback_id: "review_feedback_modal",
    title: { type: "plain_text", text: `Feedback #${n}` },
    submit: { type: "plain_text", text: "Send" },
    close: { type: "plain_text", text: "Cancel" },
    private_metadata: privateMetadata,
    blocks: [
      {
        type: "input",
        block_id: "fb",
        label: { type: "plain_text", text: `Feedback for PR #${n}` },
        element: {
          type: "plain_text_input",
          action_id: "text",
          multiline: true,
          max_length: 3000,
          placeholder: { type: "plain_text", text: "What should be changed?" },
        },
      },
    ],
  };
}
