# 006 — GA4 consent and opt-out

**Status:** Current (product default: opt-in)
**Date:** 2026-11-29

## Context

Meguruto's production HTML previously requested the GA4 script on every page load. The product also sends a limited set of signup events to GA4 and keeps an internal recommendation analytics queue. This decision covers GA4 and the recommendation queue. PostHog work is tracked separately.

The public English and Japanese homepages also serve the Cloudflare Web Analytics performance beacon. It can load before a visitor chooses whether to enable GA4. Cloudflare documents that its [performance beacon](https://developers.cloudflare.com/speed/observatory/rum-beacon/) does not access cookies or browser storage. The Privacy Policy discloses it separately.

## Options considered

1. **Opt-in:** keep GA4 unloaded until the visitor accepts, save accept/decline, and let the visitor change the choice later.
2. **Opt-out:** load GA4 by default and stop after the visitor declines.
3. **Consent Mode only:** load Google's tag before a choice with analytics storage denied, then update consent later.

## Decision

Use **opt-in**. Unknown, corrupt, or inaccessible consent state means no analytics. The default is held in one exported constant, `ANALYTICS_CONSENT_DEFAULT`, in [`AnalyticsConsent.ts`](../../src/shared/services/analytics/AnalyticsConsent.ts); changing that constant to `"opt-out"` changes the product default in one place.

The browser stores an explicit `granted` or `denied` choice under `meguruto-analytics-consent`. The non-modal banner presents Accept and Decline with equal visual weight. Settings provides an immediate switch to review or withdraw the choice. GA4's script and configuration are created only after a stored grant. Withdrawal sets `ga-disable-G-5QKWZM9190`, sends denied Consent Mode v2 updates to the already-loaded tag, and blocks further calls from Meguruto. Advertising storage and personalization signals remain denied. No GA4 event types were added.

The existing recommendation analytics service also no-ops until consent is granted. It purges queued analytics events and app analytics identifiers on startup without consent and when consent is withdrawn. The new consent choice replaces the previous recommendation-only setting. An explicit grant enables recommendation analytics even if the browser still holds the old opt-out value. Account and trip functions continue to work independently of analytics.

## APPI and GDPR considerations — not legal advice

The Personal Information Protection Commission of Japan describes browsing history and location information related to an individual as examples of personal-related information under APPI. Whether a particular cookie identifier or analytics record is personal information, and what obligations apply to a third-party transfer, can depend on identifiability and the recipient's ability to link the data. See the PPC's [FAQ on personal-related information](https://www.ppc.go.jp/all_faq_index/faq2-q2-8/).

The European Commission says GDPR can apply to an organization outside the EU when it offers goods or services to people in the EU or monitors their behavior there. Its consent guidance describes consent as freely given, specific, informed, and unambiguous, with a right to withdraw. Whether GDPR, ePrivacy rules, or any particular legal basis applies to a given Meguruto visitor and analytics setup requires a fact-specific legal review. See the Commission's [GDPR scope guidance](https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/application-gdpr_en) and [consent guidance](https://commission.europa.eu/law/law-topic/data-protection/information-individuals_en).

GA4's documented default collection includes user and session statistics, approximate geolocation, and browser/device information; it can also collect page location and referrer values. See Google's [GA4 data collection documentation](https://support.google.com/analytics/answer/11593727?hl=en) and [event parameter reference](https://support.google.com/analytics/table/13594742?rd=1). The Google Analytics property's retention setting is not configured in this client repository and was not inspected as part of this change. The public Privacy Policy says that retention is controlled in the Google Analytics property; the owner should verify that setting.

## What would change this decision

The owner may choose opt-out after reviewing the served jurisdictions, Google Analytics property settings, and policy copy. That change should update the single default constant and preserve an explicit way to withdraw. A vendor migration to PostHog should keep the consent interface vendor-neutral and reassess storage, event fields, retention, and disclosures before enabling the new provider.

## Related work

- [KAI-253 — Decide GA4 consent and opt-out requirements](https://linear.app/kaihatsu-studio/issue/KAI-253/decide-ga4-consent-and-opt-out-requirements-for-meguruto)
- [KAI-332 — Decide and ship GA4 consent and opt-out](https://app.notion.com/p/424184241fac81f39e24daa3f922f104?pvs=204)
- [KAI-400 — Add PostHog product analytics, funnels and retention](https://app.notion.com/p/424184241fac813b8cfdcad6d7206d1f?pvs=204)
- [KAI-401 — Gate analytics on consent and update the APPI privacy notice](https://app.notion.com/p/424184241fac81d2adadf932e6773c79?pvs=204)
