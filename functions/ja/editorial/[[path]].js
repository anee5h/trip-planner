/**
 * KAI-433: /ja/editorial redirects to /ja/qa inside the SPA, so it must sit
 * behind the same server-verifiable Cloudflare Access guard as /ja/qa.
 */
import { onRequest as qaGuard } from "../../e2e/[[path]].js";

export const onRequest = qaGuard;
