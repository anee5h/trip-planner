/**
 * KAI-433: /editorial redirects to /qa inside the SPA, so it must sit behind
 * the same server-verifiable Cloudflare Access guard as /qa.
 */
import { onRequest as qaGuard } from "../e2e/[[path]].js";

export const onRequest = qaGuard;
