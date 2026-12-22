# KAI-306: Follow-up Audit Ledger

This **append-only** ledger records source-adjudicated follow-ups for the frozen 20-ID audit and catalogue-maintenance edits outside that cohort. It sits beside the frozen 2026-10-08 audit (`destination-sample-audit.json/.md`), which is unchanged. `npm run audit:kai-306` reverses every ledger patch from the live catalogue and requires the exact pinned October 8 candidate bytes, so the historical replay stays reproducible and no unledgered catalogue change passes silently.

**Automated vs manual:** the script verifies kind-specific schemas, the hash chain, patch values and generated detail files. It does **not** re-fetch sources. PASS/FAIL results for the frozen 20-ID audit below remain manual adjudications against the cited source observations.

## Current adjudicated state

- Public-fact gate: **20 PASS / 0 FAIL** (2026-10-08 frozen result: 8 PASS / 12 FAIL).
- Still FAIL: none.
- KAI-306 is **not** complete: the 20-destination gate has not been independently reassessed.

## 1. PR A — operational facts, hours and localized copy (7 destinations)

- Date: 2026-10-16 · sources checked: 2026-10-16 · base `03eab1e82820d8d3ff4e0396ddcc217d32085a68`
- Related PR: PR A (kai-306-pr-a-operational-facts) (PR creation authorized by user; URL pending).
- Canonical SHA-256: `1a7f6fa064cb` → `1b2aaac01b82`.

**Automated validation**

- npm run sync-destination-details regenerated all 1,130 details; npm run check:catalog-sync confirmed byte-identical idempotence.
- npm run check:destination-models, npm run validate-destinations, npm run validate-destination-details and npm run validate:i18n passed.
- npm run test:kai-307-smoke passed (12 tests); KAI-307 Playwright release smoke passed 18 desktop and 18 mobile cases. The smoke asserts rendered EN/JA descriptions, hours, highlights, reservation text, admission applicability and forbidden stale copy for all seven PR A destinations.
- KAI-203, KAI-257 and KAI-219 audits passed. KAI-219 reports zero free-without-evidence admission facts.
- Targeted PR A and audit-cohort Vitest checks passed 83 tests across 9 files after the final copy/source edits, including versioned KAI-219E2/KAI-250/KAI-251/KAI-252 identity/admission follow-ups and KAI-260 Fushimi transition justification.
- npx tsc --noEmit -p tsconfig.app.json, npm run lint, npm run format:check and npm run build passed; lint/build emitted only non-blocking warnings.
- npm run audit:kai-306 verified exact frozen replay and the 7-record/56-field canonical follow-up chain; the original 8 PASS / 12 FAIL report is unchanged. Manual follow-up adjudication is 15 PASS / 5 FAIL; KAI-306 remains incomplete.
- Full Vitest suite run before the final Tower/Skytree copy-only adjustments: 5,502 passed, 2 skipped, 3 timed out. The three timed-out tests passed in isolated reruns (ExploreDefaultState: 32; KAI-292C4E prerequisite: 10); no assertion failures appeared in the full run. The final copy/source edits are covered by the 83 focused tests and 36 E2E cases above.

**Manual review**

- Official primary pages were opened and reviewed on 2026-10-16; observations are source-linked paraphrases, not copied page text.
- PASS/FAIL outcomes are manual adjudications of the listed findings, not an independent reassessment of the complete 20-destination public-fact gate.
- Matched EN/JA mobile/desktop screenshots are local review artifacts, not committed binaries. The user explicitly requested PR creation; visual/content review remains open on PR A, and no merge is authorized.

### fushimi-inari-taisha: FAIL → PASS

- Original finding: Classified as museum; unsupported 24-hour and admission assertions.
- Observation at check time: At origin/main, kind was museum; the rendered schedule claimed 24-hour access (with separate office hours), EN/JA copy still included an unsupported fixed trail length/count, and admission was marked not_applicable without a reviewed source establishing free general entry or a fee.
- Corrected fields: `kind`, `admission unavailable/source_missing; no fee/free-entry claim`, `businessHours/openingHours/openingHoursJa`, `description and highlights (EN/JA; no exact route length or gate count)`, `reservation copy (EN/JA)`, `notesJa removed`, `kind-derived comfort model output`.
- Audit-manifest follow-up: `scripts/audit/kai-219e2-candidates.json` · `identityFollowUp.kind.after` — "museum" → "shrine". The original cohort identity is preserved and the current category follows reviewed official shrine evidence.
- Audit-manifest follow-up: `scripts/audit/kai-219e2-candidates.json` · `state` — "not_applicable" → "unavailable". No reviewed official visitor page established a general-entry fee or free-entry assertion; the admission amount remains unavailable.
- Audit-manifest follow-up: `scripts/audit/kai-219e2-candidates.json` · `reasonCode` — "no_single_admission_product" → "source_missing". Replace the unsupported N/A reason with a current source-missing status; do not infer a zero cost.
- Audit-manifest follow-up: `scripts/audit/kai-250-candidates.json` · `identityFollowUp.kind.after` — "museum" → "shrine". The source-backed category correction is versioned separately from the cohort's historical identity value.
- Audit-manifest follow-up: `scripts/audit/kai-251-local-transport-manifest.json` · `identityFollowUp.kind.after` — "museum" → "shrine". The source-backed category correction is versioned separately from the cohort's historical identity value.
- Adjudication (manual): The category now identifies a shrine. Visiting hours and general-entry cost remain unknown; the detail surfaces preserve an unverified-hours warning and unavailable admission rather than imply 24-hour/free access. PASS means the unsupported claims were removed, not that those unknowns are verified.
- Source (2026-10-16): [https://inari.jp/en/](https://inari.jp/en/) — Official shrine site identifies Fushimi Inari Taisha as the head shrine of Inari; the reviewed visitor pages do not establish a general-entry fee or free-entry claim.
- Source (2026-10-16): [https://inari.jp/en/access/](https://inari.jp/en/access/) — Official access page was reviewed; it did not publish a shrine visiting-hours schedule or general admission price. No replacement hours or price are inferred.
- Source (2026-10-16): [https://inari.jp/en/request/](https://inari.jp/en/request/) — Official visitor guidance was reviewed; it did not publish a general admission price or 24-hour access schedule.
- Source (2026-10-16): [https://inari.jp/en/map/spot_07/](https://inari.jp/en/map/spot_07/) — Official map entry names the Senbon Torii feature; the displayed copy uses that name instead of an unsupported total gate count.
- Source (2026-10-16): [https://inari.jp/en/map/spot_01/](https://inari.jp/en/map/spot_01/) — Official map entry identifies Inariyama as a sacred site; no exact visitor-route length is inferred.
- Residual: Official visitor pages reviewed on 2026-10-16 did not establish shrine visiting hours or a general-entry price; keep hours unverified and admission unavailable/source_missing.

### dotonbori: FAIL → PASS

- Original finding: Classified as museum; unsupported district-wide hours.
- Observation at check time: At origin/main, kind was museum, the district carried a museum-style 09:30–17:00 schedule and Monday closure, English highlights were generic, Japanese reservation copy referred to general shrine visits, and its not_applicable admission fact still cited the association homepage whose fetch had failed.
- Corrected fields: `kind`, `businessHours/openingHours/openingHoursJa`, `description and highlights (EN/JA)`, `admission applicability remains not_applicable for the district; source provenance refreshed`, `reservation copy (EN/JA)`, `notesJa removed`, `kind-derived comfort model output`.
- Audit-manifest follow-up: `scripts/audit/kai-219e2-candidates.json` · `identityFollowUp.kind.after` — "museum" → "district". Preserve the cohort's originally recorded kind while recording the source-backed KAI-306 correction.
- Audit-manifest follow-up: `scripts/audit/kai-219e2-candidates.json` · `sourceUrls` — ["https://www.dotonbori.or.jp/en/"] → ["https://osaka-info.jp/en/spot/dotonbori/"]. Refresh the area identity/provenance link from the historically failed association homepage to the reviewed official Osaka tourism listing.
- Audit-manifest follow-up: `scripts/audit/kai-252-local-transport-manifest.json` · `identityFollowUp.kind.after` — "museum" → "district". The source-backed category correction is versioned separately from the cohort's historical identity value.
- Adjudication (manual): The kind is district, the museum schedule is removed, and local copy names attractions present on the reviewed official district page. Public streets are distinguished from businesses; individual venue hours and reservations remain venue-specific. The scoped not_applicable admission state is retained for the district itself, and its provenance now points to the reviewed official district listing rather than the failed association URL.
- Source (2026-10-16): [https://osaka-info.jp/en/spot/dotonbori/](https://osaka-info.jp/en/spot/dotonbori/) — Official Osaka tourism page describes Dotonbori as a shopping/entertainment district and canal-side area, calls out the Glico sign, three-dimensional signs, restaurants, takoyaki and Tonbori Riverwalk, and gives store-dependent hours rather than a district schedule.
- Residual: No single district-wide schedule is asserted; individual businesses may change hours and booking policies.

### meiji-jingu: FAIL → PASS

- Original finding: Incorrect 24-hour access claim; seasonal shrine hours.
- Observation at check time: At origin/main, the canonical hours field described sunrise-to-sunset, but localized detail hours still claimed 24-hour access; Japanese hours were English, reservation copy implied on-site tickets, highlights were generic, and the admission source URL pointed to a Shibuya tourism page.
- Corrected fields: `businessHours/openingHours/openingHoursJa`, `openingHoursMetadata`, `description and highlights (EN/JA)`, `admission source, checkedAt and basis`, `reservation copy (EN/JA)`.
- Adjudication (manual): Localized detail fields now agree with the official seasonal sunrise/sunset policy. A fixed time window is not derived; facilities inside remain separately scoped.
- Source (2026-10-16): [https://www.meijijingu.or.jp/en/visit/](https://www.meijijingu.or.jp/en/visit/) — Official visit page states the shrine is free of charge and its gates open with sunrise and close with sunset, provides a month-by-month table, and notes that facilities inside have shorter hours. The catalogue avoids a fixed clock range.
- Source (2026-10-16): [https://www.meijijingu.or.jp/en/about/](https://www.meijijingu.or.jp/en/about/) — Official about page identifies Meiji Jingu as a Shinto shrine in central Tokyo and names Emperor Meiji and Empress Shoken.
- Source (2026-10-16): [https://www.meijijingu.or.jp/en/whattosee/forest/](https://www.meijijingu.or.jp/en/whattosee/forest/) — Official forest page describes the forest surrounding the main shrine buildings; copy avoids an unsupported tree-count claim.
- Residual: Seasonal clock times remain on the official monthly table; inner-garden and museum schedules/fees are not asserted here.

### shibuya-crossing-hachiko: FAIL → PASS

- Original finding: Unsupported “world's busiest” superlative and 09:00–17:00 hours.
- Observation at check time: At origin/main, Shibuya Crossing was described with an unsupported world's-busiest claim and giant screens, carried 09:00–17:00 hours, and reservation copy referred to tickets for a public crossing.
- Corrected fields: `description and highlights (EN/JA)`, `businessHours/openingHours/openingHoursJa`, `reservation copy (EN/JA)`.
- Adjudication (manual): The unsupported ranking, screen copy and facility-style schedule are removed. EN/JA copy now describes the crossing and nearby Hachiko statue; no admission or booking is asserted for the public crossing.
- Source (2026-10-16): [https://www.gotokyo.org/en/spot/78/index.html](https://www.gotokyo.org/en/spot/78/index.html) — Official Tokyo tourism page describes pedestrians crossing the multi-cornered intersection from all directions and does not establish an opening schedule or world's-busiest ranking.
- Source (2026-10-16): [https://www.gotokyo.org/en/spot/86/index.html](https://www.gotokyo.org/en/spot/86/index.html) — Official Tokyo tourism page identifies the Hachiko statue near Shibuya Station as a meeting point.
- Residual: Nearby shops and facilities keep their own hours and reservation policies; these are not attributed to the crossing.

### hakone-town: FAIL → PASS

- Original finding: Unsupported 24-hour town-wide access; malformed Japanese highlights.
- Observation at check time: At origin/main, the town-wide hub claimed 24-hour access and the canonical JA highlights were generic/template copy; the reviewed editorial pilot also overrode the canonical Japanese highlight list with broad Lake Ashi/onsen/Owakudani labels.
- Corrected fields: `description (EN/JA)`, `businessHours/openingHours/openingHoursJa`, `highlights (JA; canonical content and reviewed editorial pilot)`, `reservation copy (EN/JA)`, `generic notes removed`.
- Application override (separate from canonical hash patches): `src/shared/data/editorialPilot.ts` · `EDITORIAL_PILOT.hakone-town.ja.highlights` — ["芦ノ湖","温泉","大涌谷"] → ["芦ノ湖の海賊船クルーズ","大涌谷","箱根彫刻の森美術館"]. PlaceCatalog gives the reviewed pilot precedence over canonical content.ja; the specific pilot highlights now match the sourced canonical list without replacing the reviewed Japanese description.
- Adjudication (manual): The town hub no longer claims a fixed or 24-hour schedule. EN/JA descriptions and highlights name distinct attractions, while venue hours and reservations remain operator-specific. The PlaceCatalog editorial pilot took precedence over canonical Japanese highlights, so only this destination's reviewed pilot highlights were aligned with the sourced canonical list; its reviewed Japanese description was preserved.
- Source (2026-10-16): [https://www.hakonenavi.jp/international/en/](https://www.hakonenavi.jp/international/en/) — Official Hakone tourism portal presents multiple areas and separately operated attractions; it does not publish a single town-wide visitor schedule.
- Source (2026-10-16): [https://www.hakonenavi.jp/international/en/spot/105](https://www.hakonenavi.jp/international/en/spot/105) — Official Hakone Sightseeing Cruise page identifies the Lake Ashi pirate-ship cruise and its ports, supporting the localized highlight without a numeric claim.
- Source (2026-10-16): [https://www.hakonenavi.jp/international/en/spot/99](https://www.hakonenavi.jp/international/en/spot/99) — Official Hakone tourism page identifies Owakudani as a visitor attraction; the Japanese pilot highlight names it directly.
- Source (2026-10-16): [https://www.hakonenavi.jp/international/en/spot/65](https://www.hakonenavi.jp/international/en/spot/65) — Official Hakone tourism page identifies the Hakone Open-Air Museum as a separate attraction; its individual schedule is not generalized to the town.
- Residual: Operating hours, fees and booking requirements remain specific to each attraction; no town-wide schedule or ticket is asserted.

### tokyo-tower-minato: FAIL → PASS

- Original finding: Main Deck hours conflict with operator information; identity/copy needs review.
- Observation at check time: At origin/main, Main Deck hours ended at 22:30 with last admission 22:00; EN copy claimed 332.9m and called the tower a post-war symbol, while JA copy was template text and highlights mixed facilities/features without source scope.
- Corrected fields: `businessHours/openingHours/openingHoursJa`, `openingHoursMetadata`, `description (EN/JA): align height to operator's 333m and remove unsupported post-war characterization`, `highlights/notes (EN/JA)`.
- Adjudication (manual): Main Deck hours now match the operator; EN/JA description uses the operator-rounded 333m height, removes the post-war characterization, and keeps Top Deck Tour separate without substituting its schedule.
- Source (2026-10-16): [https://en.tokyotower.co.jp/fee/](https://en.tokyotower.co.jp/fee/) — Official operator fee/business-hours page describes Tokyo Tower as 333m and lists Main Deck 09:00–23:00 with last admission 22:30; it notes congestion may close it earlier. The corrected schedule is scoped only to Main Deck.
- Source (2026-10-16): [https://tdt.tokyotower.co.jp/en/](https://tdt.tokyotower.co.jp/en/) — Official Top Deck Tour site describes a distinct tour experience; its schedule remains separate from Main Deck hours, and no other facility hours are asserted.
- Residual: Top Deck Tour and other facility schedules remain separate and are not asserted. Parking/reservation details were not re-audited in this scope.

### tokyo-skytree-sumida: FAIL → PASS

- Original finding: Fixed hours conflict with date-specific official calendar.
- Observation at check time: At origin/main, a fixed 08:00–22:00 schedule was attached to a venue whose operator publishes a date-specific calendar and can change hours; Japanese copy was template text and its adjacent Solamachi/Planetarium highlights lacked Tokyo Skytree Town scope.
- Corrected fields: `businessHours/openingHours/openingHoursJa`, `openingHoursMetadata`, `description and highlights (EN/JA; nearby Tokyo Skytree Town facilities explicitly scoped)`.
- Adjudication (manual): The fixed schedule is replaced with date-variable guidance and the operator calendar link. Japanese template copy now names the observation decks and scopes Solamachi/Planetarium TENKU as nearby Tokyo Skytree Town facilities; no single historical day's hours are generalized.
- Source (2026-10-16): [https://en.tokyo-skytree.jp/open-hours/](https://en.tokyo-skytree.jp/open-hours/) — Official operator hours page states hours may change without notice, gives last admission one hour before closing, and links a per-day calendar.
- Source (2026-10-16): [https://en.tokyo-skytree.jp/open-hours/day_hours/](https://en.tokyo-skytree.jp/open-hours/day_hours/) — Official date-specific calendar was reviewed; one day's schedule is not promoted as a fixed daily opening time.
- Source (2026-10-16): [https://en.tokyo-skytree.jp/](https://en.tokyo-skytree.jp/) — Official operator homepage names the 634m tower and its 350m/450m observation decks, with Mount Fuji visible on clear days.
- Source (2026-10-16): [https://en.tokyo-skytree.jp/floor/tembodeck_350/](https://en.tokyo-skytree.jp/floor/tembodeck_350/) — Official floor page identifies the Tembo Deck at 350m and says clear-day views span the Kanto Plain.
- Source (2026-10-16): [https://en.tokyo-skytree.jp/floor/tembogalleria/](https://en.tokyo-skytree.jp/floor/tembogalleria/) — Official floor page identifies the Tembo Galleria at 450m.
- Source (2026-10-16): [https://www.tokyo-solamachi.jp/](https://www.tokyo-solamachi.jp/) — Official Tokyo Solamachi site identifies the adjacent shopping complex and its 300-plus stores.
- Source (2026-10-16): [https://www.konicaminolta.com/planetarium/theaters/tenku/index.html](https://www.konicaminolta.com/planetarium/theaters/tenku/index.html) — Official Konica Minolta page identifies Planetarium TENKU as a separately operated attraction in TOKYO SKYTREE TOWN, not inside the tower.
- Residual: The per-day calendar is not machine-checked for a selected visit date; guests must consult the official calendar for their date.

## 2. Polish Fushimi hours copy and source Tokyo Tower illumination

- Date: 2026-10-21 · sources checked: 2026-10-21 · base `b7b6ba2ea6565985a17c01cb869349fcab188860`
- Related PR: [PR A follow-up (kai-306-pr-a-operational-facts)](https://github.com/anee5h/trip-planner/pull/492) (open).
- Canonical SHA-256: `1b2aaac01b82` → `4680b70b5463`.

**Automated validation**

- npm run audit:kai-306 — passed; verified 20 records, 7 changed, 56 field paths and the canonical SHA-256 chain.
- npm run check:catalog-sync — passed; second generation produced zero diff and all generated files are current.
- npm run check:kai-89-structured-templates — passed; audit snapshot is current.

**Manual review**

- Fushimi Inari official access and visitor-guidance pages checked on 2026-10-21; neither lists fixed shrine-ground visiting hours, so the copy states this without claiming 24-hour access.
- Tokyo Tower official Towerpedia and light-up pages checked on 2026-10-21; they support the night-illumination highlight and EN/JA field-specific source links.

### fushimi-inari-taisha: PASS → PASS

- Original finding: Hours text described the review process instead of giving a concise visitor-facing status.
- Observation at check time: The cited official access and visitor-guidance pages provide no fixed visiting-hours schedule for the shrine grounds; no specific schedule is asserted.
- Corrected fields: `businessHours/openingHours/openingHoursJa (EN/JA)`.
- Adjudication (manual): Reworded the hours to remove review-process language while keeping the schedule unknown and office/service schedules separate; no 24-hour claim was restored.
- Source (2026-10-21): [https://inari.jp/en/access/](https://inari.jp/en/access/) — Official access guidance gives transport directions and does not list fixed shrine-ground visiting hours.
- Source (2026-10-21): [https://inari.jp/en/request/](https://inari.jp/en/request/) — Official visitor guidance describes shrine-ground rules and does not list fixed visiting hours.
- Residual: A fixed shrine-ground visiting-hours schedule is not published on the cited official pages.

### tokyo-tower-minato: PASS → PASS

- Original finding: Night illumination highlight lacked a field-specific official source.
- Observation at check time: Official English and Japanese Tokyo Tower pages describe the Tower light-up, including its nightly Landmark Light presentation.
- Corrected fields: `highlights and content.en/content.ja.highlights source metadata`.
- Adjudication (manual): Kept the concise Night illumination highlight and added official EN/JA field-specific sources.
- Source (2026-10-21): [https://en.tokyotower.co.jp/plan/towerpedia/](https://en.tokyotower.co.jp/plan/towerpedia/) — Official Towerpedia describes Tokyo Tower lighting as Landmark Light and states that it switches off at midnight.
- Source (2026-10-21): [https://www.tokyotower.co.jp/lightup/](https://www.tokyotower.co.jp/lightup/) — Official Japanese light-up page describes the tower illumination and its sunset-to-midnight schedule.

## 3. PR #492 review — Fushimi admission evidence and date-aware opening hours

- Date: 2026-10-22 · sources checked: 2026-10-22 · base `9fbac8eea2cdd89e55219eb0f50ec20e221b910a`
- Related PR: [PR #492 review remediation](https://github.com/anee5h/trip-planner/pull/492) (Open; awaiting checks and required sign-off; merge remains unauthorized).
- Canonical SHA-256: `4680b70b5463` → `b830e1595282`.

**Automated validation**

- npm run sync-destination-details regenerated all 1,130 details after canonical edits; npm run check:catalog-sync confirmed a byte-identical second generation.
- Focused Vitest checks passed: 91 tests across six files, including date-aware Meiji evening itinerary, Dotonbori district anchor, and five bounded KAI-260 Fushimi budget estimates.
- npm run audit:kai-219 passed with zero free-without-evidence admission facts.
- npm run audit:kai-306 passed with the 3-entry canonical hash chain; npx tsc --noEmit -p tsconfig.app.json, npm run lint and npm run format:check passed.

**Manual review**

- The KANSAI Guide and Meiji Jingu official visitor page were reviewed on 2026-10-22; source observations are recorded below.
- The additional audit-wide hash-scope issue is recorded for follow-up; this PR keeps the existing 20-destination cohort boundary and does not change the ledger design.

### fushimi-inari-taisha: PASS → PASS

- Original finding: Admission was kept unavailable because the reviewed shrine pages did not state whether general entry is free.
- Observation at check time: The KANSAI Guide lists the shrine fee as free and its grounds as open year-round; the listing was updated 2026-06-23.
- Corrected fields: `admission: verified_free, ¥0–¥0, general_entry`.
- Adjudication (manual): The explicit regional tourism listing is accepted as source evidence for free general entry. The cost is bounded at ¥0–¥0; optional offerings and services remain outside this field.
- Source (2026-10-22): [https://www.the-kansai-guide.com/en/directory/item/11818/](https://www.the-kansai-guide.com/en/directory/item/11818/) — Official Kansai tourism listing explicitly says “[Fee] Free” and “Grounds open year-round”; the price field is scoped to general shrine entry.
- Residual: Voluntary offerings and separate services are excluded from the general-entry cost; the source does not provide a daily visiting-hours schedule.

### meiji-jingu: PASS → PASS

- Original finding: The fresh verifiedAt metadata classified sunrise-to-sunset text as verified, but the planner could not resolve a closing window and could schedule an evening visit after closing.
- Observation at check time: The official visitor page publishes opening and closing times for each month and notes that some facilities inside have shorter hours.
- Corrected fields: `openingHoursMetadata.monthlySchedule`, `planner date-aware schedule assessment and warning`.
- Adjudication (manual): Date-selected plans now use the published month-specific grounds schedule. Without a travel date, the verified descriptive hours remain visible with a scheduling warning.
- Source (2026-10-22): [https://www.meijijingu.or.jp/en/visit/](https://www.meijijingu.or.jp/en/visit/) — Official visitor page provides all 12 monthly opening and closing times, including October 05:40–16:40, and says some internal facilities have shorter hours.
- Residual: The monthly schedule covers the shrine grounds; shorter hours for facilities inside are not modeled as separate itinerary stops.

## 4. PR #492 follow-up — explicit Fushimi free-entry evidence marker

- Date: 2026-10-22 · sources checked: 2026-10-22 · base `799a9c5bdfa9c7ef14eea0199202fbe5bd9451f7`
- Related PR: [PR #492 review remediation](https://github.com/anee5h/trip-planner/pull/492) (Open; awaiting checks and required sign-off; merge remains unauthorized).
- Canonical SHA-256: `b830e1595282` → `7f96234e9e12`.

**Automated validation**

- npm run validate:catalog-fast passed with zero errors; the existing catalogue warnings remain non-blocking.
- Focused Vitest check for kai306PrAOperationalFacts.test.ts passed all 29 tests.
- npm run sync-destination-details regenerated the Fushimi detail file, and npm run check:catalog-sync confirmed generated catalogue consistency.
- npm run audit:kai-306 passed after recording this append-only entry, verifying the four-entry canonical hash chain.

**Manual review**

- The KANSAI Guide listing was re-reviewed on 2026-10-22; it explicitly labels the shrine fee free. The admission field remains limited to general shrine entry, excluding voluntary offerings and separate services.

### fushimi-inari-taisha: PASS → PASS

- Original finding: The regional tourism source supports free general entry, but the catalogue fast validator requires an explicit FREE_ENTRY marker in the evidence basis.
- Observation at check time: The KANSAI Guide lists the shrine admission fee as free and its grounds open year-round; its listing was updated 2026-06-23.
- Corrected fields: `admission.basis: explicit FREE_ENTRY marker with source and scope retained`.
- Adjudication (manual): The admission value remains verified_free at ¥0–¥0 for general entry; the explicit marker makes the cited free-entry evidence legible to the automated validator.
- Source (2026-10-22): [https://www.the-kansai-guide.com/en/directory/item/11818/](https://www.the-kansai-guide.com/en/directory/item/11818/) — Official Kansai tourism listing explicitly says “[Fee] Free” and “Grounds open year-round”; the price field is scoped to general shrine entry.
- Residual: Voluntary offerings and separate services remain excluded from the general-entry cost.

## 5. PR #538 — replace the deleted Nagasaki Peace Park hero image

- Date: 2026-12-01.
- Reason: The hero photo was deleted from Wikimedia Commons on 2026-11-28 because its subject is a sculpture still under copyright and Japanese freedom of panorama does not cover sculptures; the URL returns HTTP 404 and failed the scheduled Catalog Image Monitor. Replaced with a reviewed CC BY-SA 3.0 photo of the park's flower stairway that has no artwork as its subject, and updated the licence, attribution and source page to match.
- Related PR: [PR #538](https://github.com/anee5h/trip-planner/pull/538) (Open; awaiting checks and review).
- Canonical SHA-256: `7f96234e9e12` → `7ee829eb5409`.
- Revert: no.

- Source (2026-12-01): [https://commons.wikimedia.org/wiki/Commons:Deletion_requests/Files_in_Category:Peace,_Nagasaki_Peace_Park](https://commons.wikimedia.org/wiki/Commons:Deletion_requests/Files_in_Category:Peace,_Nagasaki_Peace_Park).
- Source (2026-12-01): [https://commons.wikimedia.org/wiki/File:Peace_park_-_panoramio_(1).jpg](<https://commons.wikimedia.org/wiki/File:Peace_park_-_panoramio_(1).jpg>).

### nagasaki-peace-park

- Changed paths: `heroImage`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

## 6. PR #538 — correct the Meganebashi photo credit to the displayed file

- Date: 2026-12-01.
- Reason: The hero shows File:Nagasaki_Meganebashi_M5257.jpg, but imageMetadata credited a different Commons file (Megane_Bridge_in_Nagasaki,_Japan,_20240815_1441_3704.jpg by Jakub Hałun, CC BY 4.0). With photo credits now visible on destination pages this would misattribute the photo. Corrected the licence, attribution and source page to the displayed file (Fg2, public domain); the hero image is unchanged. Raised in Devin's review of PR #538.
- Related PR: [PR #538](https://github.com/anee5h/trip-planner/pull/538) (Open; awaiting checks and review).
- Canonical SHA-256: `7ee829eb5409` → `98a5058b0d10`.
- Revert: no.

- Source (2026-12-01): [https://commons.wikimedia.org/wiki/File:Nagasaki_Meganebashi_M5257.jpg](https://commons.wikimedia.org/wiki/File:Nagasaki_Meganebashi_M5257.jpg).

### meganebashi-bridge-nagasaki

- Changed paths: `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

## 7. KAI-330 — source-backed annual closure periods

- Date: 2026-12-02.
- Reason: Reviewed all 31 records whose English businessHours, openingHours, notes, or reservation fields contain an explicit month/day closure range. Added source-backed annual windows for 29 of them. Iwami Ginzan was omitted because January 1 applies only to Ryugenji Mabu tunnel within the broad destination record; Hiroshima Castle was omitted because official dates conflict and the calendar range is year-specific. The KAI-306 frozen sample separately gains official windows for Nijo Castle and Osaka Castle.
- Related PR: [KAI-330 + KAI-338 closure and reservation data](https://github.com/anee5h/trip-planner/pull/544) (Open for review).
- Canonical SHA-256: `98a5058b0d10` → `2d4ba6ff4867`.
- Revert: no.

- Source (2026-12-02): [https://www.city.chiba.jp/zoo/guide/index.html](https://www.city.chiba.jp/zoo/guide/index.html).
- Source (2026-12-02): [https://kochipark.jp/kochijyo/usage-fee/](https://kochipark.jp/kochijyo/usage-fee/).
- Source (2026-12-02): [https://sannaimaruyama.pref.aomori.jp/events/event/event-1426/](https://sannaimaruyama.pref.aomori.jp/events/event/event-1426/).
- Source (2026-12-02): [https://www.tokyo-zoo.net/tama/visitor-info/tickets/index.html](https://www.tokyo-zoo.net/tama/visitor-info/tickets/index.html).
- Source (2026-12-02): [https://www.tokyo-zoo.net/ueno/visitor-info/tickets/](https://www.tokyo-zoo.net/ueno/visitor-info/tickets/).
- Source (2026-12-02): [https://www.tokyo-park.or.jp/park/hama-rikyu/](https://www.tokyo-park.or.jp/park/hama-rikyu/).
- Source (2026-12-02): [https://www.tokyo-park.or.jp/park/kiyosumi/](https://www.tokyo-park.or.jp/park/kiyosumi/).
- Source (2026-12-02): [https://www.ffpri.go.jp/tmk/visit/question2.html](https://www.ffpri.go.jp/tmk/visit/question2.html).
- Source (2026-12-02): [https://www.tokyo-park.or.jp/park/jindai/assets/%E5%9C%92%E5%86%85%E3%83%9E%E3%83%83%E3%83%97%EF%BC%88English%EF%BC%89.pdf?date=20260203180911](https://www.tokyo-park.or.jp/park/jindai/assets/%E5%9C%92%E5%86%85%E3%83%9E%E3%83%83%E3%83%97%EF%BC%88English%EF%BC%89.pdf?date=20260203180911).
- Source (2026-12-02): [https://www.showakinen-koen.jp/park-information/schedule/](https://www.showakinen-koen.jp/park-information/schedule/).
- Source (2026-12-02): [https://www.city.takamatsu.kagawa.jp/museum/takamatsu/index.html?site=pcz](https://www.city.takamatsu.kagawa.jp/museum/takamatsu/index.html?site=pcz).
- Source (2026-12-02): [https://www.ehime-art.jp/guide/](https://www.ehime-art.jp/guide/).
- Source (2026-12-02): [https://www.awaodori-kaikan.jp/](https://www.awaodori-kaikan.jp/).
- Source (2026-12-02): [https://art.bunmori.tokushima.jp/info/index_en.html](https://art.bunmori.tokushima.jp/info/index_en.html).
- Source (2026-12-02): [https://www.city.uwajima.ehime.jp/site/datehaku-top/datehaku-riyou.html](https://www.city.uwajima.ehime.jp/site/datehaku-top/datehaku-riyou.html).
- Source (2026-12-02): [https://www.city.okayama.jp/orientmuseum/0000022022.html](https://www.city.okayama.jp/orientmuseum/0000022022.html).
- Source (2026-12-02): [https://www.callcenter-kurashiki-city.jp/faq/detail.aspx?id=1035](https://www.callcenter-kurashiki-city.jp/faq/detail.aspx?id=1035).
- Source (2026-12-02): [https://tezukurimura.com/qanda/](https://tezukurimura.com/qanda/).
- Source (2026-12-02): [https://www.gakushubunka.jp/bunsyokan/access/](https://www.gakushubunka.jp/bunsyokan/access/).
- Source (2026-12-02): [https://www.pcf.city.hiroshima.jp/hpcf/oshirase/heiwagakushu/information.pdf?20251029=](https://www.pcf.city.hiroshima.jp/hpcf/oshirase/heiwagakushu/information.pdf?20251029=).
- Source (2026-12-02): [https://shukkeien.jp/pdf/guidemap_ja.pdf](https://shukkeien.jp/pdf/guidemap_ja.pdf).
- Source (2026-12-02): [https://www.himeji-machishin.jp/ryokka/kokoen/en/guidance/index.html](https://www.himeji-machishin.jp/ryokka/kokoen/en/guidance/index.html).
- Source (2026-12-02): [https://wakayamajo.jp/](https://wakayamajo.jp/).
- Source (2026-12-02): [https://www.city.takamatsu.kagawa.jp/smph/kurashi/kurashi/shisetsu/park/tamamo/bunzai2018060.html](https://www.city.takamatsu.kagawa.jp/smph/kurashi/kurashi/shisetsu/park/tamamo/bunzai2018060.html).
- Source (2026-12-02): [https://doitsukan.com/](https://doitsukan.com/).
- Source (2026-12-02): [https://okayama-castle.jp/guide/](https://okayama-castle.jp/guide/).
- Source (2026-12-02): [https://www.kaminoyama-castle.info/Original-HP/contact.html](https://www.kaminoyama-castle.info/Original-HP/contact.html).
- Source (2026-12-02): [https://nijo-jocastle.city.kyoto.lg.jp/guide/annai/?lang=zh-hans](https://nijo-jocastle.city.kyoto.lg.jp/guide/annai/?lang=zh-hans).
- Source (2026-12-02): [https://osakacastle.net/guide/](https://osakacastle.net/guide/).
- Source (2026-12-02): [https://www.iyokannet.jp/spot/662](https://www.iyokannet.jp/spot/662).

### chiba-zoological-park

- Changed paths: `closurePeriods`.

### kochi-castle

- Changed paths: `closurePeriods`.

### sannai-maruyama-jomon-aomori

- Changed paths: `closurePeriods`.

### tama-zoological-park

- Changed paths: `closurePeriods`.

### ueno-zoo

- Changed paths: `closurePeriods`.

### hamarikyu-gardens

- Changed paths: `closurePeriods`.

### kiyosumi-gardens

- Changed paths: `closurePeriods`.

### tama-forest-science-garden

- Changed paths: `closurePeriods`.

### jindai-botanical-gardens

- Changed paths: `closurePeriods`.

### showa-kinen-park

- Changed paths: `closurePeriods`.

### takamatsu-art-museum

- Changed paths: `closurePeriods`.

### ehime-art-museum

- Changed paths: `closurePeriods`.

### awa-odori-kaikan

- Changed paths: `closurePeriods`.

### tokushima-modern-art-museum

- Changed paths: `closurePeriods`.

### uwajima-date-museum

- Changed paths: `closurePeriods`.

### orient-museum

- Changed paths: `closurePeriods`.

### kurashiki-museum-of-folkcraft

- Changed paths: `closurePeriods`.

### morioka-handiworks-square

- Changed paths: `closurePeriods`.

### yamagata-bunshokan

- Changed paths: `closurePeriods`.

### hiroshima-peace-memorial

- Changed paths: `closurePeriods`.

### shukkeien

- Changed paths: `closurePeriods`.

### koko-en-garden

- Changed paths: `closurePeriods`.

### wakayama-castle

- Changed paths: `closurePeriods`.

### takamatsu-castle-tamamo

- Changed paths: `closurePeriods`.

### naruto-german-house

- Changed paths: `closurePeriods`.

### okayama-castle

- Changed paths: `closurePeriods`.

### hiroshima-national-peace-memorial-hall

- Changed paths: `closurePeriods`.

### kaminoyama-castle-town

- Changed paths: `closurePeriods`.

### nijo-castle-kyoto

- Changed paths: `closurePeriods`.

### osaka-castle

- Changed paths: `closurePeriods`.

### tenshaen-garden-uwajima

- Changed paths: `closurePeriods`.

## 8. KAI-338 — official reservation guidance

- Date: 2026-12-02.
- Reason: Replaced the KAI-338 placeholder in four records where official guidance states the rule: shrine prayer applications at Haruna Shrine and Shorinzan Darumaji, bathing reservations at Takaragawa Onsen, and general bridge visits at Usui Third Bridge. The other seven placeholders remain because the official information reviewed did not establish a general visitor reservation requirement. The English and Japanese localized fields carry the same guidance so destination details and planning notices read the verified values.
- Related PR: [KAI-330 + KAI-338 closure and reservation data](https://github.com/anee5h/trip-planner/pull/544) (Open for review).
- Canonical SHA-256: `2d4ba6ff4867` → `f69e6d50f395`.
- Revert: no.

- Source (2026-12-02): [https://www.haruna.or.jp/?page_id=25](https://www.haruna.or.jp/?page_id=25).
- Source (2026-12-02): [https://www.daruma.or.jp/%E5%BE%A1%E7%A5%88%E7%A5%B7/%E5%BE%A1%E7%A5%88%E7%A5%B7%E3%81%8A%E7%94%B3%E3%81%97%E8%BE%BC%E3%81%BF/](https://www.daruma.or.jp/%E5%BE%A1%E7%A5%88%E7%A5%B7/%E5%BE%A1%E7%A5%88%E7%A5%B7%E3%81%8A%E7%94%B3%E3%81%97%E8%BE%BC%E3%81%BF/).
- Source (2026-12-02): [https://www.takaragawa.com/e_onsen.html](https://www.takaragawa.com/e_onsen.html).
- Source (2026-12-02): [https://www.city.annaka.lg.jp/page/2018.html](https://www.city.annaka.lg.jp/page/2018.html).

### haruna-shrine

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### shorinzan-darumaji

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### takaragawa-onsen

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### usui-third-bridge

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

## 9. KAI-341 — replace unlicensed hero photos and add area photo subjects

- Date: 2026-12-07.
- Reason: Replaced three unlicensed hero images (one iStock photo on Toki Messe Niigata and two all-rights-reserved venue images on Seiko Museum Ginza and Tachikawa Manga Park) with Wikimedia Commons CC-licensed photos and added bilingual heroImageSubject captions for the two area photos so every surface describes the photo subject accurately.
- Related PR: [Legal audit fixes: photo licensing, location rounding, and privacy notice](https://github.com/anee5h/trip-planner/pull/591) (Open for review).
- Canonical SHA-256: `f69e6d50f395` → `2188fa5caf15`.
- Revert: no.

- Source (2026-12-07): [https://commons.wikimedia.org/wiki/File:Niigata_Toki_Messe_Bandaijima_Park_Tempi_Sep2021.jpg](https://commons.wikimedia.org/wiki/File:Niigata_Toki_Messe_Bandaijima_Park_Tempi_Sep2021.jpg).
- Source (2026-12-07): [https://commons.wikimedia.org/wiki/File:Ginza_4-Chome_Crossing_2021-04-28.jpg](https://commons.wikimedia.org/wiki/File:Ginza_4-Chome_Crossing_2021-04-28.jpg).
- Source (2026-12-07): [https://commons.wikimedia.org/wiki/File:%E7%AB%8B%E5%B7%9D%E9%A7%85%E5%8D%97%E5%8F%A3%E6%9D%B1%E5%81%B4%E3%80%81%E3%83%9E%E3%82%AF%E3%83%89%E3%83%8A%E3%83%AB%E3%83%89%E8%BF%91%E3%81%8F_-_panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E7%AB%8B%E5%B7%9D%E9%A7%85%E5%8D%97%E5%8F%A3%E6%9D%B1%E5%81%B4%E3%80%81%E3%83%9E%E3%82%AF%E3%83%89%E3%83%8A%E3%83%AB%E3%83%89%E8%BF%91%E3%81%8F_-_panoramio.jpg).

### toki-messe-tower-niigata

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### seiko-museum-ginza

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### tachikawa-manga-park

- Changed paths: `heroImage`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `image`, `heroImageSubject`.

## 10. Verify visitor hours at three golden destinations

- Date: 2026-12-08 · sources checked: 2026-12-08 · base `aea54634eeeda3f01a274c1de35eb37a96ca31f6`
- Related PR: December visitor information follow-up (Prepared for review).
- Canonical SHA-256: `2188fa5caf15` → `3d4c76108c1c`.

**Automated validation**

**Manual review**

- Compared the bilingual schedules with the cited operator pages.

### nijo-castle-kyoto: FAIL → FAIL

- Original finding: The destination remains in the frozen audit follow-up set.
- Observation at check time: The catalogue schedule was stale or omitted the operator’s verified hours.
- Corrected fields: `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.
- Adjudication (manual): Updated the EN and JA hours and recorded the official source.
- Source (2026-12-08): [https://nijo-jocastle.city.kyoto.lg.jp/guide/annai/?lang=en](https://nijo-jocastle.city.kyoto.lg.jp/guide/annai/?lang=en) — Official visitor hours specify last grounds admission at 16:00, 17:00 closing, and different closure schedules for individual palaces.
- Residual: This visit-hours check does not reassess the other golden-dataset criteria.

### osaka-castle: FAIL → FAIL

- Original finding: The destination remains in the frozen audit follow-up set.
- Observation at check time: The catalogue schedule was stale or omitted the operator’s verified hours.
- Corrected fields: `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.
- Adjudication (manual): Updated the EN and JA hours and recorded the official source.
- Source (2026-12-08): [https://osakacastle.net/guide/](https://osakacastle.net/guide/) — The operator lists the castle museum as open until 18:00, last admission at 17:30, with the year-end closure shown separately.
- Residual: This visit-hours check does not reassess the other golden-dataset criteria.

### hakone-open-air-museum: FAIL → FAIL

- Original finding: The destination remains in the frozen audit follow-up set.
- Observation at check time: The catalogue schedule was stale or omitted the operator’s verified hours.
- Corrected fields: `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.
- Adjudication (manual): Updated the EN and JA hours and recorded the official source.
- Source (2026-12-08): [https://www.hakone-oam.or.jp/en/info/](https://www.hakone-oam.or.jp/en/info/) — The museum lists uniform year-round hours and last admission 30 minutes before close.
- Residual: This visit-hours check does not reassess the other golden-dataset criteria.

## 11. Keep holiday schedules scoped to the relevant facility

- Date: 2026-12-08.
- Reason: Hiroshima Castle’s Ninomaru buildings publish 2026 closure dates, and the closed keep’s historical price no longer applies. Iwami Ginzan’s paid galleries are under renovation. Neither schedule establishes an annual closure of the entire destination.
- Related PR: December visitor information follow-up (Prepared for review).
- Canonical SHA-256: `3d4c76108c1c` → `e3c4552a1e44`.
- Revert: no.

- Source (2026-12-08): [https://hiroshimacastle.jp/](https://hiroshimacastle.jp/).
- Source (2026-12-08): [https://dive-hiroshima.com/en/explore/1173/](https://dive-hiroshima.com/en/explore/1173/).
- Source (2026-12-08): [https://ginzan.city.oda.lg.jp/](https://ginzan.city.oda.lg.jp/).

### hiroshima-castle

- Changed paths: `businessHours`, `openingHoursJa`, `admission.state`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reviewIntervalMonths`.

### iwami-ginzan-shimane

- Changed paths: `businessHours`, `openingHoursJa`.

## 12. Reassess remaining five KAI-306 golden-audit destinations

- Date: 2026-12-08 · sources checked: 2026-12-08 · base `7fa8e283`
- Related PR: [KAI-306 remaining five reassessment (fix/kai-306-reassess-remaining-five)](https://github.com/anee5h/trip-planner/pull/605) (Open for review).
- Canonical SHA-256: `e3c4552a1e44` → `792c004420f0`.

**Automated validation**

- npm run sync-destination-details regenerated generated destination detail files and lite index; npm run check:catalog-ci verified catalogue sync and validators.
- npm run audit:kai-306 verified the 12-entry canonical hash chain and frozen replay.
- TMPDIR=/private/tmp npm run verify -- --quick passed.

**Manual review**

- Reviewed official pages on 2026-12-08 for kyoto-city, nijo-castle-kyoto, osaka-castle, hakone-open-air-museum, and kiyomizu-dera.
- Re-checked kiyomizu-dera official pages (kiyomizudera.or.jp/en/visit/, /en/location/, /access.php, /faq.php, /en/faq/, /news/, /en/news/) and Kyoto City official tourism listings (ja.kyoto.travel tourism_id=267 and kyoto.travel/en/destinations/kiyomizudera-temple/): none publish a direct ¥500 general admission fee line, so kiyomizu-dera was left unchanged and remains FAIL.

### kyoto-city: FAIL → PASS

- Original finding: The Japanese highlights remained overridden by EDITORIAL_PILOT and did not display the revised canonical list.
- Observation at check time: EDITORIAL_PILOT["kyoto-city"].ja.highlights still held ["清水寺・金閣寺", "祇園と町家", "嵐山"] instead of the revised canonical content.ja.highlights.
- Corrected fields: `editorial.sources`, `editorial.checkedAt/reviewedAt`, `EDITORIAL_PILOT.kyoto-city.ja.highlights aligned with canonical content.ja.highlights`.
- Application override (separate from canonical hash patches): `src/shared/data/editorialPilot.ts` · `EDITORIAL_PILOT.kyoto-city.ja.highlights` — ["清水寺・金閣寺","祇園と町家","嵐山"] → ["古都京都の世界遺産群","伏見稲荷大社・千本鳥居","祇園の花街と町家景観"]. PlaceCatalog gives the reviewed pilot precedence over canonical content.ja; aligned pilot highlights with the sourced canonical list while preserving the reviewed Japanese description.
- Adjudication (manual): The editorial pilot Japanese highlights now match the revised canonical content.ja.highlights so Kyoto City renders the sourced Japanese highlight list consistently.
- Source (2026-12-08): [https://kyoto.travel/en/discover/](https://kyoto.travel/en/discover/) — Official Kyoto City Travel Guide presents Kyoto heritage sites, Fushimi Inari, and Gion machiya districts.

### nijo-castle-kyoto: FAIL → PASS

- Original finding: Canonical highlights used generic placeholders and content.en.highlights was empty.
- Observation at check time: highlights held ["Explore Nijo Castle (Kyoto)", "Local Culture & Scenery"] and content.en.highlights was [].
- Corrected fields: `highlights`, `content.en.highlights`, `editorial.sources`, `editorial.checkedAt/reviewedAt`.
- Adjudication (manual): Replaced generic placeholders and empty localized English highlights with source-backed highlights aligned with the verified Japanese highlights and official castle guide; visitor hours were already updated in entry 10.
- Source (2026-12-08): [https://nijo-jocastle.city.kyoto.lg.jp/guide/annai/?lang=en](https://nijo-jocastle.city.kyoto.lg.jp/guide/annai/?lang=en) — Official Nijo-jo Castle visitor guide highlights Ninomaru-goten Palace, nightingale floors, and Ninomaru Garden.

### osaka-castle: FAIL → FAIL

- Original finding: Generic/placeholder highlights remained and the paid Main Tower fee did not explicitly scope out the free castle grounds.
- Observation at check time: highlights held ["Explore Osaka Castle (Osaka-jo)", "Local Culture & Scenery"], content.en.highlights was [], and admission.basis did not state that ¥1,200 applies only to the Main Tower museum while Osaka Castle Park grounds are free.
- Corrected fields: `highlights`, `content.en.highlights`, `notes`, `notesJa`, `content.en.notes`, `content.ja.notes`, `editorial.sources`, `editorial.checkedAt/reviewedAt`.
- Adjudication (manual): Replaced placeholder highlights with source-backed English highlights matching the verified Japanese highlights, and documented in bilingual notes (backed by official Main Tower and Osaka Castle Park sources) that the ¥1,200 fee applies to the Main Tower museum while Osaka Castle Park grounds are free. Kept osaka-castle as FAIL until admission.scope is promoted from general_entry to main_site_only via KAI-324 governance without mutating the frozen KAI-323 baseline.
- Source (2026-12-08): [https://www.osakacastle.net/guide/](https://www.osakacastle.net/guide/) — Official Osaka Castle Main Tower museum guide lists adult museum admission at ¥1,200 (since 2025-04-01) and describes the Main Tower, stone walls/Otemon Gate, and surrounding Osaka Castle Park.
- Source (2026-12-08): [https://osaka-info.jp/en/spot/osaka-castle-park/](https://osaka-info.jp/en/spot/osaka-castle-park/) — Official Osaka Info listing states Osaka Castle Park admission is free, with separate fees for individual facilities within the park.
- Residual: admission.scope remains general_entry under the frozen KAI-323/KAI-324 admission pilot baseline (price_matches_review_scope), pending KAI-324 governance promotion to main_site_only.

### hakone-open-air-museum: FAIL → PASS

- Original finding: Canonical description claimed 120 works, conflicting with official museum pages that distinguish around 100 outdoor sculptures from the broader collection and Picasso Pavilion.
- Observation at check time: EN and JA descriptions still claimed 120 works / 120点以上の作品, and content.en/ja.openingHours still said hours vary by season despite entry 10 verifying 09:00–17:00 year-round.
- Corrected fields: `description`, `content.en.description`, `content.ja.description`, `content.en.openingHours`, `content.ja.openingHours`, `editorial.sources`, `editorial.changeSummary`, `editorial.fieldSources.description/openingHours`, `editorial.checkedAt/reviewedAt`.
- Adjudication (manual): Removed the unsupported 120-works claim from both EN and JA descriptions, accurately distinguishing around 100 outdoor sculptures from indoor galleries such as the Picasso Pavilion, and aligned content.en/ja.openingHours with the verified year-round schedule.
- Source (2026-12-08): [https://www.hakone-oam.or.jp/en/permanentexhibits/](https://www.hakone-oam.or.jp/en/permanentexhibits/) — Official permanent exhibitions page states that some 100 masterpieces by modern and contemporary masters including Rodin and Moore are exhibited in the outdoor garden, separate from the indoor Picasso Collection.
- Source (2026-12-08): [https://www.hakone-oam.or.jp/en/info/](https://www.hakone-oam.or.jp/en/info/) — Official visit page confirms museum hours 09:00–17:00, 365 days/year, with last admission 30 minutes before closing.

## 13. KAI-489 — Ginza and Ghibli Museum introductions

- Date: 2026-12-13.
- Reason: Replace generic introductions with bilingual visitor information. Follow up on similar scenic destination text for Disneyland, DisneySea and Ikebukuro.
- Related PR: [KAI-489](https://github.com/anee5h/trip-planner/pull/676) (Open for review).
- Canonical SHA-256: `792c004420f0` → `1e943dabc31e`.
- Revert: no.

- Source (2026-12-13): [https://www.ghibli-museum.jp/en/tickets/](https://www.ghibli-museum.jp/en/tickets/).
- Source (2026-12-13): [https://www.ghibli-museum.jp/en/films/](https://www.ghibli-museum.jp/en/films/).
- Source (2026-12-13): [https://www.gotokyo.org/en/spot/43/index.html](https://www.gotokyo.org/en/spot/43/index.html).

### ginza-urban

- Changed paths: `description`, `editorial.sources`, `editorial.fieldSources.description`, `editorial.changes`, `content.en.description`, `content.ja.description`.

### ghibli-museum

- Changed paths: `description`, `reservation`, `editorial.sources`, `editorial.fieldSources.description`, `editorial.fieldSources.reservation`, `editorial.changes`, `content.en.description`, `content.en.reservation`, `content.ja.description`, `content.ja.reservation`, `reservationJa`.

## 14. Ticket admission price audit: correct wrong prices and add bounded ranges for ticketed places

- Date: 2026-12-13.
- Reason: Correct wrong or outdated admission (Enoshima Aquarium, Hiroshima Peace Memorial Museum, Nakijin Castle, Nagoya Castle, Shuri Castle), add bounded yen ranges to variable-price attractions where the operator publishes a general-entry range, and replace source_missing admission on the Nagano/Gunma batch where a page states the price. Records without a page-level source were left as before. Taro Okamoto Museum, Gifu Castle and Yokohama Landmark Sky Garden are hidden from recommendations (recommendationEligible: false) while closed. Nine places previously marked not_applicable are priced or annotated from official operator pages (Ryoan-ji, Kennin-ji, Jakko-in, Enryaku-ji, Azuchi Castle, Takeda Castle Ruins, Nunobiki Herb Gardens and Ropeway, Mount Fuji).
- Related PR: [Ticket admission prices](https://github.com/anee5h/trip-planner/pull/694) (Open for review).
- Canonical SHA-256: `1e943dabc31e` → `113b68f30b5f`.
- Revert: no.

- Source (2026-12-13): [https://en.jigokudani-yaenkoen.co.jp/](https://en.jigokudani-yaenkoen.co.jp/).
- Source (2026-12-13): [https://english.huistenbosch.co.jp/ticket/](https://english.huistenbosch.co.jp/ticket/).
- Source (2026-12-13): [https://ganshoin.com/](https://ganshoin.com/).
- Source (2026-12-13): [https://ghibli-park.jp/en/](https://ghibli-park.jp/en/).
- Source (2026-12-13): [https://hokusai-kan.com/](https://hokusai-kan.com/).
- Source (2026-12-13): [https://iwatake-mountain-resort.com/](https://iwatake-mountain-resort.com/).
- Source (2026-12-13): [https://iwatake-mountain-resort.com/rates/](https://iwatake-mountain-resort.com/rates/).
- Source (2026-12-13): [https://junglia.jp/en/ticket](https://junglia.jp/en/ticket).
- Source (2026-12-13): [https://karuizawa-kankokyokai.jp/spot/](https://karuizawa-kankokyokai.jp/spot/).
- Source (2026-12-13): [https://kawachi-fujien.com/](https://kawachi-fujien.com/).
- Source (2026-12-13): [https://kyu-mikasa-hotel.jp/](https://kyu-mikasa-hotel.jp/).
- Source (2026-12-13): [https://nijigennomori.com/en/](https://nijigennomori.com/en/).
- Source (2026-12-13): [https://oki-park.jp/shurijo/en/](https://oki-park.jp/shurijo/en/).
- Source (2026-12-13): [https://pcf.city.hiroshima.jp/](https://pcf.city.hiroshima.jp/).
- Source (2026-12-13): [https://sizenen.otarimura.com/](https://sizenen.otarimura.com/).
- Source (2026-12-13): [https://tanigawadake-joch.com/en/](https://tanigawadake-joch.com/en/).
- Source (2026-12-13): [https://teamlabplanets.dmm.com/en](https://teamlabplanets.dmm.com/en).
- Source (2026-12-13): [https://tokyo-joypolis.com/ticket/index.html](https://tokyo-joypolis.com/ticket/index.html).
- Source (2026-12-13): [https://www.ashikaga.co.jp/](https://www.ashikaga.co.jp/).
- Source (2026-12-13): [https://www.bansuisou.org/](https://www.bansuisou.org/).
- Source (2026-12-13): [https://www.bessho-spa.jp/](https://www.bessho-spa.jp/).
- Source (2026-12-13): [https://www.city.asago.hyogo.jp/site/takeda/3095.html](https://www.city.asago.hyogo.jp/site/takeda/3095.html).
- Source (2026-12-13): [https://www.city.gifu.lg.jp/kankoubunka/kankou/1013051/1005097/1005098.html](https://www.city.gifu.lg.jp/kankoubunka/kankou/1013051/1005097/1005098.html).
- Source (2026-12-13): [https://www.city.gifu.lg.jp/kankoubunka/kankou/1013051/1005097/1031926.html](https://www.city.gifu.lg.jp/kankoubunka/kankou/1013051/1005097/1031926.html).
- Source (2026-12-13): [https://www.ehime-art.jp/en/guide](https://www.ehime-art.jp/en/guide).
- Source (2026-12-13): [https://www.enosui.com/basicinfo.php](https://www.enosui.com/basicinfo.php).
- Source (2026-12-13): [https://www.fujisan-climb.jp/en/yamanashi-notice/](https://www.fujisan-climb.jp/en/yamanashi-notice/).
- Source (2026-12-13): [https://www.fukuoka-art-museum.jp/guide/](https://www.fukuoka-art-museum.jp/guide/).
- Source (2026-12-13): [https://www.hieizan.or.jp/tickets/](https://www.hieizan.or.jp/tickets/).
- Source (2026-12-13): [https://www.hiroshima-museum.jp/en/](https://www.hiroshima-museum.jp/en/).
- Source (2026-12-13): [https://www.jakkoin.jp/haikan/](https://www.jakkoin.jp/haikan/).
- Source (2026-12-13): [https://www.kankou-gifu.jp/spot/detail_912.html](https://www.kankou-gifu.jp/spot/detail_912.html).
- Source (2026-12-13): [https://www.kenninji.jp/news/?p=2352](https://www.kenninji.jp/news/?p=2352).
- Source (2026-12-13): [https://www.kenninji.jp/qanda/](https://www.kenninji.jp/qanda/).
- Source (2026-12-13): [https://www.kobeherb.com/infomation/hours_fare/](https://www.kobeherb.com/infomation/hours_fare/).
- Source (2026-12-13): [https://www.legoland.jp/en/tickets/](https://www.legoland.jp/en/tickets/).
- Source (2026-12-13): [https://www.nagashima-onsen.co.jp/nabana/info/fee.html](https://www.nagashima-onsen.co.jp/nabana/info/fee.html).
- Source (2026-12-13): [https://www.nagopine.com/](https://www.nagopine.com/).
- Source (2026-12-13): [https://www.nagoyajo.city.nagoya.jp/info/fee/](https://www.nagoyajo.city.nagoya.jp/info/fee/).
- Source (2026-12-13): [https://www.nakijin.jp/pagtop/kakuka/somuka/3/3/5/560.html](https://www.nakijin.jp/pagtop/kakuka/somuka/3/3/5/560.html).
- Source (2026-12-13): [https://www.omi8.com/spot/detail_1217.html](https://www.omi8.com/spot/detail_1217.html).
- Source (2026-12-13): [https://www.princehotels.co.jp/amuse/onioshidashi/history/](https://www.princehotels.co.jp/amuse/onioshidashi/history/).
- Source (2026-12-13): [https://www.roppongihills.com/tcv/jp/fee/](https://www.roppongihills.com/tcv/jp/fee/).
- Source (2026-12-13): [https://www.ryusenjinoyu.com/spametsaotaka/info](https://www.ryusenjinoyu.com/spametsaotaka/info).
- Source (2026-12-13): [https://www.shibuya-scramble-square.com/sky/](https://www.shibuya-scramble-square.com/sky/).
- Source (2026-12-13): [https://www.shikisainooka.jp/about/guide/](https://www.shikisainooka.jp/about/guide/).
- Source (2026-12-13): [https://www.taromuseum.jp/hoursadmission.html](https://www.taromuseum.jp/hoursadmission.html).
- Source (2026-12-13): [https://www.teamlab.art/e/borderless-azabudai/](https://www.teamlab.art/e/borderless-azabudai/).
- Source (2026-12-13): [https://www.teamlab.art/e/botanicalgarden/](https://www.teamlab.art/e/botanicalgarden/).
- Source (2026-12-13): [https://www.tokyodisneyresort.jp/en/ticket/index.html](https://www.tokyodisneyresort.jp/en/ticket/index.html).
- Source (2026-12-13): [https://www.usj.co.jp/web/en/us/tickets](https://www.usj.co.jp/web/en/us/tickets).
- Source (2026-12-13): [https://www.usuitouge.com/bunkamura/](https://www.usuitouge.com/bunkamura/).
- Source (2026-12-13): [https://www.watetsu.com/](https://www.watetsu.com/).
- Source (2026-12-13): [https://www.wbstudiotour.jp/en/tickets/](https://www.wbstudiotour.jp/en/tickets/).
- Source (2026-12-13): [https://www.yanagawakk.co.jp/](https://www.yanagawakk.co.jp/).
- Source (2026-12-13): [https://yokohama-landmark.jp/skygarden/](https://yokohama-landmark.jp/skygarden/).
- Source (2026-12-13): [https://yokohama-landmark.jp/skygarden/skygarden_news/detail.php?id=62613](https://yokohama-landmark.jp/skygarden/skygarden_news/detail.php?id=62613).

### ashikaga-flower-park-tochigi

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### disneyland

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### disneysea

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### enoshima-aquarium

- Changed paths: `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### fukuoka-art-museum

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.from`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### gifu-castle-gifu

- Changed paths: `admission.basis`, `recommendationEligible`.

### harry-potter-studio

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### hiroshima-peace-memorial

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`.

### joypolis

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### kennin-ji

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### mount-fuji

- Changed paths: `admission.reasonCode`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### nagoya-castle-aichi

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.min`, `admission.basis`, `admission.checkedAt`.

### nunobiki-herb-gardens

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.from`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### nunobiki-ropeway

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### roppongi-hills-tokyo-city-view

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### ryoan-ji

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### shibuya-sky-shibuya

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### shuri-castle-okinawa

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### takeda-castle-ruins-hyogo

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### taro-okamoto-museum-of-art

- Changed paths: `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `recommendationEligible`.

### teamlab-borderless-azabudai

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### teamlab-planets

- Changed paths: `admission.cost.kind`, `admission.cost.from`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### universal-studios-japan

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### yokohama-landmark-tower-sky-garden

- Changed paths: `admission.basis`, `recommendationEligible`.

### hiroshima-museum-art

- Changed paths: `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### enryaku-ji-mount-hiei

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### nago-pineapple-park

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### nakijin-castle-ruins-motobu

- Changed paths: `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reviewIntervalMonths`.

### kawachi-wisteria-garden

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### huis-ten-bosch

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### bansuiso-matsuyama

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.from`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### ehime-art-museum

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.from`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### azuchi-castle

- Changed paths: `notes`, `content.en.notes`, `content.ja.notes`, `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### shikisai-no-oka

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### nabana-no-sato

- Changed paths: `admission.cost.kind`, `admission.cost.from`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### junglia-okinawa

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### jakko-in-ohara

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`.

### spa-metsa-ootaka-nagareyama

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### teamlab-botanical-garden-osaka

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### ghibli-park-nagakute

- Changed paths: `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`.

### legoland-japan-nagoya

- Changed paths: `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### yanagawa-canal-cruise

- Changed paths: `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### nijigen-no-mori-awaji

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.basis`, `admission.checkedAt`.

### jigokudani-monkey-park

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### hakuba-iwatake-mountain-resort

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### tsugaike-nature-park

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### mt-tanigawa

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### takaragawa-onsen

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### onioshidashi-park

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### former-mikasa-hotel

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### anrakuji-temple-ueda

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### hokusai-museum-obuse

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### gansho-in-temple

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### usui-pass-railway-heritage-park

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

### watarase-keikoku-railway

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`.

## 15. KAI-306 — Resolve final two golden-dataset holds (kiyomizu-dera, osaka-castle)

- Date: 2026-12-15 · sources checked: 2026-12-15 · base `095afc00`
- Related PR: [#724](https://github.com/anee5h/trip-planner/pull/724) (Open for review).
- Canonical SHA-256: `113b68f30b5f` → `b897bf76ec40`.

**Automated validation**

- npm run audit:kai-306 verified exact frozen replay and the 15-entry follow-up chain.
- npm run check:catalog-ci and npm run validate:catalog-fast passed after regenerating destination detail projections.

**Manual review**

- Verified Kiyomizu-dera ¥500 ordinary adult admission live on Kyoto City Official Travel Guide (ja.kyoto.travel/times/morning/article/single.php?id=84) and 2026 hours on kiyomizudera.or.jp/access.php#worship.
- Verified Osaka Castle Main Tower ¥1,200 ordinary adult admission, 09:00–18:00 hours, and park-grounds scope live on osakacastle.net/guide/; kept Osaka Castle FAIL until admission.scope moves from general_entry to main_site_only under KAI-324/KAI-325 governance. Manual adjudication is now 19 PASS / 1 FAIL.

### kiyomizu-dera: FAIL → PASS

- Original finding: The canonical ¥500 general-admission amount cited only the site root (kiyomizudera.or.jp/) and could not be confirmed on the temple access/FAQ pages.
- Observation at check time: Kyoto City Official Travel Guide (ja.kyoto.travel/times/morning/article/single.php?id=84) publishes the ordinary admission fee verbatim: 通常拝観料（大人500円／小中学生200円）が必要. Official 2026 temple open hours are published on kiyomizudera.or.jp/access.php#worship.
- Corrected fields: `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.reviewedAt`, `editorial.changeSummary`, `editorial.sources`.
- Adjudication (manual): Replaced the site-root source with the page-level Kyoto City Tourism official confirmation of the ¥500 ordinary adult fee alongside the official temple hours page; amount (¥500) unchanged.
- Source (2026-12-15): [https://ja.kyoto.travel/times/morning/article/single.php?id=84](https://ja.kyoto.travel/times/morning/article/single.php?id=84) — Kyoto City Official Travel Guide confirms ordinary adult admission ¥500 and elementary/junior high ¥200.
- Source (2026-12-15): [https://www.kiyomizudera.or.jp/access.php#worship](https://www.kiyomizudera.or.jp/access.php#worship) — Official temple worship guide confirms 2026 opening hours (06:00–18:00 regular, 06:00–18:30 summer, 06:00–21:30 special night viewing).
- Residual: Official temple site (kiyomizudera.or.jp) still does not print the ¥500 yen figure in HTML; municipal tourism authority (ja.kyoto.travel) serves as the verified page-level source.

### osaka-castle: FAIL → FAIL

- Original finding: Generic highlights remained and the paid Main Tower fee/hours did not explicitly state their scope relative to the free Osaka Castle Park grounds.
- Observation at check time: Official Osaka Castle Museum guide (osakacastle.net/guide/) confirms Main Tower (大阪城天守閣) ordinary adult admission ¥1,200 (includes Toyotomi Stone Wall Museum), hours 09:00–18:00 (last entry 17:30), closed Dec 28–Jan 1. Highlights already describe the Main Tower museum, Otemon Gate, and Osaka Castle Park.
- Corrected fields: `openingHours`, `businessHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`, `editorial.checkedAt`, `editorial.reviewedAt`, `editorial.changeSummary`, `editorial.sources`.
- Adjudication (manual): Clarified Main Tower museum hours vs free Osaka Castle Park grounds in EN and JA hours based on live osakacastle.net/guide/ verification (2026-12-15), while keeping Osaka Castle at FAIL until structured admission.scope is promoted from general_entry to main_site_only through KAI-324/KAI-325 governance.
- Source (2026-12-15): [https://www.osakacastle.net/guide/](https://www.osakacastle.net/guide/) — Official Main Tower guide confirms 大人 1,200円, 9:00–18:00 (last entry 17:30), closed Dec 28–Jan 1; surrounding park grounds are free.
- Residual: Structured admission.scope remains general_entry (preserving the KAI-323/324 baseline snapshot) and must be promoted to main_site_only through KAI-324/KAI-325 governance before marking PASS.
- Residual: Hero image metadata (Osaka-zu byobu Wikimedia Commons credit) remains tracked separately under media hygiene.

## 16. KAI-306 — Promote Osaka Castle admission.scope to main_site_only (20/20 PASS)

- Date: 2026-12-15 · sources checked: 2026-12-15 · base `ab906f54`
- Related PR: [#726](https://github.com/anee5h/trip-planner/pull/726) (Open for review).
- Canonical SHA-256: `b897bf76ec40` → `9fa45f900725`.

**Automated validation**

- npm run audit:kai-306 verified exact frozen replay and the 16-entry follow-up chain.
- npx tsx scripts/check-catalog-sync.ts, legacyCatalogueGolden.test.ts, and kai-324-admission-governance.test.ts passed.

**Manual review**

- Promoted osaka-castle admission.scope from general_entry to main_site_only (¥1,200 Main Tower museum ordinary adult fee verified on osakacastle.net/guide/; Osaka Castle Park entry free with separate facility charges per osakacastlepark.jp). Manual adjudication reaches 20 PASS / 0 FAIL.

### osaka-castle: FAIL → PASS

- Original finding: Paid Main Tower fee/hours did not scope admission to the Main Tower separately from free Osaka Castle Park entry.
- Observation at check time: Official Osaka Castle Main Tower guide (osakacastle.net/guide/) confirms ¥1,200 ordinary adult Main Tower admission; osakacastlepark.jp confirms park entry is free while individual facilities charge separately. Structured admission.scope is now main_site_only.
- Corrected fields: `admission.scope`, `admission.basis`, `admission.checkedAt`, `editorial.changeSummary`, `editorial.sources`.
- Adjudication (manual): Promoted structured admission.scope from general_entry to main_site_only with updated basis and 2026-12-15 checkedAt, resolving the final KAI-306 hold to 20 PASS / 0 FAIL.
- Source (2026-12-15): [https://www.osakacastle.net/guide/](https://www.osakacastle.net/guide/) — Official Main Tower guide confirms 大人 1,200円 (includes Toyotomi Stone Wall Museum), 09:00–18:00 (last entry 17:30), closed Dec 28–Jan 1.
- Source (2026-12-15): [https://www.osakacastlepark.jp/](https://www.osakacastlepark.jp/) — Official Osaka Castle Park site confirms park grounds entry is free while individual facilities inside the park charge separately.
- Residual: Hero image metadata (Osaka-zu byobu Wikimedia Commons credit) remains tracked separately under media hygiene.

## 17. Allow rental and personal cars to Moricoro Park parking

- Date: 2026-12-16.
- Reason: Ghibli Park directs drivers to the surrounding park parking facilities. Route to North 1 and continue on foot.
- Related PR: fix/detail-car-intent (Prepared for review).
- Canonical SHA-256: `9fa45f900725` → `86f61cf57291`.
- Revert: no.

- Source (2026-12-16): [https://ghibli-park.jp/access](https://ghibli-park.jp/access).
- Source (2026-12-16): [https://www.aichi-koen.com/moricoro/access/](https://www.aichi-koen.com/moricoro/access/).

### ghibli-park-nagakute

- Changed paths: `localAccessModes`.

## 18. KAI-514 add Oshino Hakkai, Oishi Park and Fuji-Q Highland; repair Fuji-north links

- Date: 2026-12-16.
- Reason: Add the reviewed Fuji-north pilot destinations and update the existing Fuji Five Lakes, Fujikawaguchiko and Fujiyoshida relationships and prose.
- Related PR: [#752](https://github.com/anee5h/trip-planner/pull/752) (Open for review).
- Canonical SHA-256: `86f61cf57291` → `899ad3951c45`.
- Revert: no.

- Source (2026-12-16): [https://www.vill.oshino.lg.jp/page/1631.html](https://www.vill.oshino.lg.jp/page/1631.html).
- Source (2026-12-16): [https://www.vill.oshino.lg.jp/site/kanko/1606.html](https://www.vill.oshino.lg.jp/site/kanko/1606.html).
- Source (2026-12-16): [https://www.town.fujikawaguchiko.lg.jp/ka/info.php?if_id=2346](https://www.town.fujikawaguchiko.lg.jp/ka/info.php?if_id=2346).
- Source (2026-12-16): [https://fujisan.ne.jp/sightseeing/1652/](https://fujisan.ne.jp/sightseeing/1652/).
- Source (2026-12-16): [https://www.fujiq.jp/en/ticket/index.html](https://www.fujiq.jp/en/ticket/index.html).
- Source (2026-12-16): [https://www.fujiq.jp/en/company/index.html](https://www.fujiq.jp/en/company/index.html).

### fuji-5-lake

- Changed paths: `relationships.nearbyDestinationIds`.

### fujikawaguchiko-town

- Changed paths: `description`, `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.

### fujiyoshida-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.

### oshino-hakkai

- Changed paths: `(whole destination record)`.

### oishi-park

- Changed paths: `(whole destination record)`.

### fuji-q-highland

- Changed paths: `(whole destination record)`.

## 19. KAI-514 model Fuji-Q as free base entry with optional paid rides

- Date: 2026-12-16.
- Reason: Address the admission review finding: keep base park entry free but record it as a free area with optional paid components instead of a verified_free ¥0 admission total, since One-day Passes and rides are separate optional purchases.
- Related PR: [#752](https://github.com/anee5h/trip-planner/pull/752) (Open for review).
- Canonical SHA-256: `899ad3951c45` → `354144ccedc4`.
- Revert: no.

- Source (2026-12-16): [https://www.fujiq.jp/en/ticket/index.html](https://www.fujiq.jp/en/ticket/index.html).

### fuji-q-highland

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.reasonCode`, `admission.optionalPaidComponents`.

## 20. KAI-515 add Kitaguchi shrine and Nagaike waterfront

- Date: 2026-12-16.
- Reason: Add a third Fujiyoshida sight and a separate north-shore visit in Yamanakako.
- Related PR: KAI-515 (Local work).
- Canonical SHA-256: `354144ccedc4` → `1017083e62b8`.
- Revert: no.

- Source (2026-12-16): [https://www.fujiyoshida.net/spot/index.php?p=23](https://www.fujiyoshida.net/spot/index.php?p=23).
- Source (2026-12-16): [https://lake-yamanakako.com/spot/10351](https://lake-yamanakako.com/spot/10351).
- Source (2026-12-16): [https://bus.fujikyu.co.jp/fujitour/fujikko/](https://bus.fujikyu.co.jp/fujitour/fujikko/).

### fuji-5-lake

- Changed paths: `relationships.nearbyDestinationIds`.

### fujiyoshida-city

- Changed paths: `relationships.featuredDestinationIds`, `recommendedVisitHours.min`, `durationMetadata.basis`.

### oshino-hakkai

- Changed paths: `relationships.nearbyDestinationIds`.

### kitaguchi-hongu-fuji-sengen-shrine

- Changed paths: `(whole destination record)`.

### nagaike-shinsui-park

- Changed paths: `(whole destination record)`.

## 21. KAI-516 add Shizuoka places and repair hub relationships

- Date: 2026-12-16.
- Reason: Add the ten Shizuoka candidates and repair Fujinomiya, Shizuoka, Atami, Ito, Numazu and Hamamatsu Top Sights and nearby links.
- Related PR: KAI-516 (Local work).
- Canonical SHA-256: `1017083e62b8` → `142134a3daaa`.
- Revert: no.

- Source (2026-12-16): [https://miho-no-matsubara.jp/](https://miho-no-matsubara.jp/).
- Source (2026-12-16): [https://itospa.com/spot/detail_54002.html](https://itospa.com/spot/detail_54002.html).
- Source (2026-12-16): [https://www.shuzenji-kankou.com/](https://www.shuzenji-kankou.com/).
- Source (2026-12-16): [https://www.moaart.or.jp/en/](https://www.moaart.or.jp/en/).
- Source (2026-12-16): [https://numazuminato.com/](https://numazuminato.com/).
- Source (2026-12-16): [https://www.numazu-deepsea.com/](https://www.numazu-deepsea.com/).
- Source (2026-12-16): [https://mishima-skywalk.jp/](https://mishima-skywalk.jp/).
- Source (2026-12-16): [https://www.gakkihaku.jp/](https://www.gakkihaku.jp/).
- Source (2026-12-16): [https://mtfuji-whc.jp/en/](https://mtfuji-whc.jp/en/).
- Source (2026-12-16): [https://daitetsu.jp/](https://daitetsu.jp/).

### atami-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.

### fujinomiya-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.

### gotemba-city

- Changed paths: `relationships.nearbyDestinationIds`.

### hamamatsu-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.

### ito-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`.

### izu

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.

### lake-hamanako

- Changed paths: `relationships.nearbyDestinationIds`.

### numazu-city

- Changed paths: `relationships.featuredDestinationIds`, `durationMetadata.basis`.

### shizuoka-city

- Changed paths: `relationships.featuredDestinationIds`, `durationMetadata.basis`.

### sunpu-castle

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.

### shiraito-falls

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.

### miho-no-matsubara

- Changed paths: `(whole destination record)`.

### jogasaki-coast-kadowaki

- Changed paths: `(whole destination record)`.

### shuzenji-onsen

- Changed paths: `(whole destination record)`.

### moa-museum-of-art

- Changed paths: `(whole destination record)`.

### numazu-port-market

- Changed paths: `(whole destination record)`.

### numazu-deep-sea-aquarium

- Changed paths: `(whole destination record)`.

### mishima-skywalk

- Changed paths: `(whole destination record)`.

### hamamatsu-museum-of-musical-instruments

- Changed paths: `(whole destination record)`.

### mt-fuji-world-heritage-centre-shizuoka

- Changed paths: `(whole destination record)`.

### oigawa-railway-steam-train

- Changed paths: `(whole destination record)`.

## 22. KAI-518 add Kanazawa places and promote Kanazawa hub

- Date: 2026-12-16.
- Reason: Add the five Kanazawa candidates (Omicho Market, Higashi Chaya District, Nagamachi Samurai District, D.T. Suzuki Museum and National Crafts Museum Kanazawa), promote the existing Kanazawa city record to a hub with valid same-municipality featured sights, and repair Kenroku-en, 21st Century Museum and Kanazawa Castle containment and nearby links.
- Related PR: KAI-518 (Local work).
- Canonical SHA-256: `142134a3daaa` → `32d5d4fe3700`.
- Revert: no.

- Source (2026-12-16): [https://ohmicho-ichiba.com/](https://ohmicho-ichiba.com/).
- Source (2026-12-16): [https://www.kanazawa-kankoukyoukai.or.jp/spot/detail_10030.html](https://www.kanazawa-kankoukyoukai.or.jp/spot/detail_10030.html).
- Source (2026-12-16): [https://visitkanazawa.jp/en/attractions/detail_10212.html](https://visitkanazawa.jp/en/attractions/detail_10212.html).
- Source (2026-12-16): [https://www.kanazawa-kankoukyoukai.or.jp/spot/detail_10094.html](https://www.kanazawa-kankoukyoukai.or.jp/spot/detail_10094.html).
- Source (2026-12-16): [https://visitkanazawa.jp/en/attractions/detail_10195.html](https://visitkanazawa.jp/en/attractions/detail_10195.html).
- Source (2026-12-16): [https://www.kanazawa-kankoukyoukai.or.jp/spot/detail_50073.html](https://www.kanazawa-kankoukyoukai.or.jp/spot/detail_50073.html).
- Source (2026-12-16): [https://www.kanazawa-museum.jp/daisetz/](https://www.kanazawa-museum.jp/daisetz/).
- Source (2026-12-16): [https://www.kanazawa-museum.jp/daisetz/english/about.html](https://www.kanazawa-museum.jp/daisetz/english/about.html).
- Source (2026-12-16): [https://www.kanazawa-museum.jp/daisetz/access.html](https://www.kanazawa-museum.jp/daisetz/access.html).
- Source (2026-12-16): [https://www.momat.go.jp/craft-museum/en](https://www.momat.go.jp/craft-museum/en).
- Source (2026-12-16): [https://www.momat.go.jp/craft-museum/en/tickets](https://www.momat.go.jp/craft-museum/en/tickets).
- Source (2026-12-16): [https://www.momat.go.jp/craft-museum/en/access](https://www.momat.go.jp/craft-museum/en/access).
- Source (2026-12-16): [https://www.momat.go.jp/craft-museum/exhibitions/573](https://www.momat.go.jp/craft-museum/exhibitions/573).

### kanazawa

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `role`, `recommendedVisitHours.min`, `durationMetadata.basis`, `municipalityId`.

### kenroku-en

- Changed paths: `relationships.nearbyDestinationIds`, `relationships.parentDestinationId`.

### kanazawa-21

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.

### kanazawa-castle-ishikawa

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`, `municipalityId`.

### omicho-market

- Changed paths: `(whole destination record)`.

### higashi-chaya-district

- Changed paths: `(whole destination record)`.

### nagamachi-samurai-district

- Changed paths: `(whole destination record)`.

### dt-suzuki-museum

- Changed paths: `(whole destination record)`.

### national-crafts-museum-kanazawa

- Changed paths: `(whole destination record)`.

## 23. KAI-518 add Toyama places and promote Toyama hub

- Date: 2026-12-17.
- Reason: Add the eight Toyama candidates (Fugan Canal Kansui Park, Toyama Prefectural Museum of Art and Design, Toyama City Folkcraft Village, Zuiryu-ji Takaoka, Kanayamachi Casting District, Himi Banya-gai, Hotaruika Museum and Shinminato Kittokito Market), promote the existing Toyama City record to a hub with valid same-municipality featured sights, and repair same-prefecture nearby links for the touched Toyama records.
- Related PR: KAI-518 (Local work).
- Canonical SHA-256: `32d5d4fe3700` → `ef2d8dcb90de`.
- Revert: no.

- Source (2026-12-17): [https://www.kansui-park.jp/access/](https://www.kansui-park.jp/access/).
- Source (2026-12-17): [https://www.kansui-park.jp/how-to-enjoy-the-park/](https://www.kansui-park.jp/how-to-enjoy-the-park/).
- Source (2026-12-17): [https://www.info-toyama.com/attractions/11009](https://www.info-toyama.com/attractions/11009).
- Source (2026-12-17): [https://fugan-suijo-line.jp/](https://fugan-suijo-line.jp/).
- Source (2026-12-17): [https://tad-toyama.jp/visitor/general](https://tad-toyama.jp/visitor/general).
- Source (2026-12-17): [https://tad-toyama.jp/visitor/access](https://tad-toyama.jp/visitor/access).
- Source (2026-12-17): [https://tad-toyama.jp/facility/rooftop](https://tad-toyama.jp/facility/rooftop).
- Source (2026-12-17): [https://www.info-toyama.com/attractions/80397](https://www.info-toyama.com/attractions/80397).
- Source (2026-12-17): [https://www.city.toyama.toyama.jp/etc/minzokumingei/](https://www.city.toyama.toyama.jp/etc/minzokumingei/).
- Source (2026-12-17): [https://www.city.toyama.toyama.jp/etc/minzokumingei/guide.html](https://www.city.toyama.toyama.jp/etc/minzokumingei/guide.html).
- Source (2026-12-17): [https://www.toyamashi-kankoukyoukai.jp/spot/minzokumingeimura/](https://www.toyamashi-kankoukyoukai.jp/spot/minzokumingeimura/).
- Source (2026-12-17): [https://www.info-toyama.com/attractions/11017](https://www.info-toyama.com/attractions/11017).
- Source (2026-12-17): [https://www.zuiryuji.jp/](https://www.zuiryuji.jp/).
- Source (2026-12-17): [https://www.info-toyama.com/attractions/21009](https://www.info-toyama.com/attractions/21009).
- Source (2026-12-17): [https://www.takaoka.or.jp/viewpoint/detail_3197.html](https://www.takaoka.or.jp/viewpoint/detail_3197.html).
- Source (2026-12-17): [https://www.takaoka.or.jp/viewpoint/detail_3245.html](https://www.takaoka.or.jp/viewpoint/detail_3245.html).
- Source (2026-12-17): [https://www.info-toyama.com/attractions/21100](https://www.info-toyama.com/attractions/21100).
- Source (2026-12-17): [https://www.info-toyama.com/attractions/21170](https://www.info-toyama.com/attractions/21170).
- Source (2026-12-17): [https://himi-banya.jp/guide/](https://himi-banya.jp/guide/).
- Source (2026-12-17): [https://himi-banya.jp/onsen/](https://himi-banya.jp/onsen/).
- Source (2026-12-17): [https://www.info-toyama.com/attractions/21006](https://www.info-toyama.com/attractions/21006).
- Source (2026-12-17): [https://hotaruikamuseum.com/museum/guide](https://hotaruikamuseum.com/museum/guide).
- Source (2026-12-17): [https://hotaruikamuseum.com/museum/about](https://hotaruikamuseum.com/museum/about).
- Source (2026-12-17): [https://hotaruikamuseum.com/access](https://hotaruikamuseum.com/access).
- Source (2026-12-17): [https://www.info-toyama.com/attractions/51008](https://www.info-toyama.com/attractions/51008).
- Source (2026-12-17): [https://www.info-toyama.com/attractions/80032](https://www.info-toyama.com/attractions/80032).

### toyama-city

- Changed paths: `role`, `recommendedVisitHours.min`, `durationMetadata.basis`, `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`.
- Note: Promoted existing city record to role hub; preserved ID, URL, coordinates and content; featured four same-municipality sights and repaired same-prefecture nearby links.

### toyama-glass-art-museum

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.
- Note: Existing sight repaired with Toyama City parent containment and same-municipality nearby links.

### takaoka

- Changed paths: `relationships.nearbyDestinationIds`.
- Note: Repaired same-prefecture nearby links to Takaoka and Kanayamachi sights.

### takaoka-daibutsu

- Changed paths: `relationships.nearbyDestinationIds`.
- Note: Repaired same-prefecture nearby links.

### takaoka-castle

- Changed paths: `relationships.nearbyDestinationIds`.
- Note: Repaired same-prefecture nearby links.

### himi

- Changed paths: `relationships.nearbyDestinationIds`.
- Note: Repaired same-prefecture nearby links to Himi and coastal Toyama sights.

### fugan-canal-kansui-park

- Changed paths: `(whole destination record)`.

### toyama-prefectural-museum-of-art-and-design

- Changed paths: `(whole destination record)`.

### toyama-city-folkcraft-village

- Changed paths: `(whole destination record)`.

### zuiryu-ji-takaoka

- Changed paths: `(whole destination record)`.

### kanayamachi-casting-district

- Changed paths: `(whole destination record)`.

### himi-banya-gai

- Changed paths: `(whole destination record)`.

### hotaruika-museum

- Changed paths: `(whole destination record)`.

### shinminato-kittokito-market

- Changed paths: `(whole destination record)`.

## 24. KAI-518 add Fukui places and promote Fukui hub

- Date: 2026-12-17.
- Reason: Add the eight Fukui candidates (Yokokan Garden, Fukui City History Museum, Ichijodani Asakura Family Site Museum, Echizen Matsushima Aquarium, Echizen Washi Village Papyrus House, Takefu Knife Village, Tsuruga Red Brick Warehouse and Kehi Jingu Shrine), promote the existing Fukui city record to a hub with valid same-municipality featured sights, and repair same-prefecture nearby links for the touched Fukui records.
- Related PR: KAI-518 (Local work).
- Canonical SHA-256: `ef2d8dcb90de` → `dc1a7f951e88`.
- Revert: no.

- Source (2026-12-17): [https://www.city.fukui.lg.jp/kankou/bunka/sisetu/yokokangarden.html](https://www.city.fukui.lg.jp/kankou/bunka/sisetu/yokokangarden.html).
- Source (2026-12-17): [https://history-museum.city.fukui.lg.jp/](https://history-museum.city.fukui.lg.jp/).
- Source (2026-12-17): [https://history-museum.city.fukui.lg.jp/riyo/index.html](https://history-museum.city.fukui.lg.jp/riyo/index.html).
- Source (2026-12-17): [https://history-museum.city.fukui.lg.jp/riyo/kotsu.html](https://history-museum.city.fukui.lg.jp/riyo/kotsu.html).
- Source (2026-12-17): [https://asakura-museum.pref.fukui.lg.jp/](https://asakura-museum.pref.fukui.lg.jp/).
- Source (2026-12-17): [https://asakura-museum.pref.fukui.lg.jp/about/guidance](https://asakura-museum.pref.fukui.lg.jp/about/guidance).
- Source (2026-12-17): [https://asakura-museum.pref.fukui.lg.jp/about/access](https://asakura-museum.pref.fukui.lg.jp/about/access).
- Source (2026-12-17): [https://www.echizen-aquarium.com/](https://www.echizen-aquarium.com/).
- Source (2026-12-17): [https://www.echizen-aquarium.com/information/hours.html](https://www.echizen-aquarium.com/information/hours.html).
- Source (2026-12-17): [https://www.echizen-aquarium.com/information/price-general.html](https://www.echizen-aquarium.com/information/price-general.html).
- Source (2026-12-17): [https://www.echizen-aquarium.com/information/access.html](https://www.echizen-aquarium.com/information/access.html).
- Source (2026-12-17): [https://www.echizenwashi.jp/papyrus-house/](https://www.echizenwashi.jp/papyrus-house/).
- Source (2026-12-17): [https://www.echizenwashi.jp/access/](https://www.echizenwashi.jp/access/).
- Source (2026-12-17): [https://www.takefu-knifevillage.jp/](https://www.takefu-knifevillage.jp/).
- Source (2026-12-17): [https://www.takefu-knifevillage.jp/factory/](https://www.takefu-knifevillage.jp/factory/).
- Source (2026-12-17): [https://www.takefu-knifevillage.jp/group/](https://www.takefu-knifevillage.jp/group/).
- Source (2026-12-17): [https://www.takefu-knifevillage.jp/individualws](https://www.takefu-knifevillage.jp/individualws).
- Source (2026-12-17): [https://www.takefu-knifevillage.jp/access/](https://www.takefu-knifevillage.jp/access/).
- Source (2026-12-17): [https://tsuruga-akarenga.jp/](https://tsuruga-akarenga.jp/).
- Source (2026-12-17): [https://tsuruga-akarenga.jp/modules/info/index.php?action=PageView&page_id=5](https://tsuruga-akarenga.jp/modules/info/index.php?action=PageView&page_id=5).
- Source (2026-12-17): [https://tsuruga-akarenga.jp/modules/info/index.php?action=PageView&page_id=6](https://tsuruga-akarenga.jp/modules/info/index.php?action=PageView&page_id=6).
- Source (2026-12-17): [https://tsuruga-akarenga.jp/modules/info/index.php?action=PageView&page_id=3](https://tsuruga-akarenga.jp/modules/info/index.php?action=PageView&page_id=3).
- Source (2026-12-17): [https://kehijingu.jp/](https://kehijingu.jp/).

### fukui

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `role`, `recommendedVisitHours.min`, `durationMetadata.basis`, `municipalityId`.
- Note: Promoted the existing city record to role hub; preserved ID, official URL, coordinates and content, added Fukui:fukui municipalityId, featured four same-municipality sights and repaired same-prefecture nearby links.

### maruoka-castle-fukui

- Changed paths: `relationships.nearbyDestinationIds`, `municipalityId`.
- Note: Existing Sakai City sight assigned Fukui:sakai municipalityId and same-prefecture nearby links.

### tojinbo-cliffs-fukui

- Changed paths: `relationships.nearbyDestinationIds`.
- Note: Repaired same-prefecture nearby links to Sakai coast and Echizen Matsushima Aquarium sights.

### ichijodani-castle

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.
- Note: Existing Fukui City sight attached to the promoted Fukui hub with same-municipality nearby links; kept separate from the new Ichijodani museum record.

### echizen-kaga-kaigan

- Changed paths: `relationships.nearbyDestinationIds`.
- Note: Repaired same-prefecture nearby links to Fukui coast and craft sights.

### wakasa-wan

- Changed paths: `relationships.nearbyDestinationIds`.
- Note: Repaired same-prefecture nearby links to Tsuruga and Fukui sights.

### fukui-prefectural-dinosaur-museum

- Changed paths: `relationships.nearbyDestinationIds`.
- Note: Repaired same-prefecture nearby links to Eiheiji and Fukui; remains a Katsuyama standalone branch.

### eiheiji-temple

- Changed paths: `relationships.nearbyDestinationIds`.
- Note: Repaired same-prefecture nearby links to Fukui and Echizen craft sights; remains an Eiheiji standalone branch.

### mikuni-port-fukui

- Changed paths: `relationships.nearbyDestinationIds`.
- Note: Repaired same-prefecture nearby links to Sakai coast and aquarium sights; remains standalone.

### yokokan-garden

- Changed paths: `(whole destination record)`.

### fukui-city-history-museum

- Changed paths: `(whole destination record)`.

### ichijodani-asakura-family-site-museum

- Changed paths: `(whole destination record)`.

### echizen-matsushima-aquarium

- Changed paths: `(whole destination record)`.

### echizen-washi-village-papyrus-house

- Changed paths: `(whole destination record)`.

### takefu-knife-village

- Changed paths: `(whole destination record)`.

### tsuruga-red-brick-warehouse

- Changed paths: `(whole destination record)`.

### kehi-jingu-shrine

- Changed paths: `(whole destination record)`.

## 25. KAI-521/522 add Otaru and Asahikawa/Biei places

- Date: 2026-12-17.
- Reason: Add the seven Hokkaido candidates (Otaru Canal, Sakaimachi Street, Otaru Music Box Museum Main Building, Asahiyama Zoo, Ueno Farm, Blue Pond and Shirahige Falls), feature valid same-municipality sights under the existing Otaru City, Asahikawa City and Biei Town hubs, attach shikisai-no-oka to Biei Town while keeping Farm Tomita outside Furano City, and repair same-prefecture nearby links for the touched Hokkaido records.
- Related PR: KAI-521/KAI-522 (Local work).
- Canonical SHA-256: `dc1a7f951e88` → `bd1355e32212`.
- Revert: no.

- Source (2026-12-17): [https://www.city.otaru.lg.jp/docs/2020100900367/](https://www.city.otaru.lg.jp/docs/2020100900367/).
- Source (2026-12-17): [https://otaru.gr.jp/shop/otarucanal](https://otaru.gr.jp/shop/otarucanal).
- Source (2026-12-17): [https://www.visit-hokkaido.jp/spot/detail_10040.html](https://www.visit-hokkaido.jp/spot/detail_10040.html).
- Source (2026-12-17): [https://otaru.cc/](https://otaru.cc/).
- Source (2026-12-17): [https://otaru-sakaimachi.com/](https://otaru-sakaimachi.com/).
- Source (2026-12-17): [https://otaru-sakaimachi.com/about/](https://otaru-sakaimachi.com/about/).
- Source (2026-12-17): [https://otaru-sakaimachi.com/service/service_parking/](https://otaru-sakaimachi.com/service/service_parking/).
- Source (2026-12-17): [https://otaru.gr.jp/shop/sakaimachidori-touristinformationcenter](https://otaru.gr.jp/shop/sakaimachidori-touristinformationcenter).
- Source (2026-12-17): [https://otaru.gr.jp/project/walk-sakaimachi](https://otaru.gr.jp/project/walk-sakaimachi).
- Source (2026-12-17): [https://www.otaru-orgel.co.jp/](https://www.otaru-orgel.co.jp/).
- Source (2026-12-17): [https://www.otaru-orgel.co.jp/shop](https://www.otaru-orgel.co.jp/shop).
- Source (2026-12-17): [https://www.otaru-orgel.co.jp/floorguide](https://www.otaru-orgel.co.jp/floorguide).
- Source (2026-12-17): [https://www.otaru-orgel.co.jp/otaru-information](https://www.otaru-orgel.co.jp/otaru-information).
- Source (2026-12-17): [https://www.otaru-orgel.co.jp/craft-experience](https://www.otaru-orgel.co.jp/craft-experience).
- Source (2026-12-17): [https://www.otaru-orgel.co.jp/information/21997.html](https://www.otaru-orgel.co.jp/information/21997.html).
- Source (2026-12-17): [https://otaru.gr.jp/shop/orgel-doh-mainbuilding](https://otaru.gr.jp/shop/orgel-doh-mainbuilding).
- Source (2026-12-17): [https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/](https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/).
- Source (2026-12-17): [https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/generalinformation/d052849.html](https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/generalinformation/d052849.html).
- Source (2026-12-17): [https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/generalinformation/d053767.html](https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/generalinformation/d053767.html).
- Source (2026-12-17): [https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/event/event.html](https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/event/event.html).
- Source (2026-12-17): [https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/news-blog/osirase/d082799.html](https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/news-blog/osirase/d082799.html).
- Source (2026-12-17): [https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/news-blog/osirase/d084291.html](https://www.city.asahikawa.hokkaido.jp/asahiyamazoo/news-blog/osirase/d084291.html).
- Source (2026-12-17): [https://www.asahikawa-denkikidou.jp/schedule/zoo-airport-timetable/](https://www.asahikawa-denkikidou.jp/schedule/zoo-airport-timetable/).
- Source (2026-12-17): [https://uenofarm.net/](https://uenofarm.net/).
- Source (2026-12-17): [https://uenofarm.net/home/](https://uenofarm.net/home/).
- Source (2026-12-17): [https://uenofarm.net/%E5%96%B6%E6%A5%AD%E6%A1%88%E5%86%85/](https://uenofarm.net/%E5%96%B6%E6%A5%AD%E6%A1%88%E5%86%85/).
- Source (2026-12-17): [https://uenofarm.net/%E3%82%A2%E3%82%AF%E3%82%BB%E3%82%B9/](https://uenofarm.net/%E3%82%A2%E3%82%AF%E3%82%BB%E3%82%B9/).
- Source (2026-12-17): [https://uenofarm.net/%E5%89%8D%E5%A3%B2%E3%82%8A%E9%9B%BB%E5%AD%90%E3%83%81%E3%82%B1%E3%83%83%E3%83%88/](https://uenofarm.net/%E5%89%8D%E5%A3%B2%E3%82%8A%E9%9B%BB%E5%AD%90%E3%83%81%E3%82%B1%E3%83%83%E3%83%88/).
- Source (2026-12-17): [https://uenofarm.net/%E4%B8%8A%E9%87%8E%E3%83%95%E3%82%A1%E3%83%BC%E3%83%A0%E3%81%AE%E5%BA%AD%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6new/](https://uenofarm.net/%E4%B8%8A%E9%87%8E%E3%83%95%E3%82%A1%E3%83%BC%E3%83%A0%E3%81%AE%E5%BA%AD%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6new/).
- Source (2026-12-17): [https://www.biei-hokkaido.jp/ja/shirogane-blue-pond](https://www.biei-hokkaido.jp/ja/shirogane-blue-pond).
- Source (2026-12-17): [https://www.biei-hokkaido.jp/en/shirogane-blue-pond](https://www.biei-hokkaido.jp/en/shirogane-blue-pond).
- Source (2026-12-17): [https://www.biei-hokkaido.jp/ja/facility/shirogane-blue-pond](https://www.biei-hokkaido.jp/ja/facility/shirogane-blue-pond).
- Source (2026-12-17): [https://www.town.biei.hokkaido.jp/culture/event/news/bluepondpaidparking.html](https://www.town.biei.hokkaido.jp/culture/event/news/bluepondpaidparking.html).
- Source (2026-12-17): [https://www.town.biei.hokkaido.jp/culture/event/illuminate.html](https://www.town.biei.hokkaido.jp/culture/event/illuminate.html).
- Source (2026-12-17): [https://www.biei-hokkaido.jp/ja/facility/shirahige-waterfalls](https://www.biei-hokkaido.jp/ja/facility/shirahige-waterfalls).
- Source (2026-12-17): [https://www.biei-hokkaido.jp/en/facility/shirahige-waterfalls](https://www.biei-hokkaido.jp/en/facility/shirahige-waterfalls).

### otaru-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `recommendedVisitHours.min`, `durationMetadata.basis`.
- Note: Featured the three new Otaru City sights (otaru-canal, sakaimachi-street, otaru-music-box-museum-main-building); preserved ID, official content and coordinates, repaired same-prefecture nearby links and let derive refresh hub window metadata for 3 children.

### asahikawa-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.
- Note: Featured the two same-municipality new sights (asahiyama-zoo, ueno-farm); preserved ID/content and kept Biei sights out of the Asahikawa hub; repaired same-prefecture nearby links and refreshed hub window metadata for 2 children.

### biei-town

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `recommendedVisitHours.min`, `durationMetadata.basis`.
- Note: Featured Biei Town sights shikisai-no-oka, blue-pond and shirahige-falls; preserved ID/content, repaired same-prefecture nearby links and refreshed hub window metadata for 3 children.

### shikisai-no-oka

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.
- Note: Existing Biei flower-field ID preserved and attached to the Biei Town hub with same-prefecture nearby links; Farm Tomita remains unparented in Nakafurano.

### otaru-canal

- Changed paths: `(whole destination record)`.

### sakaimachi-street

- Changed paths: `(whole destination record)`.

### otaru-music-box-museum-main-building

- Changed paths: `(whole destination record)`.

### asahiyama-zoo

- Changed paths: `(whole destination record)`.

### ueno-farm

- Changed paths: `(whole destination record)`.

### blue-pond

- Changed paths: `(whole destination record)`.

### shirahige-falls

- Changed paths: `(whole destination record)`.

## 26. KAI-523 add Abashiri and remaining Hokkaido places

- Date: 2026-12-17.
- Reason: Add the seven Hokkaido candidates (Abashiri Prison Museum, Abashiri Drift Ice Sightseeing Icebreaker Aurora, Kushiro Marsh Observatory, Kushiro Washo Market, Hakodate Morning Market, Furano Cheese Factory and Niseko Annupuri Gondola), feature valid same-municipality sights under the existing Abashiri City, Kushiro City, Hakodate City, Furano City and Niseko Town hubs, parent existing same-municipality Goryokaku under Hakodate City, keep Nakafurano's Farm Tomita outside Furano City and preserve Biei's Shikisai-no-Oka relationship, and repair same-prefecture nearby links for the touched Hokkaido records.
- Related PR: KAI-523 (Local work).
- Canonical SHA-256: `bd1355e32212` → `ca353def0710`.
- Revert: no.

- Source (2026-12-17): [https://www.kangoku.jp/](https://www.kangoku.jp/).
- Source (2026-12-17): [https://www.kangoku.jp/info/visit](https://www.kangoku.jp/info/visit).
- Source (2026-12-17): [https://www.kangoku.jp/faq](https://www.kangoku.jp/faq).
- Source (2026-12-17): [https://www.kangoku.jp/info/facilities](https://www.kangoku.jp/info/facilities).
- Source (2026-12-17): [https://www.ms-aurora.com/abashiri/](https://www.ms-aurora.com/abashiri/).
- Source (2026-12-17): [https://www.ms-aurora.com/abashiri/prices/](https://www.ms-aurora.com/abashiri/prices/).
- Source (2026-12-17): [https://www.ms-aurora.com/abashiri/access/](https://www.ms-aurora.com/abashiri/access/).
- Source (2026-12-17): [https://www.ms-aurora.com/abashiri/faq/](https://www.ms-aurora.com/abashiri/faq/).
- Source (2026-12-17): [https://www.ms-aurora.com/abashiri/cancel/](https://www.ms-aurora.com/abashiri/cancel/).
- Source (2026-12-17): [https://www.kushiro-shitsugen-np.jp/tenbou/shitugen/](https://www.kushiro-shitsugen-np.jp/tenbou/shitugen/).
- Source (2026-12-17): [https://www.kushiro-shitsugen-np.jp/sansaku/shitugentembo/](https://www.kushiro-shitsugen-np.jp/sansaku/shitugentembo/).
- Source (2026-12-17): [https://ja.kushiro-lakeakan.com/things_to_do/3639/](https://ja.kushiro-lakeakan.com/things_to_do/3639/).
- Source (2026-12-17): [https://www.washoichiba.com/](https://www.washoichiba.com/).
- Source (2026-12-17): [https://www.washoichiba.com/info/](https://www.washoichiba.com/info/).
- Source (2026-12-17): [https://www.washoichiba.com/access/](https://www.washoichiba.com/access/).
- Source (2026-12-17): [https://www.washoichiba.com/history/](https://www.washoichiba.com/history/).
- Source (2026-12-17): [https://www.hakodate-asaichi.com/](https://www.hakodate-asaichi.com/).
- Source (2026-12-17): [https://www.hakodate-asaichi.com/about/](https://www.hakodate-asaichi.com/about/).
- Source (2026-12-17): [https://www.hakodate-asaichi.com/access/](https://www.hakodate-asaichi.com/access/).
- Source (2026-12-17): [https://www.furano-cheese.jp/](https://www.furano-cheese.jp/).
- Source (2026-12-17): [https://www.furano-cheese.jp/html/access.html](https://www.furano-cheese.jp/html/access.html).
- Source (2026-12-17): [https://www.furano-cheese.jp/html/taiken.html](https://www.furano-cheese.jp/html/taiken.html).
- Source (2026-12-17): [https://www.furano-cheese.jp/html/koubou.html](https://www.furano-cheese.jp/html/koubou.html).
- Source (2026-12-17): [https://annupuri.info/gondola/](https://annupuri.info/gondola/).
- Source (2026-12-17): [https://annupuri.info/en/gondola/](https://annupuri.info/en/gondola/).
- Source (2026-12-17): [https://annupuri.info/activities/](https://annupuri.info/activities/).
- Source (2026-12-17): [https://annupuri.info/en/](https://annupuri.info/en/).
- Source (2026-12-17): [https://annupuri.info/lift-tickets/](https://annupuri.info/lift-tickets/).

### abashiri-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.
- Note: Featured the two new Abashiri City sights (abashiri-prison-museum, abashiri-drift-ice-aurora), repaired same-prefecture nearby links and let derive refresh hub window metadata for 2 children; preserved ID, official content and coordinates.

### abashiri-prison-museum

- Changed paths: `(whole destination record)`.
- Note: Added the Abashiri City museum sight with verified hours, ordinary adult admission, walking/bus access, free parking and winter/outdoor caveats; licensed Wikimedia Commons hero image.

### abashiri-drift-ice-aurora

- Changed paths: `(whole destination record)`.
- Note: Added the seasonal Abashiri icebreaker sailing with the distinct Ryuhyo Kaido Abashiri boarding point, variable seasonal adult fare, weather/cancellation caveats and no year-round promise; licensed Wikimedia Commons hero image.

### kushiro-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.
- Note: Featured the two new Kushiro City sights (kushiro-marsh-observatory, kushiro-washo-market), repaired same-prefecture nearby links and let derive refresh hub window metadata for 2 children; preserved ID, official content and coordinates.

### kushiro-marsh-observatory

- Changed paths: `(whole destination record)`.
- Note: Added the Kushiro City observation/museum sight with verified seasonal hours, ordinary adult admission, boardwalk/weather caveats, parking and bus-stop access; licensed Wikimedia Commons hero image.

### kushiro-washo-market

- Changed paths: `(whole destination record)`.
- Note: Added the Kushiro City market sight with verified market hours and Sunday caveat, open-area admission scope, Kattedon/meal separation and walking/parking access; licensed Wikimedia Commons hero image.

### hakodate-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `recommendedVisitHours.min`, `durationMetadata.basis`.
- Note: Featured hakodate-night-view, existing same-municipality goryokaku and new hakodate-morning-market; repaired same-prefecture nearby links and let derive refresh hub window metadata for 3 children; preserved ID, official content and coordinates.

### goryokaku

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.
- Note: Parented the existing same-municipality Goryokaku record under hakodate-city and linked it to Hakodate hub siblings; preserved ID, URL, content and coordinates.

### hakodate-morning-market

- Changed paths: `(whole destination record)`.
- Note: Added the Hakodate City market sight with official hours/shop caveat, open-area admission scope, station/tram walking evidence and parking notes; licensed Wikimedia Commons hero image.

### furano-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.
- Note: Featured the new furano-cheese-factory; kept Nakafurano's Farm Tomita out of featured/parentage and only as nearby; repaired same-prefecture nearby links and let derive refresh hub window metadata for 1 child; preserved ID, content and coordinates.

### furano-cheese-factory

- Changed paths: `(whole destination record)`.
- Note: Added the Furano City food/craft sight with verified seasonal hours and closures, free admission/parking, paid workshop scope and access caveats; licensed Wikimedia Commons hero image.

### niseko-town

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.
- Note: Featured the new niseko-annupuri-gondola, repaired same-prefecture nearby links and let derive refresh hub window metadata for 1 child; preserved ID, content and coordinates.

### niseko-annupuri-gondola

- Changed paths: `(whole destination record)`.
- Note: Added the Niseko Town seasonal summer gondola with verified calendar, variable seasonal adult fare, JR Niseko Station access note and weather caveats; licensed Wikimedia Commons hero image.

## 27. KAI-524 add Niigata and Sado places

- Date: 2026-12-17.
- Reason: Add the eight Niigata candidates (Northern Culture Museum, Pia Bandai, Minatopia Niigata City History Museum, Niigata Furumachi Geigi District, Sado Kinzan Gold Mine, Shukunegi Historic District, Sado Toki Forest Park and Ponshukan Echigo-Yuzawa), feature the four new Niigata City sights alongside existing Befco Bakauke Observatory (Toki Messe) under the niigata-city hub, keep the three Sado POIs as Niigata:sado standalone records linked to sado-island and each other without parenting them to Niigata City, link Ponshukan Echigo-Yuzawa with nearby Yuzawa-area records, and repair same-prefecture nearby relationships for the touched Niigata records.
- Related PR: KAI-524 (Local work).
- Canonical SHA-256: `ca353def0710` → `59db20048a0f`.
- Revert: no.

- Source (2026-12-17): [https://hoppou-bunka.com/](https://hoppou-bunka.com/).
- Source (2026-12-17): [https://hoppou-bunka.com/access/](https://hoppou-bunka.com/access/).
- Source (2026-12-17): [https://hoppou-bunka.com/english/access/](https://hoppou-bunka.com/english/access/).
- Source (2026-12-17): [https://hoppou-bunka.com/2026/11/20/%e5%86%ac%e5%ad%a3%e3%81%8a%e3%82%88%e3%81%b3%e5%b9%b4%e6%9c%ab%e5%b9%b4%e5%a7%8b%e3%81%ae%e5%96%b6%e6%a5%ad%e6%a1%88%e5%86%85/](https://hoppou-bunka.com/2026/11/20/%e5%86%ac%e5%ad%a3%e3%81%8a%e3%82%88%e3%81%b3%e5%b9%b4%e6%9c%ab%e5%b9%b4%e5%a7%8b%e3%81%ae%e5%96%b6%e6%a5%ad%e6%a1%88%e5%86%85/).
- Source (2026-12-17): [https://www.bandai-nigiwai.jp/](https://www.bandai-nigiwai.jp/).
- Source (2026-12-17): [https://www.bandai-nigiwai.jp/about/](https://www.bandai-nigiwai.jp/about/).
- Source (2026-12-17): [https://www.bandai-nigiwai.jp/access/](https://www.bandai-nigiwai.jp/access/).
- Source (2026-12-17): [https://www.bandai-nigiwai.jp/news/2730/](https://www.bandai-nigiwai.jp/news/2730/).
- Source (2026-12-17): [https://niigata-kankou.or.jp/spot/detail_10111.html](https://niigata-kankou.or.jp/spot/detail_10111.html).
- Source (2026-12-17): [https://www.city.niigata.lg.jp/kurashi/doro/port/nigiwai/nigiwai1.html](https://www.city.niigata.lg.jp/kurashi/doro/port/nigiwai/nigiwai1.html).
- Source (2026-12-17): [https://www.nchm.jp/](https://www.nchm.jp/).
- Source (2026-12-17): [https://www.nchm.jp/?page_id=246](https://www.nchm.jp/?page_id=246).
- Source (2026-12-17): [https://www.nchm.jp/?page_id=258](https://www.nchm.jp/?page_id=258).
- Source (2026-12-17): [https://www.nchm.jp/wp-content/uploads/2026/08/2c3fa5b1e1bd13ae024022bbdb0e1641.pdf](https://www.nchm.jp/wp-content/uploads/2026/08/2c3fa5b1e1bd13ae024022bbdb0e1641.pdf).
- Source (2026-12-17): [https://niigata-kankou.or.jp/spot/detail_5609.html](https://niigata-kankou.or.jp/spot/detail_5609.html).
- Source (2026-12-17): [https://furumachi-sangyou.jp/kagai/](https://furumachi-sangyou.jp/kagai/).
- Source (2026-12-17): [https://niigata-furumachi.jp/culture_cat/kagai/](https://niigata-furumachi.jp/culture_cat/kagai/).
- Source (2026-12-17): [https://niigata-furumachi.jp/access/](https://niigata-furumachi.jp/access/).
- Source (2026-12-17): [https://niigata-furumachi.jp/access/access_parking/](https://niigata-furumachi.jp/access/access_parking/).
- Source (2026-12-17): [https://niigata-kankou.or.jp/news/detail_108.html](https://niigata-kankou.or.jp/news/detail_108.html).
- Source (2026-12-17): [https://www.sado-kinzan.com/](https://www.sado-kinzan.com/).
- Source (2026-12-17): [https://www.sado-kinzan.com/price/](https://www.sado-kinzan.com/price/).
- Source (2026-12-17): [https://www.sado-kinzan.com/sadogoldmine/](https://www.sado-kinzan.com/sadogoldmine/).
- Source (2026-12-17): [https://www.sado-kinzan.com/access/](https://www.sado-kinzan.com/access/).
- Source (2026-12-17): [https://www.sado-kinzan.com/information/122/](https://www.sado-kinzan.com/information/122/).
- Source (2026-12-17): [https://www.sado-kinzan.com/information/123/](https://www.sado-kinzan.com/information/123/).
- Source (2026-12-17): [https://www.sado-kinzan.com/information/14/](https://www.sado-kinzan.com/information/14/).
- Source (2026-12-17): [https://www.sado-kinzan.com/en/](https://www.sado-kinzan.com/en/).
- Source (2026-12-17): [https://shukunegi.com/](https://shukunegi.com/).
- Source (2026-12-17): [https://shukunegi.com/about/](https://shukunegi.com/about/).
- Source (2026-12-17): [https://shukunegi.com/walk/](https://shukunegi.com/walk/).
- Source (2026-12-17): [https://shukunegi.com/museum/](https://shukunegi.com/museum/).
- Source (2026-12-17): [https://shukunegi.com/access/](https://shukunegi.com/access/).
- Source (2026-12-17): [https://shukunegi.com/spot/kanekoya/](https://shukunegi.com/spot/kanekoya/).
- Source (2026-12-17): [https://shukunegi.com/spot/seikurou/](https://shukunegi.com/spot/seikurou/).
- Source (2026-12-17): [https://shukunegi.com/spot/sankakuya/](https://shukunegi.com/spot/sankakuya/).
- Source (2026-12-17): [https://shukunegi.com/spot/ogiminzokuhakubutsukan/](https://shukunegi.com/spot/ogiminzokuhakubutsukan/).
- Source (2026-12-17): [https://www.visitsado.com/spot/detail0121/](https://www.visitsado.com/spot/detail0121/).
- Source (2026-12-17): [https://www.city.sado.niigata.jp/site/tokinomori/](https://www.city.sado.niigata.jp/site/tokinomori/).
- Source (2026-12-17): [https://www.city.sado.niigata.jp/site/tokinomori/1161.html](https://www.city.sado.niigata.jp/site/tokinomori/1161.html).
- Source (2026-12-17): [https://www.city.sado.niigata.jp/site/tokinomori/469.html](https://www.city.sado.niigata.jp/site/tokinomori/469.html).
- Source (2026-12-17): [https://www.city.sado.niigata.jp/site/tokinomori/32239.html](https://www.city.sado.niigata.jp/site/tokinomori/32239.html).
- Source (2026-12-17): [https://www.city.sado.niigata.jp/site/tokinomori/1044.html](https://www.city.sado.niigata.jp/site/tokinomori/1044.html).
- Source (2026-12-17): [https://www.ponshukan.com/](https://www.ponshukan.com/).
- Source (2026-12-17): [https://www.ponshukan.com/yuzawa/](https://www.ponshukan.com/yuzawa/).
- Source (2026-12-17): [https://www.ponshukan.com/access/](https://www.ponshukan.com/access/).
- Source (2026-12-17): [https://www.ponshukan.com/en/](https://www.ponshukan.com/en/).
- Source (2026-12-17): [https://niigata-kankou.or.jp/spot/detail_7110.html](https://niigata-kankou.or.jp/spot/detail_7110.html).

### niigata-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`.

### toki-messe-tower-niigata

- Changed paths: `relationships.nearbyDestinationIds`.

### northern-culture-museum

- Changed paths: `(whole destination record)`.

### pia-bandai

- Changed paths: `(whole destination record)`.

### minatopia-niigata-history-museum

- Changed paths: `(whole destination record)`.

### furumachi-geigi-district

- Changed paths: `(whole destination record)`.

### sado-island

- Changed paths: `relationships.nearbyDestinationIds`.

### sado-kinzan-gold-mine

- Changed paths: `(whole destination record)`.

### shukunegi-historic-district

- Changed paths: `(whole destination record)`.

### sado-toki-forest-park

- Changed paths: `(whole destination record)`.

### gala-yuzawa

- Changed paths: `relationships.nearbyDestinationIds`.

### kiyotsu-gorge-niigata

- Changed paths: `relationships.nearbyDestinationIds`.

### ponshukan-echigo-yuzawa

- Changed paths: `(whole destination record)`.

## 28. KAI-525 add Yamagata and Tsuruoka places

- Date: 2026-12-17.
- Reason: Add the seven Yamagata candidates (Kamo Aquarium, Chido Museum in Tsuruoka City; Sankyo Soko Rice Warehouses and Honma Museum of Art in Sakata City; Zao Ropeway Juhyo Kogen in Yamagata City; Tendo Shogi Museum in Tendo City; Yonezawa Uesugi Shrine in Yonezawa City), build out the existing yamagata-city hub by featuring valid same-municipality sights (Yamadera, Yamagata Bunshokan, Yamagata Castle and Zao Ropeway Juhyo Kogen), keep the Tsuruoka, Sakata, Tendo and Yonezawa records as standalone places without fabricating city hubs or false parents, and repair same-prefecture nearby links across all Yamagata records including removal of the stale cross-prefecture zao-fox-village-miyagi link.
- Related PR: KAI-525 (Local work).
- Canonical SHA-256: `59db20048a0f` → `1b479e64626e`.
- Revert: no.

- Source (2026-12-17): [https://kamo-kurage.jp/](https://kamo-kurage.jp/).
- Source (2026-12-17): [https://kamo-kurage.jp/nyukan/](https://kamo-kurage.jp/nyukan/).
- Source (2026-12-17): [https://kamo-kurage.jp/access/](https://kamo-kurage.jp/access/).
- Source (2026-12-17): [https://kamo-kurage.jp/qanda/](https://kamo-kurage.jp/qanda/).
- Source (2026-12-17): [https://kamo-kurage.jp/topics/post-kurage17074/](https://kamo-kurage.jp/topics/post-kurage17074/).
- Source (2026-12-17): [https://kamo-kurage.jp/access/page-kurage5293/](https://kamo-kurage.jp/access/page-kurage5293/).
- Source (2026-12-17): [https://www.shonaikotsu.jp/local_bus/unchin.html](https://www.shonaikotsu.jp/local_bus/unchin.html).
- Source (2026-12-17): [https://www.shonaikotsu.jp/tourism/yunohama.html](https://www.shonaikotsu.jp/tourism/yunohama.html).
- Source (2026-12-17): [https://www.shonaikotsu.jp/local_bus/t04_kamo.html](https://www.shonaikotsu.jp/local_bus/t04_kamo.html).
- Source (2026-12-17): [https://www.chido.jp/](https://www.chido.jp/).
- Source (2026-12-17): [https://www.chido.jp/guide-2/](https://www.chido.jp/guide-2/).
- Source (2026-12-17): [https://www.chido.jp/access/](https://www.chido.jp/access/).
- Source (2026-12-17): [https://www.chido.jp/about/](https://www.chido.jp/about/).
- Source (2026-12-17): [https://www.city.sakata.lg.jp/bunka/bunkazai/bunkazaishisetsu/sankyosouko.html](https://www.city.sakata.lg.jp/bunka/bunkazai/bunkazaishisetsu/sankyosouko.html).
- Source (2026-12-17): [https://www.city.sakata.lg.jp/bunka/bunkazai/bunkazaishisetsu/syounaimai_siryoukan.html](https://www.city.sakata.lg.jp/bunka/bunkazai/bunkazaishisetsu/syounaimai_siryoukan.html).
- Source (2026-12-17): [https://sakata-kankou.com/spot/30159](https://sakata-kankou.com/spot/30159).
- Source (2026-12-17): [https://sakata-kankou.com/traffic/41364](https://sakata-kankou.com/traffic/41364).
- Source (2026-12-17): [https://www.homma-museum.or.jp/](https://www.homma-museum.or.jp/).
- Source (2026-12-17): [https://www.homma-museum.or.jp/use/](https://www.homma-museum.or.jp/use/).
- Source (2026-12-17): [https://www.homma-museum.or.jp/facilities/](https://www.homma-museum.or.jp/facilities/).
- Source (2026-12-17): [https://www.homma-museum.or.jp/about/](https://www.homma-museum.or.jp/about/).
- Source (2026-12-17): [https://sakata-kankou.com/spot/30385](https://sakata-kankou.com/spot/30385).
- Source (2026-12-17): [https://zaoropeway.co.jp/](https://zaoropeway.co.jp/).
- Source (2026-12-17): [https://zaoropeway.co.jp/winter/guide.php](https://zaoropeway.co.jp/winter/guide.php).
- Source (2026-12-17): [https://zaoropeway.co.jp/summer/guide.php](https://zaoropeway.co.jp/summer/guide.php).
- Source (2026-12-17): [https://zaoropeway.co.jp/winter/en.php](https://zaoropeway.co.jp/winter/en.php).
- Source (2026-12-17): [https://zaoropeway.co.jp/winter/access.php](https://zaoropeway.co.jp/winter/access.php).
- Source (2026-12-17): [https://zaoropeway.co.jp/winter/juhyo.php](https://zaoropeway.co.jp/winter/juhyo.php).
- Source (2026-12-17): [https://zaoropeway.co.jp/winter/ticket.php](https://zaoropeway.co.jp/winter/ticket.php).
- Source (2026-12-17): [https://zaoropeway.co.jp/winter/company.php](https://zaoropeway.co.jp/winter/company.php).
- Source (2026-12-17): [https://www.yamagatakotsu.jp/busroute1/z90/](https://www.yamagatakotsu.jp/busroute1/z90/).
- Source (2026-12-17): [https://www.city.tendo.yamagata.jp/tourism/shogi/shisetsu.html](https://www.city.tendo.yamagata.jp/tourism/shogi/shisetsu.html).
- Source (2026-12-17): [https://bussan-tendo.gr.jp/museum/](https://bussan-tendo.gr.jp/museum/).
- Source (2026-12-17): [https://www.city.tendo.yamagata.jp/tourism/shogi/](https://www.city.tendo.yamagata.jp/tourism/shogi/).
- Source (2026-12-17): [https://uesugi-jinja.or.jp/](https://uesugi-jinja.or.jp/).
- Source (2026-12-17): [https://uesugi-jinja.or.jp/info/](https://uesugi-jinja.or.jp/info/).
- Source (2026-12-17): [https://uesugi-jinja.or.jp/access/](https://uesugi-jinja.or.jp/access/).
- Source (2026-12-17): [https://uesugi-jinja.or.jp/history/](https://uesugi-jinja.or.jp/history/).
- Source (2026-12-17): [https://uesugi-keishoden.jp/](https://uesugi-keishoden.jp/).
- Source (2026-12-17): [https://uesugi-keishoden.jp/info/](https://uesugi-keishoden.jp/info/).
- Source (2026-12-17): [https://uesugi-keishoden.jp/access/](https://uesugi-keishoden.jp/access/).
- Source (2026-12-17): [https://uesugi-keishoden.jp/faq/](https://uesugi-keishoden.jp/faq/).
- Source (2026-12-17): [https://uesugi-keishoden.jp/2026/11/25/2026%e5%b9%b4-%e7%a8%bd%e7%85%a7%e6%ae%bf%e5%86%ac%e5%ad%a3%e4%bc%91%e9%a4%a8%e3%81%ae%e3%81%8a%e7%9f%a5%e3%82%89%e3%81%9b/](https://uesugi-keishoden.jp/2026/11/25/2026%e5%b9%b4-%e7%a8%bd%e7%85%a7%e6%ae%bf%e5%86%ac%e5%ad%a3%e4%bc%91%e9%a4%a8%e3%81%ae%e3%81%8a%e7%9f%a5%e3%82%89%e3%81%9b/).

### yamagata-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### yamagata-castle

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.

### yamagata-bunshokan

- Changed paths: `relationships.nearbyDestinationIds`.

### yamadera-yamagata

- Changed paths: `relationships.nearbyDestinationIds`.

### mount-zao-yamagata

- Changed paths: `relationships.nearbyDestinationIds`.

### okama-crater-yamagata

- Changed paths: `relationships.nearbyDestinationIds`.

### ginzan-onsen-yamagata

- Changed paths: `relationships.nearbyDestinationIds`.

### kaminoyama-castle-town

- Changed paths: `relationships.nearbyDestinationIds`.

### dewa-sanzan-yamagata

- Changed paths: `relationships.nearbyDestinationIds`.

### chokai

- Changed paths: `relationships.nearbyDestinationIds`.

### kamo-aquarium

- Changed paths: `(whole destination record)`.

### chido-museum

- Changed paths: `(whole destination record)`.

### sankyo-soko-rice-warehouses

- Changed paths: `(whole destination record)`.

### honma-museum-of-art

- Changed paths: `(whole destination record)`.

### zao-ropeway-juhyo-kogen

- Changed paths: `(whole destination record)`.

### tendo-shogi-museum

- Changed paths: `(whole destination record)`.

### yonezawa-uesugi-shrine

- Changed paths: `(whole destination record)`.

## 29. KAI-526 add Tottori places and promote hub

- Date: 2026-12-17.
- Reason: Add the eight Tottori candidates (Sand Museum, Uradome Coast Island Cruise departure and Tottori City History Museum Yamabikokan around Tottori City/Iwami; Tottori Prefectural Museum of Art Kurayoshi, Tottori Nijisseiki Pear Museum, Mizuki Shigeru Road, Gosho Aoyama Manga Factory and Daisen-ji Temple approach across Kurayoshi/Sakaiminato/Hokuei/Daisen), promote the existing tottori-city hub by featuring valid same-municipality sights (Tottori Sand Dunes, Sand Museum, Tottori Castle and Yamabikokan), keep the existing Kurayoshi white-wall district, Uradome Coast, Tottori Sand Dunes and wide Daisen-Oki/Sanin Kaigan park identities intact without duplicate cards or false parenting, and repair same-prefecture nearby links across all 17 Tottori records including removal of the stale cross-prefecture Hiroshima/Onomichi/Hatsukaichi template links from tottori-city.
- Related PR: KAI-526 (Local work).
- Canonical SHA-256: `1b479e64626e` → `44d582ed9971`.
- Revert: no.

- Source (2026-12-17): [https://1174.sanin.jp/](https://1174.sanin.jp/).
- Source (2026-12-17): [https://1174.sanin.jp/parkguide/accessmap/](https://1174.sanin.jp/parkguide/accessmap/).
- Source (2026-12-17): [https://1174.sanin.jp/parkguide/parkinfo/](https://1174.sanin.jp/parkguide/parkinfo/).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Daisenji_01.jpg](https://commons.wikimedia.org/wiki/File:Daisenji_01.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Gosho-Aoyama_Manga-Factory_Outside.jpg](https://commons.wikimedia.org/wiki/File:Gosho-Aoyama_Manga-Factory_Outside.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Mizuki_Shigeru_Road_2026.jpg](https://commons.wikimedia.org/wiki/File:Mizuki_Shigeru_Road_2026.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Tottori_City_Historical_Museum01n4350.jpg](https://commons.wikimedia.org/wiki/File:Tottori_City_Historical_Museum01n4350.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Tottori_Nijisseiki_Pear_Museum01n4592.jpg](https://commons.wikimedia.org/wiki/File:Tottori_Nijisseiki_Pear_Museum01n4592.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Tottori_Prefectural_Museum_of_Art.jpg](https://commons.wikimedia.org/wiki/File:Tottori_Prefectural_Museum_of_Art.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Tottori_Sand_Museum.jpg](https://commons.wikimedia.org/wiki/File:Tottori_Sand_Museum.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Uradome_Coast_Sengan-Matsushima.JPG](https://commons.wikimedia.org/wiki/File:Uradome_Coast_Sengan-Matsushima.JPG).
- Source (2026-12-17): [https://daisenji.jp/](https://daisenji.jp/).
- Source (2026-12-17): [https://daisenji.jp/pages/1/detail=1/b_id=4/block4_limit=10/p4=1](https://daisenji.jp/pages/1/detail=1/b_id=4/block4_limit=10/p4=1).
- Source (2026-12-17): [https://daisenji.jp/pages/10/](https://daisenji.jp/pages/10/).
- Source (2026-12-17): [https://daisenji.jp/pages/2/](https://daisenji.jp/pages/2/).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B1%B1%E5%AF%BA_(%E9%B3%A5%E5%8F%96%E7%9C%8C%E5%A4%A7%E5%B1%B1%E7%94%BA)](<https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B1%B1%E5%AF%BA_(%E9%B3%A5%E5%8F%96%E7%9C%8C%E5%A4%A7%E5%B1%B1%E7%94%BA)>).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E6%B0%B4%E6%9C%A8%E3%81%97%E3%81%92%E3%82%8B%E3%83%AD%E3%83%BC%E3%83%89](https://ja.wikipedia.org/wiki/%E6%B0%B4%E6%9C%A8%E3%81%97%E3%81%92%E3%82%8B%E3%83%AD%E3%83%BC%E3%83%89).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E7%A0%82%E3%81%AE%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%A0%82%E3%81%AE%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E9%9D%92%E5%B1%B1%E5%89%9B%E6%98%8C%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8](https://ja.wikipedia.org/wiki/%E9%9D%92%E5%B1%B1%E5%89%9B%E6%98%8C%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E9%B3%A5%E5%8F%96%E4%BA%8C%E5%8D%81%E4%B8%96%E7%B4%80%E6%A2%A8%E8%A8%98%E5%BF%B5%E9%A4%A8](https://ja.wikipedia.org/wiki/%E9%B3%A5%E5%8F%96%E4%BA%8C%E5%8D%81%E4%B8%96%E7%B4%80%E6%A2%A8%E8%A8%98%E5%BF%B5%E9%A4%A8).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E9%B3%A5%E5%8F%96%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E9%B3%A5%E5%8F%96%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E9%B3%A5%E5%8F%96%E7%9C%8C%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E9%B3%A5%E5%8F%96%E7%9C%8C%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-17): [https://maps.app.goo.gl/FM9tKriGJtxBr7a58](https://maps.app.goo.gl/FM9tKriGJtxBr7a58).
- Source (2026-12-17): [https://mizuki.sakaiminato.net/](https://mizuki.sakaiminato.net/).
- Source (2026-12-17): [https://mizuki.sakaiminato.net/information/](https://mizuki.sakaiminato.net/information/).
- Source (2026-12-17): [https://tottori-moa.jp/](https://tottori-moa.jp/).
- Source (2026-12-17): [https://tottori-moa.jp/exhibition-category/special/](https://tottori-moa.jp/exhibition-category/special/).
- Source (2026-12-17): [https://tottori-moa.jp/exhibition/view/godzilla/](https://tottori-moa.jp/exhibition/view/godzilla/).
- Source (2026-12-17): [https://tottori-moa.jp/visit/access/](https://tottori-moa.jp/visit/access/).
- Source (2026-12-17): [https://tottori-moa.jp/visit/info/](https://tottori-moa.jp/visit/info/).
- Source (2026-12-17): [https://tourismdaisen.com/about_daisen/access/](https://tourismdaisen.com/about_daisen/access/).
- Source (2026-12-17): [https://tourismdaisen.com/feature/12/](https://tourismdaisen.com/feature/12/).
- Source (2026-12-17): [https://tourismdaisen.com/info/news/douro_joho/](https://tourismdaisen.com/info/news/douro_joho/).
- Source (2026-12-17): [https://web.archive.org/web/20260722135028/https://yourun1000.com/yuransen_uradome/](https://web.archive.org/web/20260722135028/https://yourun1000.com/yuransen_uradome/).
- Source (2026-12-17): [https://www.gamf.jp/](https://www.gamf.jp/).
- Source (2026-12-17): [https://www.gamf.jp/1959.html](https://www.gamf.jp/1959.html).
- Source (2026-12-17): [https://www.gamf.jp/42.html](https://www.gamf.jp/42.html).
- Source (2026-12-17): [https://www.google.com/maps/embed/v1/place?q=35.391062,133.53487](https://www.google.com/maps/embed/v1/place?q=35.391062,133.53487).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=35.431251&mlon=133.835552#map=17/35.431251/133.835552](https://www.openstreetmap.org/?mlat=35.431251&mlon=133.835552#map=17/35.431251/133.835552).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=35.498182&mlon=133.761922#map=17/35.498182/133.761922](https://www.openstreetmap.org/?mlat=35.498182&mlon=133.761922#map=17/35.498182/133.761922).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=35.498991&mlon=134.244048#map=17/35.498991/134.244048](https://www.openstreetmap.org/?mlat=35.498991&mlon=134.244048#map=17/35.498991/134.244048).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=35.539653&mlon=134.238314#map=17/35.539653/134.238314](https://www.openstreetmap.org/?mlat=35.539653&mlon=134.238314#map=17/35.539653/134.238314).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=35.546124&mlon=133.228746#map=17/35.546124/133.228746](https://www.openstreetmap.org/?mlat=35.546124&mlon=133.228746#map=17/35.546124/133.228746).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=35.578083&mlon=134.287964#map=17/35.578083/134.287964](https://www.openstreetmap.org/?mlat=35.578083&mlon=134.287964#map=17/35.578083/134.287964).
- Source (2026-12-17): [https://www.sakaiminato.net/](https://www.sakaiminato.net/).
- Source (2026-12-17): [https://www.sakaiminato.net/about/how-to-play-mizukishigeru-road-2/](https://www.sakaiminato.net/about/how-to-play-mizukishigeru-road-2/).
- Source (2026-12-17): [https://www.sakaiminato.net/magazine/road_202404/](https://www.sakaiminato.net/magazine/road_202404/).
- Source (2026-12-17): [https://www.sand-museum.jp/](https://www.sand-museum.jp/).
- Source (2026-12-17): [https://www.sand-museum.jp/access/](https://www.sand-museum.jp/access/).
- Source (2026-12-17): [https://www.sand-museum.jp/faq/](https://www.sand-museum.jp/faq/).
- Source (2026-12-17): [https://www.sand-museum.jp/information/](https://www.sand-museum.jp/information/).
- Source (2026-12-17): [https://www.sand-museum.jp/news/maeuri2027si_p/](https://www.sand-museum.jp/news/maeuri2027si_p/).
- Source (2026-12-17): [https://www.sand-museum.jp/news/osirase26_27/](https://www.sand-museum.jp/news/osirase26_27/).
- Source (2026-12-17): [https://www.sand-museum.jp/news/subgate_osirase/](https://www.sand-museum.jp/news/subgate_osirase/).
- Source (2026-12-17): [https://www.tbz.or.jp/yamabikokan/](https://www.tbz.or.jp/yamabikokan/).
- Source (2026-12-17): [https://www.tbz.or.jp/yamabikokan/guide/](https://www.tbz.or.jp/yamabikokan/guide/).
- Source (2026-12-17): [https://www.tbz.or.jp/yamabikokan/guide/access/](https://www.tbz.or.jp/yamabikokan/guide/access/).
- Source (2026-12-17): [https://www.tbz.or.jp/yamabikokan/guide/value/](https://www.tbz.or.jp/yamabikokan/guide/value/).
- Source (2026-12-17): [https://www.tbz.or.jp/yamabikokan/news/11022/](https://www.tbz.or.jp/yamabikokan/news/11022/).
- Source (2026-12-17): [https://yourun1000.com/](https://yourun1000.com/).
- Source (2026-12-17): [https://yourun1000.com/access/](https://yourun1000.com/access/).
- Source (2026-12-17): [https://yourun1000.com/company/](https://yourun1000.com/company/).
- Source (2026-12-17): [https://yourun1000.com/faq-list/](https://yourun1000.com/faq-list/).
- Source (2026-12-17): [https://yourun1000.com/yuransen_uradome/](https://yourun1000.com/yuransen_uradome/).

### tottori-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `recommendedVisitHours.min`, `durationMetadata.basis`.

### tottori-sand-dunes

- Changed paths: `relationships.nearbyDestinationIds`.

### uradome-coast

- Changed paths: `relationships.nearbyDestinationIds`.

### tottori-castle

- Changed paths: `relationships.nearbyDestinationIds`, `relationships.parentDestinationId`.

### sanin-kaigan

- Changed paths: `relationships.nearbyDestinationIds`.

### daisen-oki

- Changed paths: `relationships.nearbyDestinationIds`.

### misasa-onsen

- Changed paths: `relationships.nearbyDestinationIds`.

### kurayoshi

- Changed paths: `relationships.nearbyDestinationIds`.

### yonago

- Changed paths: `relationships.nearbyDestinationIds`.

### sand-museum

- Changed paths: `(whole destination record)`.

### uradome-coast-island-cruise

- Changed paths: `(whole destination record)`.

### tottori-city-history-museum-yamabikokan

- Changed paths: `(whole destination record)`.

### tottori-prefectural-museum-of-art-kurayoshi

- Changed paths: `(whole destination record)`.

### tottori-nijisseiki-pear-museum

- Changed paths: `(whole destination record)`.

### mizuki-shigeru-road

- Changed paths: `(whole destination record)`.

### gosho-aoyama-manga-factory

- Changed paths: `(whole destination record)`.

### daisen-ji-temple-approach

- Changed paths: `(whole destination record)`.

## 30. KAI-527 add Tochigi and Lake Chuzenji places

- Date: 2026-12-17.
- Reason: Add the eight Tochigi candidates (Lake Chuzenji east shore, Senjogahara boardwalk from Akanuma and Ryuzu Falls in Oku-Nikko/Nikko City; Kirasse Gyoza Food Hall and Utsunomiya Futaarayama Shrine in Utsunomiya City; Nasu Animal Kingdom and Nasu Stained Glass Museum in Nasu Town; Tamozawa Imperial Villa Memorial Park in Nikko City), repair and feature the existing same-municipality sights under the Nikko City, Utsunomiya City and Ashikaga City hubs while keeping the broad Nikko National Park record and Nasu town standalone without false parenting or a duplicate Lake Chuzenji overview, and convert stale cross-prefecture nearby links across Nikko City into same-prefecture Tochigi links.
- Related PR: KAI-527 (Local work).
- Canonical SHA-256: `44d582ed9971` → `c6acb6bc5e52`.
- Revert: no.

- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:%E5%AE%87%E9%83%BD%E5%AE%AE%E4%BA%8C%E8%8D%92%E5%B1%B1%E7%A5%9E%E7%A4%BE_%E6%8B%9D%E6%AE%BF.JPG](https://commons.wikimedia.org/wiki/File:%E5%AE%87%E9%83%BD%E5%AE%AE%E4%BA%8C%E8%8D%92%E5%B1%B1%E7%A5%9E%E7%A4%BE_%E6%8B%9D%E6%AE%BF.JPG).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:190725_Nasu_Stained_Glass_Museum_Nasu_Tochigi_pref_Japan02s3.jpg](https://commons.wikimedia.org/wiki/File:190725_Nasu_Stained_Glass_Museum_Nasu_Tochigi_pref_Japan02s3.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Gy%C5%8Dza_001.jpg](https://commons.wikimedia.org/wiki/File:Gy%C5%8Dza_001.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:JP-09_Nasu_Animal_Kingdom.jpg](https://commons.wikimedia.org/wiki/File:JP-09_Nasu_Animal_Kingdom.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Mount_nantai_and_lake_chuzenji.jpg](https://commons.wikimedia.org/wiki/File:Mount_nantai_and_lake_chuzenji.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Ryuzu_no_taki_a.jpg](https://commons.wikimedia.org/wiki/File:Ryuzu_no_taki_a.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Senjogahara_Marsh_@_Nikko_(9821603235).jpg](<https://commons.wikimedia.org/wiki/File:Senjogahara_Marsh_@_Nikko_(9821603235).jpg>).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Tamozawa_Imperial_Villa_2018_(002).jpg](<https://commons.wikimedia.org/wiki/File:Tamozawa_Imperial_Villa_2018_(002).jpg>).
- Source (2026-12-17): [https://futaarayamajinja.jp/](https://futaarayamajinja.jp/).
- Source (2026-12-17): [https://futaarayamajinja.jp/access/](https://futaarayamajinja.jp/access/).
- Source (2026-12-17): [https://futaarayamajinja.jp/keidai/](https://futaarayamajinja.jp/keidai/).
- Source (2026-12-17): [https://futaarayamajinja.jp/kitou/](https://futaarayamajinja.jp/kitou/).
- Source (2026-12-17): [https://futaarayamajinja.jp/oshirase/030802jikan/](https://futaarayamajinja.jp/oshirase/030802jikan/).
- Source (2026-12-17): [https://futaarayamajinja.jp/oshirase/20260331/](https://futaarayamajinja.jp/oshirase/20260331/).
- Source (2026-12-17): [https://futaarayamajinja.jp/yuisyo/](https://futaarayamajinja.jp/yuisyo/).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E7%A6%85%E5%AF%BA%E6%B9%96](https://ja.wikipedia.org/wiki/%E4%B8%AD%E7%A6%85%E5%AF%BA%E6%B9%96).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E4%BA%8C%E8%8D%92%E5%B1%B1%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E4%BA%8C%E8%8D%92%E5%B1%B1%E7%A5%9E%E7%A4%BE).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E6%88%A6%E5%A0%B4%E3%83%B6%E5%8E%9F](https://ja.wikipedia.org/wiki/%E6%88%A6%E5%A0%B4%E3%83%B6%E5%8E%9F).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E6%97%A5%E5%85%89%E7%94%B0%E6%AF%8D%E6%B2%A2%E5%BE%A1%E7%94%A8%E9%82%B8%E8%A8%98%E5%BF%B5%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%97%A5%E5%85%89%E7%94%B0%E6%AF%8D%E6%B2%A2%E5%BE%A1%E7%94%A8%E9%82%B8%E8%A8%98%E5%BF%B5%E5%85%AC%E5%9C%92).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E6%9D%A5%E3%82%89%E3%81%A3%E3%81%9B](https://ja.wikipedia.org/wiki/%E6%9D%A5%E3%82%89%E3%81%A3%E3%81%9B).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E7%AB%9C%E9%A0%AD%E3%81%AE%E6%BB%9D](https://ja.wikipedia.org/wiki/%E7%AB%9C%E9%A0%AD%E3%81%AE%E6%BB%9D).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E9%82%A3%E9%A0%88%E3%81%A9%E3%81%86%E3%81%B6%E3%81%A4%E7%8E%8B%E5%9B%BD](https://ja.wikipedia.org/wiki/%E9%82%A3%E9%A0%88%E3%81%A9%E3%81%86%E3%81%B6%E3%81%A4%E7%8E%8B%E5%9B%BD).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E9%82%A3%E9%A0%88%E7%94%BA%E5%A4%A7%E5%B3%B61042-1](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E9%82%A3%E9%A0%88%E7%94%BA%E5%A4%A7%E5%B3%B61042-1).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E9%82%A3%E9%A0%88%E7%94%BA%E9%AB%98%E4%B9%85%E4%B8%991790](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E9%82%A3%E9%A0%88%E7%94%BA%E9%AB%98%E4%B9%85%E4%B8%991790).
- Source (2026-12-17): [https://nasu-oukoku.com/](https://nasu-oukoku.com/).
- Source (2026-12-17): [https://nasu-oukoku.com/?calendar=%e9%96%8b%e5%9b%bd%e6%97%a5%e3%82%ab%e3%83%ac%e3%83%b3%e3%83%80%e3%83%bc](https://nasu-oukoku.com/?calendar=%e9%96%8b%e5%9b%bd%e6%97%a5%e3%82%ab%e3%83%ac%e3%83%b3%e3%83%80%e3%83%bc).
- Source (2026-12-17): [https://nasu-oukoku.com/?p=1122](https://nasu-oukoku.com/?p=1122).
- Source (2026-12-17): [https://nasu-oukoku.com/?p=13488](https://nasu-oukoku.com/?p=13488).
- Source (2026-12-17): [https://nasu-oukoku.com/?p=14274](https://nasu-oukoku.com/?p=14274).
- Source (2026-12-17): [https://nasu-oukoku.com/?p=1607](https://nasu-oukoku.com/?p=1607).
- Source (2026-12-17): [https://nasu-oukoku.com/?p=1900](https://nasu-oukoku.com/?p=1900).
- Source (2026-12-17): [https://nasu-oukoku.com/?p=7422](https://nasu-oukoku.com/?p=7422).
- Source (2026-12-17): [https://sgm-nasu.com/](https://sgm-nasu.com/).
- Source (2026-12-17): [https://sgm-nasu.com/about/](https://sgm-nasu.com/about/).
- Source (2026-12-17): [https://sgm-nasu.com/access/](https://sgm-nasu.com/access/).
- Source (2026-12-17): [https://sgm-nasu.com/faq/](https://sgm-nasu.com/faq/).
- Source (2026-12-17): [https://sgm-nasu.com/news/opentime2026-2027/](https://sgm-nasu.com/news/opentime2026-2027/).
- Source (2026-12-17): [https://www.gyozakai.com/kirasse/](https://www.gyozakai.com/kirasse/).
- Source (2026-12-17): [https://www.nasukogen.org/spotsearch/detail.php?id=100121227](https://www.nasukogen.org/spotsearch/detail.php?id=100121227).
- Source (2026-12-17): [https://www.nikko-kankou.org/features/66](https://www.nikko-kankou.org/features/66).
- Source (2026-12-17): [https://www.nikko-kankou.org/spot/10](https://www.nikko-kankou.org/spot/10).
- Source (2026-12-17): [https://www.nikko-kankou.org/spot/1115](https://www.nikko-kankou.org/spot/1115).
- Source (2026-12-17): [https://www.nikko-kankou.org/spot/117](https://www.nikko-kankou.org/spot/117).
- Source (2026-12-17): [https://www.nikko-kankou.org/spot/12](https://www.nikko-kankou.org/spot/12).
- Source (2026-12-17): [https://www.nikko-kankou.org/spot/16](https://www.nikko-kankou.org/spot/16).
- Source (2026-12-17): [https://www.nikko-kankou.org/spot/18](https://www.nikko-kankou.org/spot/18).
- Source (2026-12-17): [https://www.nikko-kankou.org/spot/6](https://www.nikko-kankou.org/spot/6).
- Source (2026-12-17): [https://www.nikko-kankou.org/spot/691](https://www.nikko-kankou.org/spot/691).
- Source (2026-12-17): [https://www.nikko-kankou.org/spot/832](https://www.nikko-kankou.org/spot/832).
- Source (2026-12-17): [https://www.nikko-kankou.org/spot/833](https://www.nikko-kankou.org/spot/833).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=36.560771&mlon=139.885246#map=17/36.560771/139.885246](https://www.openstreetmap.org/?mlat=36.560771&mlon=139.885246#map=17/36.560771/139.885246).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=36.562652&mlon=139.885793#map=17/36.562652/139.885793](https://www.openstreetmap.org/?mlat=36.562652&mlon=139.885793#map=17/36.562652/139.885793).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=36.735307&mlon=139.481821#map=17/36.735307/139.481821](https://www.openstreetmap.org/?mlat=36.735307&mlon=139.481821#map=17/36.735307/139.481821).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=36.752639&mlon=139.59147#map=17/36.752639/139.59147](https://www.openstreetmap.org/?mlat=36.752639&mlon=139.59147#map=17/36.752639/139.59147).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=36.759009&mlon=139.45133#map=17/36.759009/139.45133](https://www.openstreetmap.org/?mlat=36.759009&mlon=139.45133#map=17/36.759009/139.45133).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=36.769392&mlon=139.453134#map=17/36.769392/139.453134](https://www.openstreetmap.org/?mlat=36.769392&mlon=139.453134#map=17/36.769392/139.453134).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=37.065746&mlon=140.024429#map=17/37.065746/140.024429](https://www.openstreetmap.org/?mlat=37.065746&mlon=140.024429#map=17/37.065746/140.024429).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=37.131104&mlon=140.037369#map=17/37.131104/140.037369](https://www.openstreetmap.org/?mlat=37.131104&mlon=140.037369#map=17/37.131104/140.037369).
- Source (2026-12-17): [https://www.park-tochigi.com/tamozawa/](https://www.park-tochigi.com/tamozawa/).
- Source (2026-12-17): [https://www.park-tochigi.com/tamozawa/access](https://www.park-tochigi.com/tamozawa/access).
- Source (2026-12-17): [https://www.park-tochigi.com/tamozawa/faq](https://www.park-tochigi.com/tamozawa/faq).
- Source (2026-12-17): [https://www.pref.tochigi.lg.jp/d04/parkinglot.html](https://www.pref.tochigi.lg.jp/d04/parkinglot.html).
- Source (2026-12-17): [https://www.utsunomiya-cvb.org/spot/detail_10002.html](https://www.utsunomiya-cvb.org/spot/detail_10002.html).
- Source (2026-12-17): [https://www.utsunomiya-cvb.org/spot/detail_10017.html](https://www.utsunomiya-cvb.org/spot/detail_10017.html).

### ashikaga-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### ashikaga-flower-park-tochigi

- Changed paths: `relationships.nearbyDestinationIds`.

### kegon-falls-nikko

- Changed paths: `relationships.nearbyDestinationIds`.

### kinugawa-onsen

- Changed paths: `relationships.nearbyDestinationIds`.

### nikko-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### nikko-toshogu-shrine-tochigi

- Changed paths: `relationships.nearbyDestinationIds`.

### utsunomiya-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `recommendedVisitHours.min`, `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### utsunomiya-oya

- Changed paths: `relationships.nearbyDestinationIds`.

### ashikaga-shi-yakata

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.

### nikko-national-park

- Changed paths: `relationships.nearbyDestinationIds`.

### nasu

- Changed paths: `relationships.nearbyDestinationIds`.

### nasu-kogen-highlands

- Changed paths: `relationships.nearbyDestinationIds`.

### nasu-steam-onsen

- Changed paths: `relationships.nearbyDestinationIds`.

### lake-chuzenji-east-shore

- Changed paths: `(whole destination record)`.

### senjogahara-boardwalk-akanuma

- Changed paths: `(whole destination record)`.

### ryuzu-falls

- Changed paths: `(whole destination record)`.

### kirasse-gyoza-food-hall

- Changed paths: `(whole destination record)`.

### utsunomiya-futaarayama-shrine

- Changed paths: `(whole destination record)`.

### nasu-animal-kingdom

- Changed paths: `(whole destination record)`.

### nasu-stained-glass-museum

- Changed paths: `(whole destination record)`.

### tamozawa-imperial-villa-memorial-park

- Changed paths: `(whole destination record)`.

## 31. KAI-528 add Mie places

- Date: 2026-12-17.
- Reason: Add the seven Mie candidates (Toba Aquarium and Mikimoto Pearl Island in Toba City; Yokoyama Observatory Ago Bay and Shima Spain Village in Shima City; Iga-ryu Ninja Museum in Iga City; Suzuka Circuit Park in Suzuka City; and the distinct Akame 48 Waterfalls walking route in Nabari City), repair and feature the existing same-municipality Ise sights under the existing Ise City hub, remove stale cross-prefecture nearby links from Ise Grand Shrine, add same-prefecture Mie nearby links across the Mie cluster while keeping the Ise-Shima, Suzuka and Muro-Akame-Aoyama quasi-national park records and area entries standalone/region-scoped without fabricating city hubs, and keep the Akame walking route distinct from the broader Muro-Akame-Aoyama Quasi-National Park area record.
- Related PR: KAI-528 (Local work).
- Canonical SHA-256: `c6acb6bc5e52` → `71217b43ef80`.
- Revert: no.

- Source (2026-12-17): [https://aquarium.co.jp/](https://aquarium.co.jp/).
- Source (2026-12-17): [https://aquarium.co.jp/eigyo/](https://aquarium.co.jp/eigyo/).
- Source (2026-12-17): [https://aquarium.co.jp/eigyo/kuruma/](https://aquarium.co.jp/eigyo/kuruma/).
- Source (2026-12-17): [https://aquarium.co.jp/en/](https://aquarium.co.jp/en/).
- Source (2026-12-17): [https://aquarium.co.jp/ryoukin/](https://aquarium.co.jp/ryoukin/).
- Source (2026-12-17): [https://chubu.env.go.jp/nature/yokoyama/](https://chubu.env.go.jp/nature/yokoyama/).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Ago_Bay_and_Takami_Mountains.jpg](https://commons.wikimedia.org/wiki/File:Ago_Bay_and_Takami_Mountains.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Akame48Taki_FudoTaki.jpg](https://commons.wikimedia.org/wiki/File:Akame48Taki_FudoTaki.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Akame_48_Waterfalls-Senjutaki.jpg](https://commons.wikimedia.org/wiki/File:Akame_48_Waterfalls-Senjutaki.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Iga_Ueno_Castle,_伊賀上野城_-_panoramio_(15).jpg](<https://commons.wikimedia.org/wiki/File:Iga_Ueno_Castle,_伊賀上野城_-_panoramio_(15).jpg>).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:La_Villa_Espa%C3%B1ola_de_Shima,_Parque_Espa%C3%B1a_-_Plaza_de_Mayor.jpg](https://commons.wikimedia.org/wiki/File:La_Villa_Espa%C3%B1ola_de_Shima,_Parque_Espa%C3%B1a_-_Plaza_de_Mayor.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Matsusaka_Castle,_Honmaru.jpg](https://commons.wikimedia.org/wiki/File:Matsusaka_Castle,_Honmaru.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Meoto_Iwa_(ise_Mie).JPG](<https://commons.wikimedia.org/wiki/File:Meoto_Iwa_(ise_Mie).JPG>).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Mikimoto_Pearl_Island_from_Toba_Auqarium.jpg](https://commons.wikimedia.org/wiki/File:Mikimoto_Pearl_Island_from_Toba_Auqarium.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Mount_Gozaisho_from_Mount_Amagoi_2009-10-11.jpg](https://commons.wikimedia.org/wiki/File:Mount_Gozaisho_from_Mount_Amagoi_2009-10-11.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Nabana_no_Sato_(Winter_Illumination),_Kuwana,_Mie,_Japan,_なばなの里,_三重,_三重県_-_panoramio.jpg](<https://commons.wikimedia.org/wiki/File:Nabana_no_Sato_(Winter_Illumination),_Kuwana,_Mie,_Japan,_なばなの里,_三重,_三重県_-_panoramio.jpg>).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Naiku_04.jpg](https://commons.wikimedia.org/wiki/File:Naiku_04.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Okage_yokocho_,_おかげ横丁_-_panoramio.jpg](https://commons.wikimedia.org/wiki/File:Okage_yokocho_,_おかげ横丁_-_panoramio.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:SUZUKA_CIRCUIT_MAIN_GATE.jpg](https://commons.wikimedia.org/wiki/File:SUZUKA_CIRCUIT_MAIN_GATE.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Sign,_Ninja_MUSEUM_of_Igaryu_-_Jun_28,_2014.jpg](https://commons.wikimedia.org/wiki/File:Sign,_Ninja_MUSEUM_of_Igaryu_-_Jun_28,_2014.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Toba_Aquarium_front_view_2019.jpg](https://commons.wikimedia.org/wiki/File:Toba_Aquarium_front_view_2019.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Yokoyama_Viewpoint_001.jpg](https://commons.wikimedia.org/wiki/File:Yokoyama_Viewpoint_001.jpg).
- Source (2026-12-17): [https://en.wikipedia.org/wiki/Kumano,_Mie](https://en.wikipedia.org/wiki/Kumano,_Mie).
- Source (2026-12-17): [https://en.wikipedia.org/wiki/Kumano_Kodō](https://en.wikipedia.org/wiki/Kumano_Kodō).
- Source (2026-12-17): [https://en.wikipedia.org/wiki/Owase,_Mie](https://en.wikipedia.org/wiki/Owase,_Mie).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E3%83%9F%E3%82%AD%E3%83%A2%E3%83%88%E7%9C%9F%E7%8F%A0%E5%B3%B6](https://ja.wikipedia.org/wiki/%E3%83%9F%E3%82%AD%E3%83%A2%E3%83%88%E7%9C%9F%E7%8F%A0%E5%B3%B6).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E8%B3%80%E6%B5%81%E5%BF%8D%E8%80%85%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%BC%8A%E8%B3%80%E6%B5%81%E5%BF%8D%E8%80%85%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E5%BF%97%E6%91%A9%E3%82%B9%E3%83%9A%E3%82%A4%E3%83%B3%E6%9D%91](https://ja.wikipedia.org/wiki/%E5%BF%97%E6%91%A9%E3%82%B9%E3%83%9A%E3%82%A4%E3%83%B3%E6%9D%91).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E5%B1%B1%E5%B1%95%E6%9C%9B%E5%8F%B0](https://ja.wikipedia.org/wiki/%E6%A8%AA%E5%B1%B1%E5%B1%95%E6%9C%9B%E5%8F%B0).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E8%B5%A4%E7%9B%AE%E5%9B%9B%E5%8D%81%E5%85%AB%E6%BB%9D](https://ja.wikipedia.org/wiki/%E8%B5%A4%E7%9B%AE%E5%9B%9B%E5%8D%81%E5%85%AB%E6%BB%9D).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E9%88%B4%E9%B9%BF%E3%82%B5%E3%83%BC%E3%82%AD%E3%83%83%E3%83%88](https://ja.wikipedia.org/wiki/%E9%88%B4%E9%B9%BF%E3%82%B5%E3%83%BC%E3%82%AD%E3%83%83%E3%83%88).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E9%B3%A5%E7%BE%BD%E6%B0%B4%E6%97%8F%E9%A4%A8](https://ja.wikipedia.org/wiki/%E9%B3%A5%E7%BE%BD%E6%B0%B4%E6%97%8F%E9%A4%A8).
- Source (2026-12-17): [https://jokaku.jp/business/great-castles/](https://jokaku.jp/business/great-castles/).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E4%BC%8A%E8%B3%80%E5%B8%82%E4%B8%8A%E9%87%8E%E4%B8%B8%E4%B9%8B%E5%86%85117](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E4%BC%8A%E8%B3%80%E5%B8%82%E4%B8%8A%E9%87%8E%E4%B8%B8%E4%B9%8B%E5%86%85117).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E5%90%8D%E5%BC%B5%E5%B8%82%E8%B5%A4%E7%9B%AE%E7%94%BA%E9%95%B7%E5%9D%82671-1](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E5%90%8D%E5%BC%B5%E5%B8%82%E8%B5%A4%E7%9B%AE%E7%94%BA%E9%95%B7%E5%9D%82671-1).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E5%BF%97%E6%91%A9%E5%B8%82%E7%A3%AF%E9%83%A8%E7%94%BA%E5%9D%82%E5%B4%8E](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E5%BF%97%E6%91%A9%E5%B8%82%E7%A3%AF%E9%83%A8%E7%94%BA%E5%9D%82%E5%B4%8E).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E9%88%B4%E9%B9%BF%E5%B8%82%E7%A8%B2%E7%94%9F%E7%94%BA7992](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E9%88%B4%E9%B9%BF%E5%B8%82%E7%A8%B2%E7%94%9F%E7%94%BA7992).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E9%B3%A5%E7%BE%BD%E5%B8%82%E9%B3%A5%E7%BE%BD1-7-1](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E9%B3%A5%E7%BE%BD%E5%B8%82%E9%B3%A5%E7%BE%BD1-7-1).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E9%B3%A5%E7%BE%BD%E5%B8%82%E9%B3%A5%E7%BE%BD3-3-6](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E4%B8%89%E9%87%8D%E7%9C%8C%E9%B3%A5%E7%BE%BD%E5%B8%82%E9%B3%A5%E7%BE%BD3-3-6).
- Source (2026-12-17): [https://okageyokocho.jp/](https://okageyokocho.jp/).
- Source (2026-12-17): [https://www.akame48taki.com/](https://www.akame48taki.com/).
- Source (2026-12-17): [https://www.akame48taki.com/9883/](https://www.akame48taki.com/9883/).
- Source (2026-12-17): [https://www.akame48taki.com/about/](https://www.akame48taki.com/about/).
- Source (2026-12-17): [https://www.akame48taki.com/about/manner/](https://www.akame48taki.com/about/manner/).
- Source (2026-12-17): [https://www.akame48taki.com/access/](https://www.akame48taki.com/access/).
- Source (2026-12-17): [https://www.akame48taki.com/activity_post/%e8%b5%a4%e7%9b%ae%e5%9b%9b%e5%8d%81%e5%85%ab%e6%bb%9d%e3%81%94%e7%b4%b9%e4%bb%8b/](https://www.akame48taki.com/activity_post/%e8%b5%a4%e7%9b%ae%e5%9b%9b%e5%8d%81%e5%85%ab%e6%bb%9d%e3%81%94%e7%b4%b9%e4%bb%8b/).
- Source (2026-12-17): [https://www.akame48taki.com/faq-contact/](https://www.akame48taki.com/faq-contact/).
- Source (2026-12-17): [https://www.city.ise.mie.jp/](https://www.city.ise.mie.jp/).
- Source (2026-12-17): [https://www.city.matsusaka.mie.jp/](https://www.city.matsusaka.mie.jp/).
- Source (2026-12-17): [https://www.env.go.jp/nature/nationalparks/about/quasi-national-park/](https://www.env.go.jp/nature/nationalparks/about/quasi-national-park/).
- Source (2026-12-17): [https://www.env.go.jp/park/iseshima/index.html](https://www.env.go.jp/park/iseshima/index.html).
- Source (2026-12-17): [https://www.env.go.jp/park/parks/index.html](https://www.env.go.jp/park/parks/index.html).
- Source (2026-12-17): [https://www.iganinja.jp/](https://www.iganinja.jp/).
- Source (2026-12-17): [https://www.iganinja.jp/?p=2501](https://www.iganinja.jp/?p=2501).
- Source (2026-12-17): [https://www.iganinja.jp/about/experience/index.html](https://www.iganinja.jp/about/experience/index.html).
- Source (2026-12-17): [https://www.iganinja.jp/about/index.html](https://www.iganinja.jp/about/index.html).
- Source (2026-12-17): [https://www.iganinja.jp/about/museum/index.html](https://www.iganinja.jp/about/museum/index.html).
- Source (2026-12-17): [https://www.iganinja.jp/access/index.html](https://www.iganinja.jp/access/index.html).
- Source (2026-12-17): [https://www.iganinja.jp/faq/index.html](https://www.iganinja.jp/faq/index.html).
- Source (2026-12-17): [https://www.igaueno-castle.jp/](https://www.igaueno-castle.jp/).
- Source (2026-12-17): [https://www.isejingu.or.jp/](https://www.isejingu.or.jp/).
- Source (2026-12-17): [https://www.isekanko.jp/spot/1283/](https://www.isekanko.jp/spot/1283/).
- Source (2026-12-17): [https://www.iseshima-kanko.jp/spot/1249](https://www.iseshima-kanko.jp/spot/1249).
- Source (2026-12-17): [https://www.kanko-shima.com/20018/](https://www.kanko-shima.com/20018/).
- Source (2026-12-17): [https://www.kanko-shima.com/purpose/965/](https://www.kanko-shima.com/purpose/965/).
- Source (2026-12-17): [https://www.kankomie.or.jp/special/nationalpark/index.html](https://www.kankomie.or.jp/special/nationalpark/index.html).
- Source (2026-12-17): [https://www.kankomie.or.jp/spot/21774](https://www.kankomie.or.jp/spot/21774).
- Source (2026-12-17): [https://www.mikimoto-pearl-island.jp/](https://www.mikimoto-pearl-island.jp/).
- Source (2026-12-17): [https://www.mikimoto-pearl-island.jp/%E3%82%88%E3%81%8F%E3%81%82%E3%82%8B%E8%B3%AA%E5%95%8F](https://www.mikimoto-pearl-island.jp/%E3%82%88%E3%81%8F%E3%81%82%E3%82%8B%E8%B3%AA%E5%95%8F).
- Source (2026-12-17): [https://www.mikimoto-pearl-island.jp/%E3%82%A2%E3%82%AF%E3%82%BB%E3%82%B9](https://www.mikimoto-pearl-island.jp/%E3%82%A2%E3%82%AF%E3%82%BB%E3%82%B9).
- Source (2026-12-17): [https://www.mikimoto-pearl-island.jp/%E5%8D%9A%E7%89%A9%E9%A4%A8](https://www.mikimoto-pearl-island.jp/%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-17): [https://www.mikimoto-pearl-island.jp/%E5%96%B6%E6%A5%AD%E6%A1%88%E5%86%85](https://www.mikimoto-pearl-island.jp/%E5%96%B6%E6%A5%AD%E6%A1%88%E5%86%85).
- Source (2026-12-17): [https://www.mikimoto-pearl-island.jp/%E6%B5%B7%E5%A5%B3%E6%99%82%E9%96%93](https://www.mikimoto-pearl-island.jp/%E6%B5%B7%E5%A5%B3%E6%99%82%E9%96%93).
- Source (2026-12-17): [https://www.mikimoto-pearl-island.jp/%E8%A8%98%E5%BF%B5%E9%A4%A8](https://www.mikimoto-pearl-island.jp/%E8%A8%98%E5%BF%B5%E9%A4%A8).
- Source (2026-12-17): [https://www.nagashima-onsen.co.jp/nabana/](https://www.nagashima-onsen.co.jp/nabana/).
- Source (2026-12-17): [https://www.nagashima-onsen.co.jp/nabana/info/fee.html](https://www.nagashima-onsen.co.jp/nabana/info/fee.html).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.3321095&mlon=136.7989806#map=17/34.3321095/136.7989806](https://www.openstreetmap.org/?mlat=34.3321095&mlon=136.7989806#map=17/34.3321095/136.7989806).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.361806&mlon=136.844278#map=17/34.361806/136.844278](https://www.openstreetmap.org/?mlat=34.361806&mlon=136.844278#map=17/34.361806/136.844278).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.483376&mlon=136.846786#map=17/34.483376/136.846786](https://www.openstreetmap.org/?mlat=34.483376&mlon=136.846786#map=17/34.483376/136.846786).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.483772&mlon=136.843826#map=17/34.483772/136.843826](https://www.openstreetmap.org/?mlat=34.483772&mlon=136.843826#map=17/34.483772/136.843826).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.56583&mlon=136.078857#map=17/34.56583/136.078857](https://www.openstreetmap.org/?mlat=34.56583&mlon=136.078857#map=17/34.56583/136.078857).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.771477&mlon=136.127136#map=17/34.771477/136.127136](https://www.openstreetmap.org/?mlat=34.771477&mlon=136.127136#map=17/34.771477/136.127136).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.842457&mlon=136.539703#map=17/34.842457/136.539703](https://www.openstreetmap.org/?mlat=34.842457&mlon=136.539703#map=17/34.842457/136.539703).
- Source (2026-12-17): [https://www.parque-net.com/](https://www.parque-net.com/).
- Source (2026-12-17): [https://www.parque-net.com/access/access_train.html](https://www.parque-net.com/access/access_train.html).
- Source (2026-12-17): [https://www.parque-net.com/calendar/index.html](https://www.parque-net.com/calendar/index.html).
- Source (2026-12-17): [https://www.parque-net.com/information/about.html](https://www.parque-net.com/information/about.html).
- Source (2026-12-17): [https://www.parque-net.com/ticket/index.html](https://www.parque-net.com/ticket/index.html).
- Source (2026-12-17): [https://www.parque-net.com/topics/detail.html?id=119](https://www.parque-net.com/topics/detail.html?id=119).
- Source (2026-12-17): [https://www.parque-net.com/topics/detail.html?id=133](https://www.parque-net.com/topics/detail.html?id=133).
- Source (2026-12-17): [https://www.suzukacircuit.jp/access_s/car/](https://www.suzukacircuit.jp/access_s/car/).
- Source (2026-12-17): [https://www.suzukacircuit.jp/access_s/train_bus/](https://www.suzukacircuit.jp/access_s/train_bus/).
- Source (2026-12-17): [https://www.suzukacircuit.jp/park/](https://www.suzukacircuit.jp/park/).
- Source (2026-12-17): [https://www.suzukacircuit.jp/park/fee/](https://www.suzukacircuit.jp/park/fee/).
- Source (2026-12-17): [https://www.suzukacircuit.jp/today/](https://www.suzukacircuit.jp/today/).

### ise-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`.

### ise-grand-shrine

- Changed paths: `relationships.nearbyDestinationIds`.

### okage-yokocho-oharai-machi

- Changed paths: `relationships.nearbyDestinationIds`.

### meoto-iwa-wedded-rocks

- Changed paths: `relationships.nearbyDestinationIds`.

### iga-ueno-castle

- Changed paths: `relationships.nearbyDestinationIds`.

### matsusaka-castle

- Changed paths: `relationships.nearbyDestinationIds`.

### ise-shima

- Changed paths: `relationships.nearbyDestinationIds`.

### suzuka

- Changed paths: `relationships.nearbyDestinationIds`.

### muro-akame-aoyama

- Changed paths: `relationships.nearbyDestinationIds`.

### nabana-no-sato

- Changed paths: `relationships.nearbyDestinationIds`.

### kumano-kodo

- Changed paths: `relationships.nearbyDestinationIds`.

### owase

- Changed paths: `relationships.nearbyDestinationIds`.

### kumano-city

- Changed paths: `relationships.nearbyDestinationIds`.

### toba-aquarium

- Changed paths: `(whole destination record)`.

### mikimoto-pearl-island

- Changed paths: `(whole destination record)`.

### yokoyama-observatory-ago-bay

- Changed paths: `(whole destination record)`.

### shima-spain-village

- Changed paths: `(whole destination record)`.

### iga-ryu-ninja-museum

- Changed paths: `(whole destination record)`.

### suzuka-circuit-park

- Changed paths: `(whole destination record)`.

### akame-48-waterfalls-walking-route

- Changed paths: `(whole destination record)`.

## 32. KAI-529 add Gifu places and repair hubs

- Date: 2026-12-17.
- Reason: Add the seven Gifu candidates (Hida no Sato, Miyagawa Morning Market and Takayama Jinya in Takayama City; Shinhotaka Ropeway in the remote Okuhida area of Takayama City; Sekigahara Battlefield Memorial Museum in Sekigahara Town; Gero Onsen Gassho Village in Gero City; and Gujo Food Sample Workshop Sample Kobo in Gujo City), repair and feature valid same-municipality sights under the existing Takayama City, Gero City and Gifu City hubs, keep remote Okuhida/Shinhotaka and Shirakawa-go region-scoped without false old-town parentage, preserve existing IDs/URLs/content and broad park records, and remove stale cross-prefecture template nearby links across the Gifu cluster while repairing same-prefecture nearby links.
- Related PR: KAI-529 (Local work).
- Canonical SHA-256: `71217b43ef80` → `afdc1025fc83`.
- Revert: no.

- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:2002-10-13_Hida_Folk_Village_House1.jpg](https://commons.wikimedia.org/wiki/File:2002-10-13_Hida_Folk_Village_House1.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:2016-06-29_Gujo-Hachiman_Old_Street%EF%BC%88%E9%83%A1%E4%B8%8A%E5%85%AB%E5%B9%A1%E3%81%AE%E4%BC%9D%E7%B5%B1%E7%9A%84%E7%94%BA%E4%B8%A6%E3%81%BF%EF%BC%89DSCF7822.jpg](https://commons.wikimedia.org/wiki/File:2016-06-29_Gujo-Hachiman_Old_Street%EF%BC%88%E9%83%A1%E4%B8%8A%E5%85%AB%E5%B9%A1%E3%81%AE%E4%BC%9D%E7%B5%B1%E7%9A%84%E7%94%BA%E4%B8%A6%E3%81%BF%EF%BC%89DSCF7822.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:2024-10-27_Takayama_Jinya.jpg](https://commons.wikimedia.org/wiki/File:2024-10-27_Takayama_Jinya.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Gero_Onsen_Gassho-mura_1.jpg](https://commons.wikimedia.org/wiki/File:Gero_Onsen_Gassho-mura_1.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Gifu_Sekigahara_Battlefield_Memorial_Museum.jpg](https://commons.wikimedia.org/wiki/File:Gifu_Sekigahara_Battlefield_Memorial_Museum.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Hida-Takayama_Miyagawa_Morning_Market_(15668520238).jpg](<https://commons.wikimedia.org/wiki/File:Hida-Takayama_Miyagawa_Morning_Market_(15668520238).jpg>).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Shinhotaka_Ropeway_002.jpg](https://commons.wikimedia.org/wiki/File:Shinhotaka_Ropeway_002.jpg).
- Source (2026-12-17): [https://hidanosato.com/](https://hidanosato.com/).
- Source (2026-12-17): [https://hidanosato.com/access/](https://hidanosato.com/access/).
- Source (2026-12-17): [https://hidanosato.com/english12.htm](https://hidanosato.com/english12.htm).
- Source (2026-12-17): [https://hidanosato.com/facility-introduction/](https://hidanosato.com/facility-introduction/).
- Source (2026-12-17): [https://hidanosato.com/faq/](https://hidanosato.com/faq/).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E4%B8%8B%E5%91%82%E6%B8%A9%E6%B3%89%E5%90%88%E6%8E%8C%E6%9D%91](https://ja.wikipedia.org/wiki/%E4%B8%8B%E5%91%82%E6%B8%A9%E6%B3%89%E5%90%88%E6%8E%8C%E6%9D%91).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E5%AE%AE%E5%B7%9D%E6%9C%9D%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%AE%AE%E5%B7%9D%E6%9C%9D%E5%B8%82).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E5%B2%90%E9%98%9C%E9%96%A2%E3%82%B1%E5%8E%9F%E5%8F%A4%E6%88%A6%E5%A0%B4%E8%A8%98%E5%BF%B5%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B2%90%E9%98%9C%E9%96%A2%E3%82%B1%E5%8E%9F%E5%8F%A4%E6%88%A6%E5%A0%B4%E8%A8%98%E5%BF%B5%E9%A4%A8).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E6%96%B0%E7%A9%82%E9%AB%98%E3%83%AD%E3%83%BC%E3%83%97%E3%82%A6%E3%82%A7%E3%82%A4](https://ja.wikipedia.org/wiki/%E6%96%B0%E7%A9%82%E9%AB%98%E3%83%AD%E3%83%BC%E3%83%97%E3%82%A6%E3%82%A7%E3%82%A4).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E9%A3%9B%E9%A8%A8%E6%B0%91%E4%BF%97%E6%9D%91](https://ja.wikipedia.org/wiki/%E9%A3%9B%E9%A8%A8%E6%B0%91%E4%BF%97%E6%9D%91).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E9%AB%98%E5%B1%B1%E9%99%A3%E5%B1%8B](https://ja.wikipedia.org/wiki/%E9%AB%98%E5%B1%B1%E9%99%A3%E5%B1%8B).
- Source (2026-12-17): [https://jinya.gifu.jp/](https://jinya.gifu.jp/).
- Source (2026-12-17): [https://jinya.gifu.jp/about/](https://jinya.gifu.jp/about/).
- Source (2026-12-17): [https://jinya.gifu.jp/guide/access/](https://jinya.gifu.jp/guide/access/).
- Source (2026-12-17): [https://jinya.gifu.jp/guide/info/](https://jinya.gifu.jp/guide/info/).
- Source (2026-12-17): [https://jinya.gifu.jp/highlight/](https://jinya.gifu.jp/highlight/).
- Source (2026-12-17): [https://jinya.gifu.jp/news/%e3%81%9d%e3%81%ae%e4%bb%96/p713/](https://jinya.gifu.jp/news/%e3%81%9d%e3%81%ae%e4%bb%96/p713/).
- Source (2026-12-17): [https://jinya.gifu.jp/news/information/p642/](https://jinya.gifu.jp/news/information/p642/).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E4%B8%8B%E5%91%82%E5%B8%82%E6%A3%AE2369](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E4%B8%8B%E5%91%82%E5%B8%82%E6%A3%AE2369).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E4%B8%8D%E7%A0%B4%E9%83%A1%E9%96%A2%E3%82%B1%E5%8E%9F%E7%94%BA%E9%96%A2%E3%82%B1%E5%8E%9F894-55](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E4%B8%8D%E7%A0%B4%E9%83%A1%E9%96%A2%E3%82%B1%E5%8E%9F%E7%94%BA%E9%96%A2%E3%82%B1%E5%8E%9F894-55).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E9%83%A1%E4%B8%8A%E5%B8%82%E5%85%AB%E5%B9%A1%E7%94%BA%E6%A9%8B%E6%9C%AC%E7%94%BA956](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E9%83%A1%E4%B8%8A%E5%B8%82%E5%85%AB%E5%B9%A1%E7%94%BA%E6%A9%8B%E6%9C%AC%E7%94%BA956).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E9%AB%98%E5%B1%B1%E5%B8%82%E4%B8%8A%E5%B2%A1%E6%9C%AC%E7%94%BA1-590](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E9%AB%98%E5%B1%B1%E5%B8%82%E4%B8%8A%E5%B2%A1%E6%9C%AC%E7%94%BA1-590).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E9%AB%98%E5%B1%B1%E5%B8%82%E4%B8%8B%E4%B8%89%E4%B9%8B%E7%94%BA](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E9%AB%98%E5%B1%B1%E5%B8%82%E4%B8%8B%E4%B8%89%E4%B9%8B%E7%94%BA).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E9%AB%98%E5%B1%B1%E5%B8%82%E5%85%AB%E8%BB%92%E7%94%BA1-5](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%B2%90%E9%98%9C%E7%9C%8C%E9%AB%98%E5%B1%B1%E5%B8%82%E5%85%AB%E8%BB%92%E7%94%BA1-5).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E6%96%B0%E7%A9%82%E9%AB%98%E6%B8%A9%E6%B3%89%E9%A7%85](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E6%96%B0%E7%A9%82%E9%AB%98%E6%B8%A9%E6%B3%89%E9%A7%85).
- Source (2026-12-17): [https://samplekobo.com/](https://samplekobo.com/).
- Source (2026-12-17): [https://samplekobo.com/about/](https://samplekobo.com/about/).
- Source (2026-12-17): [https://samplekobo.com/access/](https://samplekobo.com/access/).
- Source (2026-12-17): [https://samplekobo.com/experience/](https://samplekobo.com/experience/).
- Source (2026-12-17): [https://samplekobo.com/experience/kojin/](https://samplekobo.com/experience/kojin/).
- Source (2026-12-17): [https://samplekobo.com/information/1697.html](https://samplekobo.com/information/1697.html).
- Source (2026-12-17): [https://samplekobo.com/information/1708.html](https://samplekobo.com/information/1708.html).
- Source (2026-12-17): [https://samplekobo.com/shop/](https://samplekobo.com/shop/).
- Source (2026-12-17): [https://samplekobo.com/shop/museum/](https://samplekobo.com/shop/museum/).
- Source (2026-12-17): [https://sekigahara.pref.gifu.lg.jp/](https://sekigahara.pref.gifu.lg.jp/).
- Source (2026-12-17): [https://sekigahara.pref.gifu.lg.jp/guide/](https://sekigahara.pref.gifu.lg.jp/guide/).
- Source (2026-12-17): [https://sekigahara.pref.gifu.lg.jp/reservation/](https://sekigahara.pref.gifu.lg.jp/reservation/).
- Source (2026-12-17): [https://shinhotaka-ropeway.jp/](https://shinhotaka-ropeway.jp/).
- Source (2026-12-17): [https://shinhotaka-ropeway.jp/about/](https://shinhotaka-ropeway.jp/about/).
- Source (2026-12-17): [https://shinhotaka-ropeway.jp/access/](https://shinhotaka-ropeway.jp/access/).
- Source (2026-12-17): [https://shinhotaka-ropeway.jp/en/access/](https://shinhotaka-ropeway.jp/en/access/).
- Source (2026-12-17): [https://shinhotaka-ropeway.jp/en/price/](https://shinhotaka-ropeway.jp/en/price/).
- Source (2026-12-17): [https://shinhotaka-ropeway.jp/info01/](https://shinhotaka-ropeway.jp/info01/).
- Source (2026-12-17): [https://shinhotaka-ropeway.jp/price/](https://shinhotaka-ropeway.jp/price/).
- Source (2026-12-17): [https://shinhotaka-ropeway.jp/season/](https://shinhotaka-ropeway.jp/season/).
- Source (2026-12-17): [https://www.asaichi.net/](https://www.asaichi.net/).
- Source (2026-12-17): [https://www.asaichi.net/access/index.html](https://www.asaichi.net/access/index.html).
- Source (2026-12-17): [https://www.asaichi.net/information/index.html](https://www.asaichi.net/information/index.html).
- Source (2026-12-17): [https://www.asaichi.net/language/english.html](https://www.asaichi.net/language/english.html).
- Source (2026-12-17): [https://www.gero-gassho.jp/](https://www.gero-gassho.jp/).
- Source (2026-12-17): [https://www.gero-gassho.jp/access/](https://www.gero-gassho.jp/access/).
- Source (2026-12-17): [https://www.gero-gassho.jp/gassho/](https://www.gero-gassho.jp/gassho/).
- Source (2026-12-17): [https://www.gero-gassho.jp/info/](https://www.gero-gassho.jp/info/).
- Source (2026-12-17): [https://www.gero-spa.com/spot/detail_12.html](https://www.gero-spa.com/spot/detail_12.html).
- Source (2026-12-17): [https://www.hidatakayama.or.jp/spot/detail_1104.html](https://www.hidatakayama.or.jp/spot/detail_1104.html).
- Source (2026-12-17): [https://www.hidatakayama.or.jp/spot/detail_1127.html](https://www.hidatakayama.or.jp/spot/detail_1127.html).
- Source (2026-12-17): [https://www.kankou-gifu.jp/spot/detail_1136.html](https://www.kankou-gifu.jp/spot/detail_1136.html).
- Source (2026-12-17): [https://www.kankou-gifu.jp/spot/detail_1200.html](https://www.kankou-gifu.jp/spot/detail_1200.html).
- Source (2026-12-17): [https://www.kankou-gifu.jp/spot/detail_7168.html](https://www.kankou-gifu.jp/spot/detail_7168.html).
- Source (2026-12-17): [https://www.nouhibus.co.jp/route_bus/shinhotaka-line-en/](https://www.nouhibus.co.jp/route_bus/shinhotaka-line-en/).
- Source (2026-12-17): [https://www.nouhibus.co.jp/route_bus/shinhotaka-line/](https://www.nouhibus.co.jp/route_bus/shinhotaka-line/).
- Source (2026-12-17): [https://www.nouhibus.co.jp/route_bus/takayama_city_line/](https://www.nouhibus.co.jp/route_bus/takayama_city_line/).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=35.367092&mlon=136.465561#map=17/35.367092/136.465561](https://www.openstreetmap.org/?mlat=35.367092&mlon=136.465561#map=17/35.367092/136.465561).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=35.749203&mlon=136.955249#map=17/35.749203/136.955249](https://www.openstreetmap.org/?mlat=35.749203&mlon=136.955249#map=17/35.749203/136.955249).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=35.808399&mlon=137.250092#map=17/35.808399/137.250092](https://www.openstreetmap.org/?mlat=35.808399&mlon=137.250092#map=17/35.808399/137.250092).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=36.131779&mlon=137.235794#map=17/36.131779/137.235794](https://www.openstreetmap.org/?mlat=36.131779&mlon=137.235794#map=17/36.131779/137.235794).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=36.139629&mlon=137.25769#map=17/36.139629/137.25769](https://www.openstreetmap.org/?mlat=36.139629&mlon=137.25769#map=17/36.139629/137.25769).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=36.144694&mlon=137.257852#map=17/36.144694/137.257852](https://www.openstreetmap.org/?mlat=36.144694&mlon=137.257852#map=17/36.144694/137.257852).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=36.285882&mlon=137.575698#map=17/36.285882/137.575698](https://www.openstreetmap.org/?mlat=36.285882&mlon=137.575698#map=17/36.285882/137.575698).
- Source (2026-12-17): [https://www.sekigahara1600.com/spot/kinenkan.html](https://www.sekigahara1600.com/spot/kinenkan.html).

### gero-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.

### gero-onsen

- Changed paths: `relationships.nearbyDestinationIds`.

### gifu-castle-gifu

- Changed paths: `relationships.nearbyDestinationIds`.

### gifu-city

- Changed paths: `relationships.nearbyDestinationIds`.

### gifu-gujo-hachiman

- Changed paths: `relationships.nearbyDestinationIds`.

### gifu-magome-juku

- Changed paths: `relationships.nearbyDestinationIds`.

### okuhida

- Changed paths: `relationships.parentDestinationId`, `relationships.nearbyDestinationIds`.

### shirakawa-village

- Changed paths: `relationships.nearbyDestinationIds`.

### takayama-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `recommendedVisitHours.min`, `durationMetadata.basis`.

### iwamura-castle

- Changed paths: `relationships.nearbyDestinationIds`.

### ibi-sekigahara-yoro

- Changed paths: `relationships.nearbyDestinationIds`.

### hida-kisogawa

- Changed paths: `relationships.nearbyDestinationIds`.

### takayama-sanmachi

- Changed paths: `relationships.nearbyDestinationIds`.

### hida-cave

- Changed paths: `relationships.nearbyDestinationIds`.

### hida-no-sato

- Changed paths: `(whole destination record)`.

### miyagawa-morning-market

- Changed paths: `(whole destination record)`.

### takayama-jinya

- Changed paths: `(whole destination record)`.

### shinhotaka-ropeway

- Changed paths: `(whole destination record)`.

### sekigahara-battlefield-memorial-museum

- Changed paths: `(whole destination record)`.

### gero-onsen-gassho-village

- Changed paths: `(whole destination record)`.

### gujo-sample-kobo

- Changed paths: `(whole destination record)`.

## 33. Add a dated Suzuka Circuit Park closure notice

- Date: 2026-12-17.
- Reason: Keep the bilingual closure summary with the reviewed hours and expire it after the final inspection date in Japan.
- Related PR: [PR #769](https://github.com/anee5h/trip-planner/pull/769) (Open).
- Canonical SHA-256: `afdc1025fc83` → `64cc80ef1965`.
- Revert: no.

- Source (2026-12-17): [https://www.suzukacircuit.jp/park/fee/](https://www.suzukacircuit.jp/park/fee/).

### suzuka-circuit-park

- Changed paths: `openingHoursMetadata.closureNotice`, `editorial.changeSummary`.

## 34. KAI-530 add Onomichi, Kure and Takehara places

- Date: 2026-12-17.
- Reason: Add the six Hiroshima candidates (Senkoji Temple Onomichi and Onomichi City Museum of Art in Onomichi City; a named Onomichi Port/Onomichi Station Front Shimanami cycling segment using the rental terminal; Yamato Museum and JMSDF Kure Museum in Kure City; and Takehara Townscape Preservation District in Takehara City), repair and feature valid same-municipality sights under the existing Onomichi City hub, keep Kure/Takehara/cycling segment records scoped without fabricating new city hubs or duplicate Shimanami routes, preserve existing IDs/URLs/content and broad park records, and repair same-prefecture nearby links in the Hiroshima cluster while removing stale cross-prefecture template nearby links.
- Related PR: KAI-530 (Local work).
- Canonical SHA-256: `64cc80ef1965` → `9dd98aab979d`.
- Revert: no.

- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Innoshima_Bridge_from_Innoshima_Bridge_Memorial_Park.jpg](https://commons.wikimedia.org/wiki/File:Innoshima_Bridge_from_Innoshima_Bridge_Memorial_Park.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:JMSDF-KureMuseum.jpg](https://commons.wikimedia.org/wiki/File:JMSDF-KureMuseum.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Kure_Yamato_Museum_2013-08F.JPG](https://commons.wikimedia.org/wiki/File:Kure_Yamato_Museum_2013-08F.JPG).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Onomichi_City_Museum_of_Art01s3200.jpg](https://commons.wikimedia.org/wiki/File:Onomichi_City_Museum_of_Art01s3200.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Senkoji_Onomichi16s3872.jpg](https://commons.wikimedia.org/wiki/File:Senkoji_Onomichi16s3872.jpg).
- Source (2026-12-17): [https://commons.wikimedia.org/wiki/File:Taketsuru_house_Takehara.jpg](https://commons.wikimedia.org/wiki/File:Taketsuru_house_Takehara.jpg).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E5%8D%83%E5%85%89%E5%AF%BA_(%E5%B0%BE%E9%81%93%E5%B8%82)](<https://ja.wikipedia.org/wiki/%E5%8D%83%E5%85%89%E5%AF%BA_(%E5%B0%BE%E9%81%93%E5%B8%82)>).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E5%91%89%E5%B8%82%E6%B5%B7%E4%BA%8B%E6%AD%B4%E5%8F%B2%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%91%89%E5%B8%82%E6%B5%B7%E4%BA%8B%E6%AD%B4%E5%8F%B2%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E5%B0%BE%E9%81%93%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B0%BE%E9%81%93%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E6%B5%B7%E4%B8%8A%E8%87%AA%E8%A1%9B%E9%9A%8A%E5%91%89%E5%8F%B2%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%B5%B7%E4%B8%8A%E8%87%AA%E8%A1%9B%E9%9A%8A%E5%91%89%E5%8F%B2%E6%96%99%E9%A4%A8).
- Source (2026-12-17): [https://ja.wikipedia.org/wiki/%E7%AB%B9%E5%8E%9F%E5%B8%82](https://ja.wikipedia.org/wiki/%E7%AB%B9%E5%8E%9F%E5%B8%82).
- Source (2026-12-17): [https://kure-trip.jp/spots/15](https://kure-trip.jp/spots/15).
- Source (2026-12-17): [https://kure-trip.jp/spots/16](https://kure-trip.jp/spots/16).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%91%89%E5%B8%82%E5%AE%9D%E7%94%BA5-20](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%91%89%E5%B8%82%E5%AE%9D%E7%94%BA5-20).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%91%89%E5%B8%82%E5%AE%9D%E7%94%BA5-32](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%91%89%E5%B8%82%E5%AE%9D%E7%94%BA5-32).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%B0%BE%E9%81%93%E5%B8%82%E6%9D%B1%E5%9C%9F%E5%A0%82%E7%94%BA15-1](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%B0%BE%E9%81%93%E5%B8%82%E6%9D%B1%E5%9C%9F%E5%A0%82%E7%94%BA15-1).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%B0%BE%E9%81%93%E5%B8%82%E6%9D%B1%E5%BE%A1%E6%89%80%E7%94%BA1-10](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%B0%BE%E9%81%93%E5%B8%82%E6%9D%B1%E5%BE%A1%E6%89%80%E7%94%BA1-10).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%B0%BE%E9%81%93%E5%B8%82%E8%A5%BF%E5%9C%9F%E5%A0%82%E7%94%BA17-19](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%B0%BE%E9%81%93%E5%B8%82%E8%A5%BF%E5%9C%9F%E5%A0%82%E7%94%BA17-19).
- Source (2026-12-17): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E7%AB%B9%E5%8E%9F%E5%B8%82%E6%9C%AC%E7%94%BA3%E4%B8%81%E7%9B%AE](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E7%AB%B9%E5%8E%9F%E5%B8%82%E6%9C%AC%E7%94%BA3%E4%B8%81%E7%9B%AE).
- Source (2026-12-17): [https://mt-senkoji-rw.jp/](https://mt-senkoji-rw.jp/).
- Source (2026-12-17): [https://mt-senkoji-rw.jp/access/](https://mt-senkoji-rw.jp/access/).
- Source (2026-12-17): [https://mt-senkoji-rw.jp/fare/](https://mt-senkoji-rw.jp/fare/).
- Source (2026-12-17): [https://mt-senkoji-rw.jp/fare/service/](https://mt-senkoji-rw.jp/fare/service/).
- Source (2026-12-17): [https://mt-senkoji-rw.jp/news/mente-info12/](https://mt-senkoji-rw.jp/news/mente-info12/).
- Source (2026-12-17): [https://mt-senkoji-rw.jp/schedule/](https://mt-senkoji-rw.jp/schedule/).
- Source (2026-12-17): [https://shimanami-cycle.or.jp/rental/](https://shimanami-cycle.or.jp/rental/).
- Source (2026-12-17): [https://shimanami-cycle.or.jp/rental/202611/9874](https://shimanami-cycle.or.jp/rental/202611/9874).
- Source (2026-12-17): [https://shimanami-cycle.or.jp/rental/course/](https://shimanami-cycle.or.jp/rental/course/).
- Source (2026-12-17): [https://shimanami-cycle.or.jp/rental/question/](https://shimanami-cycle.or.jp/rental/question/).
- Source (2026-12-17): [https://shimanami-cycle.or.jp/rental/rental/](https://shimanami-cycle.or.jp/rental/rental/).
- Source (2026-12-17): [https://shimanami-cycle.or.jp/rental/terminal/](https://shimanami-cycle.or.jp/rental/terminal/).
- Source (2026-12-17): [https://www.city.onomichi.hiroshima.jp/site/onomichikanko/1267.html](https://www.city.onomichi.hiroshima.jp/site/onomichikanko/1267.html).
- Source (2026-12-17): [https://www.city.onomichi.hiroshima.jp/site/onomichikanko/1296.html](https://www.city.onomichi.hiroshima.jp/site/onomichikanko/1296.html).
- Source (2026-12-17): [https://www.city.onomichi.hiroshima.jp/site/onomichikanko/1316.html](https://www.city.onomichi.hiroshima.jp/site/onomichikanko/1316.html).
- Source (2026-12-17): [https://www.city.onomichi.hiroshima.jp/site/onomichikanko/59215.html](https://www.city.onomichi.hiroshima.jp/site/onomichikanko/59215.html).
- Source (2026-12-17): [https://www.city.onomichi.hiroshima.jp/soshiki/32/65681.html](https://www.city.onomichi.hiroshima.jp/soshiki/32/65681.html).
- Source (2026-12-17): [https://www.city.onomichi.hiroshima.jp/uploaded/attachment/54618.pdf](https://www.city.onomichi.hiroshima.jp/uploaded/attachment/54618.pdf).
- Source (2026-12-17): [https://www.jb-honshi.co.jp/shimanamicycling/bridge/](https://www.jb-honshi.co.jp/shimanamicycling/bridge/).
- Source (2026-12-17): [https://www.jb-honshi.co.jp/shimanamicycling/howto/index02.html](https://www.jb-honshi.co.jp/shimanamicycling/howto/index02.html).
- Source (2026-12-17): [https://www.jmsdf-kure-museum.go.jp/](https://www.jmsdf-kure-museum.go.jp/).
- Source (2026-12-17): [https://www.jmsdf-kure-museum.go.jp/en](https://www.jmsdf-kure-museum.go.jp/en).
- Source (2026-12-17): [https://www.jmsdf-kure-museum.go.jp/exhibition/](https://www.jmsdf-kure-museum.go.jp/exhibition/).
- Source (2026-12-17): [https://www.jmsdf-kure-museum.go.jp/guide](https://www.jmsdf-kure-museum.go.jp/guide).
- Source (2026-12-17): [https://www.jmsdf-kure-museum.go.jp/whatsnew/12%e6%9c%88%e4%bc%91%e9%a4%a8%e6%97%a5%e3%81%ae%e3%81%8a%e7%9f%a5%e3%82%89%e3%81%9b-7/](https://www.jmsdf-kure-museum.go.jp/whatsnew/12%e6%9c%88%e4%bc%91%e9%a4%a8%e6%97%a5%e3%81%ae%e3%81%8a%e7%9f%a5%e3%82%89%e3%81%9b-7/).
- Source (2026-12-17): [https://www.onomichi-museum.jp/](https://www.onomichi-museum.jp/).
- Source (2026-12-17): [https://www.onomichi-museum.jp/exhibition/now.html](https://www.onomichi-museum.jp/exhibition/now.html).
- Source (2026-12-17): [https://www.onomichi-museum.jp/guide/](https://www.onomichi-museum.jp/guide/).
- Source (2026-12-17): [https://www.onomichi-museum.jp/guide/info.html](https://www.onomichi-museum.jp/guide/info.html).
- Source (2026-12-17): [https://www.onomichi-museum.jp/guide/ticket.html](https://www.onomichi-museum.jp/guide/ticket.html).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.241136&mlon=132.555806#map=17/34.241136/132.555806](https://www.openstreetmap.org/?mlat=34.241136&mlon=132.555806#map=17/34.241136/132.555806).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.242222&mlon=132.555389#map=17/34.242222/132.555389](https://www.openstreetmap.org/?mlat=34.242222&mlon=132.555389#map=17/34.242222/132.555389).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.346983&mlon=132.910302#map=17/34.346983/132.910302](https://www.openstreetmap.org/?mlat=34.346983&mlon=132.910302#map=17/34.346983/132.910302).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.404297&mlon=133.192886#map=17/34.404297/133.192886](https://www.openstreetmap.org/?mlat=34.404297&mlon=133.192886#map=17/34.404297/133.192886).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.409912&mlon=133.19577#map=17/34.409912/133.19577](https://www.openstreetmap.org/?mlat=34.409912&mlon=133.19577#map=17/34.409912/133.19577).
- Source (2026-12-17): [https://www.openstreetmap.org/?mlat=34.410305&mlon=133.1987#map=17/34.410305/133.1987](https://www.openstreetmap.org/?mlat=34.410305&mlon=133.1987#map=17/34.410305/133.1987).
- Source (2026-12-17): [https://www.senkouji.jp/](https://www.senkouji.jp/).
- Source (2026-12-17): [https://www.senkouji.jp/access/](https://www.senkouji.jp/access/).
- Source (2026-12-17): [https://www.senkouji.jp/faq/](https://www.senkouji.jp/faq/).
- Source (2026-12-17): [https://www.senkouji.jp/history/](https://www.senkouji.jp/history/).
- Source (2026-12-17): [https://www.takeharakankou.jp/access/parking/](https://www.takeharakankou.jp/access/parking/).
- Source (2026-12-17): [https://www.takeharakankou.jp/access/shinai/](https://www.takeharakankou.jp/access/shinai/).
- Source (2026-12-17): [https://www.takeharakankou.jp/beginner/historic-district/](https://www.takeharakankou.jp/beginner/historic-district/).
- Source (2026-12-17): [https://www.takeharakankou.jp/en/spot/14635/](https://www.takeharakankou.jp/en/spot/14635/).
- Source (2026-12-17): [https://www.takeharakankou.jp/spot/7471/](https://www.takeharakankou.jp/spot/7471/).
- Source (2026-12-17): [https://www.takeharakankou.jp/spot/7514/](https://www.takeharakankou.jp/spot/7514/).
- Source (2026-12-17): [https://www.takeharakankou.jp/spot/7545/](https://www.takeharakankou.jp/spot/7545/).
- Source (2026-12-17): [https://www.takeharakankou.jp/spot/7554/](https://www.takeharakankou.jp/spot/7554/).
- Source (2026-12-17): [https://www.takeharakankou.jp/spot/7559/](https://www.takeharakankou.jp/spot/7559/).
- Source (2026-12-17): [https://www.takeharakankou.jp/spot/7675/](https://www.takeharakankou.jp/spot/7675/).
- Source (2026-12-17): [https://yamato-museum.com/](https://yamato-museum.com/).
- Source (2026-12-17): [https://yamato-museum.com/%e6%9d%a5%e9%a4%a8%e6%a1%88%e5%86%85/](https://yamato-museum.com/%e6%9d%a5%e9%a4%a8%e6%a1%88%e5%86%85/).
- Source (2026-12-17): [https://yamato-museum.com/%e6%9d%a5%e9%a4%a8%e6%a1%88%e5%86%85/%e3%81%94%e5%88%a9%e7%94%a8%e3%81%ab%e3%81%a4%e3%81%84%e3%81%a6/](https://yamato-museum.com/%e6%9d%a5%e9%a4%a8%e6%a1%88%e5%86%85/%e3%81%94%e5%88%a9%e7%94%a8%e3%81%ab%e3%81%a4%e3%81%84%e3%81%a6/).
- Source (2026-12-17): [https://yamato-museum.com/%e6%9d%a5%e9%a4%a8%e6%a1%88%e5%86%85/%e4%ba%a4%e9%80%9a%e6%a1%88%e5%86%85%ef%bc%88%e3%82%a2%e3%82%af%e3%82%bb%e3%82%b9%ef%bc%89/](https://yamato-museum.com/%e6%9d%a5%e9%a4%a8%e6%a1%88%e5%86%85/%e4%ba%a4%e9%80%9a%e6%a1%88%e5%86%85%ef%bc%88%e3%82%a2%e3%82%af%e3%82%bb%e3%82%b9%ef%bc%89/).
- Source (2026-12-17): [https://yamato-museum.com/%e6%9d%a5%e9%a4%a8%e6%a1%88%e5%86%85/calendar/](https://yamato-museum.com/%e6%9d%a5%e9%a4%a8%e6%a1%88%e5%86%85/calendar/).
- Source (2026-12-17): [https://yamato-museum.com/en-lp/](https://yamato-museum.com/en-lp/).

### hatsukaichi-city

- Changed paths: `relationships.nearbyDestinationIds`.

### hiroshima-city

- Changed paths: `relationships.nearbyDestinationIds`.

### onomichi-city

- Changed paths: `relationships.featuredDestinationIds`, `relationships.nearbyDestinationIds`, `durationMetadata.basis`.

### fukuyama-castle

- Changed paths: `relationships.nearbyDestinationIds`.

### senkoji-temple-onomichi

- Changed paths: `(whole destination record)`.

### onomichi-city-museum-art

- Changed paths: `(whole destination record)`.

### onomichi-port-shimanami-cycling-segment

- Changed paths: `(whole destination record)`.

### yamato-museum

- Changed paths: `(whole destination record)`.

### jmsdf-kure-museum

- Changed paths: `(whole destination record)`.

### takehara-townscape-preservation-district

- Changed paths: `(whole destination record)`.

## 35. KAI-536 correct Ginza EN/JA hours, highlights and reservation facts

- Date: 2026-12-17.
- Reason: Align Ginza district hours, highlights and reservation copy across English and Japanese, removing venue-level closed-Monday and on-arrival ticket claims from an open shopping district while recording reviewed sources.
- Related PR: KAI-536 (Open).
- Canonical SHA-256: `9dd98aab979d` → `9403ae00c1f4`.
- Revert: no.

- Source (2026-12-17): [https://www.gotokyo.org/en/destinations/central-tokyo/ginza/index.html](https://www.gotokyo.org/en/destinations/central-tokyo/ginza/index.html).
- Source (2026-12-17): [https://www.ginza.jp/en/](https://www.ginza.jp/en/).

### ginza-urban

- Changed paths: `reservation`, `businessHours`, `editorial.checkedAt`, `editorial.reviewedAt`, `editorial.changeSummary`, `editorial.fieldSources.highlights`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.reservation`, `editorial.changes`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

## 36. KAI-541 replace Yomiuriland spring blossom photo with winter Jewellumination image

- Date: 2026-12-18.
- Reason: Replace Yomiuriland's spring cherry-blossom photo with a CC0 winter Jewellumination image that matches the November–February best months and illumination highlight, while recording image provenance and subject.
- Related PR: KAI-541 (Open).
- Canonical SHA-256: `9403ae00c1f4` → `86e7abed7d88`.
- Revert: no.

- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Yomiuriland_and_Tokyo_City_Keiba_Illuminations_-_Yomiuriland_11093.jpg](https://commons.wikimedia.org/wiki/File:Yomiuriland_and_Tokyo_City_Keiba_Illuminations_-_Yomiuriland_11093.jpg).

### yomiuriland

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `editorial.checkedAt`, `editorial.reviewedAt`, `editorial.changeSummary`, `editorial.fieldSources`, `editorial.changes`, `heroImageSubject`.

## 37. KAI-553 replace 63 hero photos that were montages, maps, banners, town halls or wrong places, and align 2 legacy image fields (65 records)

- Date: 2026-12-18.
- Reason: An audit of all 1,130 hero photos found montages, locator maps, website banners, municipal buildings, a toilet and wrong-place Unsplash photos used as heroes. Each is replaced by a photo of the place with recorded source, licence and author; two legacy image fields that still named montages now match heroImage.
- Related PR: KAI-553 (Open).
- Canonical SHA-256: `86e7abed7d88` → `cc85af3dec7f`.
- Revert: no.

- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File%3AKabira_Bay_Ishigaki_Island40bs3s4592.jpg](https://commons.wikimedia.org/wiki/File%3AKabira_Bay_Ishigaki_Island40bs3s4592.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File%3ANaha_Shuri_Castle02s5s3200.jpg](https://commons.wikimedia.org/wiki/File%3ANaha_Shuri_Castle02s5s3200.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:%E9%AB%98%E5%B9%A1%E4%B8%8D%E5%8B%95%E5%B0%8A%E3%83%BB%E5%85%A5%E5%8F%A3_-_panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E9%AB%98%E5%B9%A1%E4%B8%8D%E5%8B%95%E5%B0%8A%E3%83%BB%E5%85%A5%E5%8F%A3_-_panoramio.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:120803_Narita-san_Shinsho-ji_Narita_Chiba_pref_Japan01n.jpg](https://commons.wikimedia.org/wiki/File:120803_Narita-san_Shinsho-ji_Narita_Chiba_pref_Japan01n.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:131221_Shirarahama_Beach_Shirahama_Wakayama_pref_Japan05s3.jpg](https://commons.wikimedia.org/wiki/File:131221_Shirarahama_Beach_Shirahama_Wakayama_pref_Japan05s3.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:140829_Ichiko_of_Shiretoko_Goko_Lakes_Hokkaido_Japan01s5.jpg](https://commons.wikimedia.org/wiki/File:140829_Ichiko_of_Shiretoko_Goko_Lakes_Hokkaido_Japan01s5.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:171103_Former_Morioka_Bank_Head_Office_Morioka_Iwate_pref_Japan01bs5.jpg](https://commons.wikimedia.org/wiki/File:171103_Former_Morioka_Bank_Head_Office_Morioka_Iwate_pref_Japan01bs5.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:180131_Umi-Jigoku.jpg](https://commons.wikimedia.org/wiki/File:180131_Umi-Jigoku.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:20190901_Kobe_harbor-1.jpg](https://commons.wikimedia.org/wiki/File:20190901_Kobe_harbor-1.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Aoshima_jinja,_Worship_Hall_01.jpg](https://commons.wikimedia.org/wiki/File:Aoshima_jinja,_Worship_Hall_01.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Asagiri_Highland_and_Mount_Fuji.JPG](https://commons.wikimedia.org/wiki/File:Asagiri_Highland_and_Mount_Fuji.JPG).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Asuka-no_yu.jpg](https://commons.wikimedia.org/wiki/File:Asuka-no_yu.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Autumnal_leaves_and_Itsukushima_shrine_five-storied_pagoda.jpg](https://commons.wikimedia.org/wiki/File:Autumnal_leaves_and_Itsukushima_shrine_five-storied_pagoda.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Bessho_Onsen_01.JPG](https://commons.wikimedia.org/wiki/File:Bessho_Onsen_01.JPG).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Bizan01.jpg](https://commons.wikimedia.org/wiki/File:Bizan01.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Bunshokan,_Yamagata_20170401-3.jpg](https://commons.wikimedia.org/wiki/File:Bunshokan,_Yamagata_20170401-3.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Byobugaura_01.jpg](https://commons.wikimedia.org/wiki/File:Byobugaura_01.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Castle_in_Inuyama.JPG](https://commons.wikimedia.org/wiki/File:Castle_in_Inuyama.JPG).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Chuo-dori_from_Nihonbashi.jpg](https://commons.wikimedia.org/wiki/File:Chuo-dori_from_Nihonbashi.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Enoshimajinja_-05.jpg](https://commons.wikimedia.org/wiki/File:Enoshimajinja_-05.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Front_shrine_of_the_Hikawa_shrine.jpg](https://commons.wikimedia.org/wiki/File:Front_shrine_of_the_Hikawa_shrine.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Fukuoka_Skyline_of_Seaside_Momochi.jpg](https://commons.wikimedia.org/wiki/File:Fukuoka_Skyline_of_Seaside_Momochi.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Fukushima_City_with_a_view_of_Fukushima_Station.jpg](https://commons.wikimedia.org/wiki/File:Fukushima_City_with_a_view_of_Fukushima_Station.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Funabashi-Andersen-Park_33.jpg](https://commons.wikimedia.org/wiki/File:Funabashi-Andersen-Park_33.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Hamamatsu_Castle,_enkei-3.jpg](https://commons.wikimedia.org/wiki/File:Hamamatsu_Castle,_enkei-3.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Himeji_castle_in_may_2015.jpg](https://commons.wikimedia.org/wiki/File:Himeji_castle_in_may_2015.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Japanese_Saitama_Shintoshin_west_building.jpg](https://commons.wikimedia.org/wiki/File:Japanese_Saitama_Shintoshin_west_building.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Jindai-ji_in_Chofu,_Tokyo_002.jpg](https://commons.wikimedia.org/wiki/File:Jindai-ji_in_Chofu,_Tokyo_002.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Kanemori_Red_Brick_Warehouse_Hakodate_Hokkaido_pref_Japan01n.jpg](https://commons.wikimedia.org/wiki/File:Kanemori_Red_Brick_Warehouse_Hakodate_Hokkaido_pref_Japan01n.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Kochi_Castle08s3872.jpg](https://commons.wikimedia.org/wiki/File:Kochi_Castle08s3872.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Kofu_Castle_201904q.jpg](https://commons.wikimedia.org/wiki/File:Kofu_Castle_201904q.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Kubota_Castle,_Omonogashira-gobansho.jpg](https://commons.wikimedia.org/wiki/File:Kubota_Castle,_Omonogashira-gobansho.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Lake_Sagami_-_2005_Nov_10_various_10.jpg](https://commons.wikimedia.org/wiki/File:Lake_Sagami_-_2005_Nov_10_various_10.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Mariyudo_iriomote_2007-04-05.jpg](https://commons.wikimedia.org/wiki/File:Mariyudo_iriomote_2007-04-05.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Matsumoto_Castle_Keep_Tower.jpg](https://commons.wikimedia.org/wiki/File:Matsumoto_Castle_Keep_Tower.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Matsushima_Bay_-_Matsushima6233.jpg](https://commons.wikimedia.org/wiki/File:Matsushima_Bay_-_Matsushima6233.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Matsushima_Godaido_4.jpg](https://commons.wikimedia.org/wiki/File:Matsushima_Godaido_4.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Minato_Mirai_In_Blue_(cropped).jpg](<https://commons.wikimedia.org/wiki/File:Minato_Mirai_In_Blue_(cropped).jpg>).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Misasa_onsen_kawaranoyu_202106.jpg](https://commons.wikimedia.org/wiki/File:Misasa_onsen_kawaranoyu_202106.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Mitsukejima.jpg](https://commons.wikimedia.org/wiki/File:Mitsukejima.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Nagatoro_Bridge_in_Shosenkyo_entrance_of_Tenjinmori.JPG](https://commons.wikimedia.org/wiki/File:Nagatoro_Bridge_in_Shosenkyo_entrance_of_Tenjinmori.JPG).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Night_view_from_Sarakurayama.jpg](https://commons.wikimedia.org/wiki/File:Night_view_from_Sarakurayama.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Nishizawa-Valley.jpg](https://commons.wikimedia.org/wiki/File:Nishizawa-Valley.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Nusamai-Bridge_West.jpg](https://commons.wikimedia.org/wiki/File:Nusamai-Bridge_West.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Odawara-jo.jpg](https://commons.wikimedia.org/wiki/File:Odawara-jo.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Okayama_Castle,_November_2016_-02.jpg](https://commons.wikimedia.org/wiki/File:Okayama_Castle,_November_2016_-02.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Old_Sakai_Lighthouse.jpg](https://commons.wikimedia.org/wiki/File:Old_Sakai_Lighthouse.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Otaru_Canal_HDR1.jpg](https://commons.wikimedia.org/wiki/File:Otaru_Canal_HDR1.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Sakura_and_Higashiyama_Sky_Tower_-_3.jpg](https://commons.wikimedia.org/wiki/File:Sakura_and_Higashiyama_Sky_Tower_-_3.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Sengan-en2.jpg](https://commons.wikimedia.org/wiki/File:Sengan-en2.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Signboard_of_Okonomimura_Building.jpg](https://commons.wikimedia.org/wiki/File:Signboard_of_Okonomimura_Building.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:T%C5%8Ddai-ji_Kon-d%C5%8D.jpg](https://commons.wikimedia.org/wiki/File:T%C5%8Ddai-ji_Kon-d%C5%8D.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:TOYAMA_KIRARI_Toyama_Glass_Art_Museum_ac_(1).jpg](<https://commons.wikimedia.org/wiki/File:TOYAMA_KIRARI_Toyama_Glass_Art_Museum_ac_(1).jpg>).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Takaoka_Daibutsu_5.jpg](https://commons.wikimedia.org/wiki/File:Takaoka_Daibutsu_5.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Tiba_Koen-3.JPG](https://commons.wikimedia.org/wiki/File:Tiba_Koen-3.JPG).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Tokyo_DisneySea-Volcania.jpg](https://commons.wikimedia.org/wiki/File:Tokyo_DisneySea-Volcania.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Ureshino_onsen.jpg](https://commons.wikimedia.org/wiki/File:Ureshino_onsen.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:View_of_Mount_Fuji_from_Lake_Ashi.jpg](https://commons.wikimedia.org/wiki/File:View_of_Mount_Fuji_from_Lake_Ashi.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:View_of_Suruga_Bay_and_Numazu_Alps_from_Mishima_Skywalk,_Hakone,_Japan1.jpg](https://commons.wikimedia.org/wiki/File:View_of_Suruga_Bay_and_Numazu_Alps_from_Mishima_Skywalk,_Hakone,_Japan1.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Wakanoura_viewed_from_Mount_Takozushi.jpg](https://commons.wikimedia.org/wiki/File:Wakanoura_viewed_from_Mount_Takozushi.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:YagiriNoWatashi_Matsudo_Chiba_Japan_JAN2016.jpg](https://commons.wikimedia.org/wiki/File:YagiriNoWatashi_Matsudo_Chiba_Japan_JAN2016.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Yakushiji_Nara06s3s4440.jpg](https://commons.wikimedia.org/wiki/File:Yakushiji_Nara06s3s4440.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Yonago_Castle_07.JPG](https://commons.wikimedia.org/wiki/File:Yonago_Castle_07.JPG).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Yoro_Keikoku_01.JPG](https://commons.wikimedia.org/wiki/File:Yoro_Keikoku_01.JPG).
- Source (2026-12-18): [https://unsplash.com/photos/a-couple-of-people-standing-on-top-of-a-sandy-hill-uG5xy-QiyB8](https://unsplash.com/photos/a-couple-of-people-standing-on-top-of-a-sandy-hill-uG5xy-QiyB8).

### akita-city

- Changed paths: `heroImage`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `image`, `heroImageSubject`.

### beppu-city

- Changed paths: `heroImage`, `image`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### chiba-city

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### chiba-yoro-valley

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### chofu-tokyo

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### choshi-city

- Changed paths: `heroImage`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `image`, `heroImageSubject`.

### disneysea

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### fujisawa-city

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### fukuoka-city

- Changed paths: `heroImage`, `image`, `imageMetadata`.

### fukushima-city

- Changed paths: `heroImage`, `image`, `imageMetadata`.

### funabashi-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### hakodate-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### hakone-town

- Changed paths: `heroImage`, `image`, `imageMetadata`.

### hamamatsu-city

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### hatsukaichi-city

- Changed paths: `heroImage`, `image`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### higashiyama-sky-tower-nagoya

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### himeji-city

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### hino-city

- Changed paths: `heroImage`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `image`, `heroImageSubject`.

### inuyama-city

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### ishigaki-city

- Changed paths: `image`.

### kagoshima-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### kannai-yokohama

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### kitakyushu-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### kobe-city

- Changed paths: `heroImage`, `image`, `imageMetadata`.

### kochi-city

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### kofu-city

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### kushiro-city

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### matsudo-city

- Changed paths: `heroImage`, `image`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### matsumoto-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### matsuyama-city

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### miyazaki-city

- Changed paths: `heroImage`, `image`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### morioka-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### nagano-bessho-onsen

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### naha-city

- Changed paths: `image`.

### nara-city

- Changed paths: `heroImage`, `image`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### nara-historic

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### narita-city

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### noto

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### numazu-city

- Changed paths: `heroImage`, `image`, `imageMetadata`.

### odawara-city

- Changed paths: `heroImage`, `image`, `imageMetadata`.

### okayama-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### otaru-city

- Changed paths: `heroImage`, `image`, `imageMetadata`.

### sagamihara-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### saitama-city

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### saitama-shintoshin

- Changed paths: `heroImage`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `image`.

### sakai-city

- Changed paths: `heroImage`, `image`, `imageMetadata`.

### shirahama-town

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### shiretoko-national-park-hokkaido

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### takaoka

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### tokushima-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### tottori-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### wakayama-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### yamagata-city

- Changed paths: `heroImage`, `image`, `imageMetadata`, `heroImageSubject`.

### yamanashi-nishizawa-valley

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### yamanashi-shosenkyo-gorge

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### nihonbashi

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### okonomimura

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### matsushima-town

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `heroImageSubject`.

### matsushima-bay-cruise

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### fuji-hakone-izu

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### iriomote-ishigaki

- Changed paths: `heroImage`, `image`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### ureshino-onsen

- Changed paths: `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `imageMetadata.url`, `image`, `heroImage`.

### misasa-onsen

- Changed paths: `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `imageMetadata.url`, `image`, `heroImage`.

### yonago

- Changed paths: `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `imageMetadata.url`, `image`, `heroImage`.

### toyama-city

- Changed paths: `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `imageMetadata.url`, `image`, `heroImage`, `heroImageSubject`.

## 38. KAI-553 replace 9 Unsplash hero photos with verified, credited ones

- Date: 2026-12-18.
- Reason: Nine Unsplash heroes were generic or unverified, or the destination had a montage, map or banner hero. Each replacement is an Unsplash photo whose location data names the place, with the photographer credited and linked to their profile with the Unsplash referral tags.
- Related PR: KAI-553 (Open).
- Canonical SHA-256: `cc85af3dec7f` → `a46fff90b970`.
- Revert: no.

- Source (2026-12-18): [https://unsplash.com/photos/a-gazebo-in-the-middle-of-a-pond-surrounded-by-trees-byFszF9fXl8](https://unsplash.com/photos/a-gazebo-in-the-middle-of-a-pond-surrounded-by-trees-byFszF9fXl8).
- Source (2026-12-18): [https://unsplash.com/photos/a-large-body-of-water-surrounded-by-mountains-AJ2_VGOnMVY](https://unsplash.com/photos/a-large-body-of-water-surrounded-by-mountains-AJ2_VGOnMVY).
- Source (2026-12-18): [https://unsplash.com/photos/a-large-statue-of-buddha-in-front-of-a-mountain-M-JU-54FOzw](https://unsplash.com/photos/a-large-statue-of-buddha-in-front-of-a-mountain-M-JU-54FOzw).
- Source (2026-12-18): [https://unsplash.com/photos/floating-ice-chunks-on-cold-sea-4aMOmU_Srzw](https://unsplash.com/photos/floating-ice-chunks-on-cold-sea-4aMOmU_Srzw).
- Source (2026-12-18): [https://unsplash.com/photos/houses-line-the-shore-of-a-serene-clear-bay-1UiWGhuPsDA](https://unsplash.com/photos/houses-line-the-shore-of-a-serene-clear-bay-1UiWGhuPsDA).
- Source (2026-12-18): [https://unsplash.com/photos/patterned-ceramic-bowls-on-teal-surface-CqV7h5sZRRw](https://unsplash.com/photos/patterned-ceramic-bowls-on-teal-surface-CqV7h5sZRRw).
- Source (2026-12-18): [https://unsplash.com/photos/steaming-hot-springs-with-traditional-japanese-buildings-in-background-hukznHu5U40](https://unsplash.com/photos/steaming-hot-springs-with-traditional-japanese-buildings-in-background-hukznHu5U40).
- Source (2026-12-18): [https://unsplash.com/photos/umihotaru-parking-area-in-tokyo-bay-omu7qZzwW1c](https://unsplash.com/photos/umihotaru-parking-area-in-tokyo-bay-omu7qZzwW1c).
- Source (2026-12-18): [https://unsplash.com/photos/white-lighthouse-near-body-of-water-during-daytime-9oW82VkkO5s](https://unsplash.com/photos/white-lighthouse-near-body-of-water-during-daytime-9oW82VkkO5s).

### abashiri-city

- Changed paths: `heroImage`, `image`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### chiba-nokogiriyama

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### gunma-kusatsu-onsen

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### izu

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### jogashima

- Changed paths: `heroImage`, `image`, `imageMetadata`.

### kisarazu-city

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### hamarikyu-gardens

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### ine-funaya-boathouses

- Changed paths: `heroImage`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `image`.

### arita-porcelain-town

- Changed paths: `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `imageMetadata.url`, `image`, `heroImage`.

## 39. Link 18 contained attractions to their city hubs and refresh 16 hub window models

- Date: 2026-12-18.
- Reason: Audit of all hub-POI links found 18 contained attractions whose municipality matched an existing hub but had no parentDestinationId (including Odawara Castle and Odawara City), while 35 regional, national/quasi-national park and region-scoped standalones are deliberate. Added the missing parent links; KAI-89 hub-window models refreshed for the 16 affected hubs.
- Related PR: hub POI relationship audit (Local change; PR not opened).
- Canonical SHA-256: `a46fff90b970` → `7368bbebb4fa`.
- Revert: no.

- Sources: none.

### akita-city

- Changed paths: `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### fukuoka-city

- Changed paths: `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### hachinohe-city

- Changed paths: `recommendedVisitHours.min`, `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### hakone-town

- Changed paths: `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### kagoshima-city

- Changed paths: `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### kitakyushu-city

- Changed paths: `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### kofu-city

- Changed paths: `recommendedVisitHours.min`, `durationMetadata.basis`.

### nagano-city

- Changed paths: `recommendedVisitHours.min`, `durationMetadata.basis`.

### nara-city

- Changed paths: `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### odawara-city

- Changed paths: `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### okayama-city

- Changed paths: `durationMetadata.basis`.

### okazaki-city

- Changed paths: `durationMetadata.basis`.

### sapporo-city

- Changed paths: `durationMetadata.basis`.

### takamatsu-city

- Changed paths: `durationMetadata.basis`.

### karatsu-city

- Changed paths: `editorial.fieldSources.recommendedVisitHours`, `durationMetadata.basis`.

### miyoshi-city

- Changed paths: `durationMetadata.basis`.

### ne-castle-hachinohe

- Changed paths: `relationships.parentDestinationId`.

### kubota-castle

- Changed paths: `relationships.parentDestinationId`.

### odawara-castle

- Changed paths: `relationships.parentDestinationId`.

### kofu-castle

- Changed paths: `relationships.parentDestinationId`.

### matsushiro-castle

- Changed paths: `relationships.parentDestinationId`.

### okazaki-castle

- Changed paths: `relationships.parentDestinationId`.

### hizen-nagoya-castle

- Changed paths: `relationships.parentDestinationId`.

### kagoshima-castle

- Changed paths: `relationships.parentDestinationId`.

### sarakurayama

- Changed paths: `relationships.parentDestinationId`.

### wakakusayama

- Changed paths: `relationships.parentDestinationId`.

### inujima

- Changed paths: `relationships.parentDestinationId`.

### hakone-open-air-museum

- Changed paths: `relationships.parentDestinationId`.

### sapporo-art-park

- Changed paths: `relationships.parentDestinationId`.

### ogijima

- Changed paths: `relationships.parentDestinationId`.

### nokonoshima-island-park

- Changed paths: `relationships.parentDestinationId`.

### iya-no-kazurabashi-tokushima

- Changed paths: `relationships.parentDestinationId`.

### oboke-koboke-gorges-tokushima

- Changed paths: `relationships.parentDestinationId`.

### kagami-pond

- Changed paths: `relationships.parentDestinationId`.

## 40. KAI-553 replace the last 7 montage, map, banner and town hall hero photos that had a good replacement

- Date: 2026-12-18.
- Reason: Seven heroes still showed a city hall or school, a route map, a montage or a website banner crop. Each is replaced by a Commons photo of the place with recorded licence and author. The Wajima Morning Market photo is from July 2022, before the January 2024 earthquake, and heroImageSubject says so.
- Related PR: KAI-553 (Open).
- Canonical SHA-256: `7368bbebb4fa` → `32958c6ebdd6`.
- Revert: no.

- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Hirakata_Park.jpg](https://commons.wikimedia.org/wiki/File:Hirakata_Park.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Kanagawa-Mt.Fuji_and_the_sea_of_Chigasaki_in_twilight-xl.jpg](https://commons.wikimedia.org/wiki/File:Kanagawa-Mt.Fuji_and_the_sea_of_Chigasaki_in_twilight-xl.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:KiryuStationWataraseLine.JPG](https://commons.wikimedia.org/wiki/File:KiryuStationWataraseLine.JPG).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Kubo,_Himi,_Toyama_Prefecture_935-0024,_Japan_-_panoramio_(63).jpg](<https://commons.wikimedia.org/wiki/File:Kubo,_Himi,_Toyama_Prefecture_935-0024,_Japan_-_panoramio_(63).jpg>).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Nachikatsuura_Kumano-Nachi-taisha_Hiro-jinja_Nachi_Falls_07.jpg](https://commons.wikimedia.org/wiki/File:Nachikatsuura_Kumano-Nachi-taisha_Hiro-jinja_Nachi_Falls_07.jpg).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Utsunomiya_Oya-ji_Temple.JPG](https://commons.wikimedia.org/wiki/File:Utsunomiya_Oya-ji_Temple.JPG).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Wajima_Asaichi_ac_(10).jpg](<https://commons.wikimedia.org/wiki/File:Wajima_Asaichi_ac_(10).jpg>).

### chigasaki-city

- Changed paths: `heroImage`, `image`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### utsunomiya-oya

- Changed paths: `heroImage`, `image`, `imageMetadata`.

### hirakata-park

- Changed paths: `heroImage`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `image`.

### watarase-keikoku-railway

- Changed paths: `heroImage`, `imageMetadata.source`, `imageMetadata.sourceUrl`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.verifiedAt`, `image`.

### wajima-morning-market

- Changed paths: `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `imageMetadata.url`, `image`, `heroImage`, `heroImageSubject`.

### himi

- Changed paths: `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `imageMetadata.url`, `image`, `heroImage`.

### kumano-kodo

- Changed paths: `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`, `imageMetadata.url`, `image`, `heroImage`.

## 41. KAI-554 credit 8 older Unsplash hero photos with their photographers and replace the Nikko Toshogu hero

- Date: 2026-12-18.
- Reason: These Unsplash heroes were recorded as "Unverified", so no credit showed. Each photographer was found by searching Unsplash and matching the result image path to the hero URL, then recorded with a profile link carrying the Unsplash referral tags; the hero images are unchanged. The Nikko Toshogu Shrine hero was a row of Jizo statues at Kanmangafuchi, not the shrine, so it is replaced by a Commons photo of the shrine's Yomeimon gate instead of being credited.
- Related PR: KAI-554 (Open).
- Canonical SHA-256: `32958c6ebdd6` → `b433faa2328a`.
- Revert: no.

- Source (2026-12-18): [https://unsplash.com/photos/lawson-store-with-mount-fuji-in-the-background-Eksn6gxDdBc](https://unsplash.com/photos/lawson-store-with-mount-fuji-in-the-background-Eksn6gxDdBc).
- Source (2026-12-18): [https://unsplash.com/photos/mount-fuji-and-autumn-maple-leaves-GhvpEtG5HMs](https://unsplash.com/photos/mount-fuji-and-autumn-maple-leaves-GhvpEtG5HMs).
- Source (2026-12-18): [https://unsplash.com/photos/two-women-in-purple-and-pink-kimono-standing-on-street-_UIN-pFfJ7c](https://unsplash.com/photos/two-women-in-purple-and-pink-kimono-standing-on-street-_UIN-pFfJ7c).
- Source (2026-12-18): [https://unsplash.com/photos/cars-in-neon-shibuya-intersection-alY6_OpdwRQ](https://unsplash.com/photos/cars-in-neon-shibuya-intersection-alY6_OpdwRQ).
- Source (2026-12-18): [https://unsplash.com/photos/adult-lion-walking-beside-tree-ZxNKxnR32Ng](https://unsplash.com/photos/adult-lion-walking-beside-tree-ZxNKxnR32Ng).
- Source (2026-12-18): [https://unsplash.com/photos/people-on-digital-light-projection-hill-GI10ZiPO_3w](https://unsplash.com/photos/people-on-digital-light-projection-hill-GI10ZiPO_3w).
- Source (2026-12-18): [https://unsplash.com/photos/city-buildings-near-body-of-water-during-daytime-Vk1Jd1ghpTI](https://unsplash.com/photos/city-buildings-near-body-of-water-during-daytime-Vk1Jd1ghpTI).
- Source (2026-12-18): [https://unsplash.com/photos/two-giraffe-and-three-zebra-on-green-grass-field-under-trees-at-daytime-ttpNCevA1tA](https://unsplash.com/photos/two-giraffe-and-three-zebra-on-green-grass-field-under-trees-at-daytime-ttpNCevA1tA).
- Source (2026-12-18): [https://commons.wikimedia.org/wiki/File:Nikko_Toshogu_Yomeimon_Gate_2024.jpg](https://commons.wikimedia.org/wiki/File:Nikko_Toshogu_Yomeimon_Gate_2024.jpg).

### fujikawaguchiko-town

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### gotemba-city

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### kyoto-historic

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### nikko-toshogu-shrine-tochigi

- Changed paths: `heroImage`, `image`, `imageMetadata.source`, `imageMetadata.license`, `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### shibuya-city

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### tama-zoological-park

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### teamlab-borderless-azabudai

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### yokohama-landmark-tower-sky-garden

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### yokohama-zoorasia

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

## 42. KAI-555 update the Wajima Morning Market record for its post-earthquake location, hours and map pin

- Date: 2026-12-18.
- Reason: The record described the pre-2024 street market (open daily 8:00 to 12:00, "runs every day") and never mentioned the January 2024 earthquake and fire. The market association now lists the market as the travelling market (出張輪島朝市（常設）) inside Power City Wajima Wai Plaza, 輪島市宅田町41, 9:00 to 13:00, closed Wednesdays. Description, notes, hours, hours source and official website are updated to match. The coordinates move to that address (about 1.0 km from the old street) so map pins and routes target where the market is, and the parking text no longer claims lots near the old street. The admission block is deliberately not changed here: it predates this change, and changing it moves the Wajima budget estimate, which is a separate decision.
- Related PR: KAI-555 (Open).
- Canonical SHA-256: `b433faa2328a` → `70319615dc31`.
- Revert: no.

- Source (2026-12-18): [https://asaichi.info/](https://asaichi.info/).
- Source (2026-12-18): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E7%9F%B3%E5%B7%9D%E7%9C%8C%E8%BC%AA%E5%B3%B6%E5%B8%82%E5%AE%85%E7%94%B0%E7%94%BA41](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E7%9F%B3%E5%B7%9D%E7%9C%8C%E8%BC%AA%E5%B3%B6%E5%B8%82%E5%AE%85%E7%94%B0%E7%94%BA41).
- Source (2026-12-18): [https://sato-umi.com/wajima-morning-market/](https://sato-umi.com/wajima-morning-market/).
- Source (2026-12-18): [https://www.japan-guide.com/ad/travel-in-noto-peninsula-after-earthquake/](https://www.japan-guide.com/ad/travel-in-noto-peninsula-after-earthquake/).

### wajima-morning-market

- Changed paths: `coordinates.lat`, `coordinates.lng`, `parking`, `officialWebsite`, `businessHours`, `openingHoursMetadata.sourceUrl`, `openingHoursMetadata.verifiedAt`, `description`, `notes`.

## 43. KAI-554 credit the last 4 older Unsplash hero photos with their photographers

- Date: 2026-12-18.
- Reason: These four Unsplash heroes were still recorded as "Unverified" because the 50-requests-an-hour demo quota ran out before they were matched in #794. Each photographer was found by searching Unsplash and matching the result image path to the hero URL, then recorded with a profile link carrying the Unsplash referral tags. The hero images are unchanged.
- Related PR: KAI-554 (Open).
- Canonical SHA-256: `70319615dc31` → `a9236e2138b8`.
- Revert: no.

- Source (2026-12-18): [https://unsplash.com/photos/a-herd-of-cows-standing-on-top-of-a-lush-green-field-UdhpcfImQ9Y](https://unsplash.com/photos/a-herd-of-cows-standing-on-top-of-a-lush-green-field-UdhpcfImQ9Y).
- Source (2026-12-18): [https://unsplash.com/photos/mt-fuji-japan-9Qwbfa_RM94](https://unsplash.com/photos/mt-fuji-japan-9Qwbfa_RM94).
- Source (2026-12-18): [https://unsplash.com/photos/people-walking-on-street-during-daytime-9zYjlA4LqTU](https://unsplash.com/photos/people-walking-on-street-during-daytime-9zYjlA4LqTU).
- Source (2026-12-18): [https://unsplash.com/photos/people-on-street-during-daytime-xcKF1LatmyE](https://unsplash.com/photos/people-on-street-during-daytime-xcKF1LatmyE).

### mother-farm-chiba

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### mount-fuji

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### osaka-city

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

### ueno-taito

- Changed paths: `imageMetadata.attribution`, `imageMetadata.sourceUrl`.

## 44. KAI-498 correct Keio Rail-Land general admission

- Date: 2026-12-18.
- Reason: The operator lists ¥400 for ages one and up. The previous tourism article gave ¥310. Use the same admission for cards, details and estimates.
- Related PR: [PR #798](https://github.com/anee5h/trip-planner/pull/798) (Open).
- Canonical SHA-256: `a9236e2138b8` → `62a5ce32b223`.
- Revert: no.

- Source (2026-12-18): [https://www.keio-rail-land.jp/guide/index.html](https://www.keio-rail-land.jp/guide/index.html).

### keio-rail-land

- Changed paths: `editorial.changes`, `editorial.fieldSources.admission`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reviewIntervalMonths`.

## 45. Reclassify Tokyo Station as a station POI and rename Utsunomiya & Oya to Oya

- Date: 2026-12-18.
- Reason: Tokyo Station is a single railway station inside Chiyoda, not a city or ward hub, so it moves from role hub to a station POI with a POI admission reason and a model-derived visit window. Utsunomiya City already exists as its own hub, so the Oya area record is named Oya and drops the city-level gyoza highlight and tag. Oya Kannon is the main image of Oya-ji Temple per Wikipedia.
- Related PR: [PR #800](https://github.com/anee5h/trip-planner/pull/800) (Open).
- Canonical SHA-256: `62a5ce32b223` → `68d6d64407f2`.
- Revert: no.

- Source (2026-12-18): [https://en.wikipedia.org/wiki/%C5%8Cya-ji](https://en.wikipedia.org/wiki/%C5%8Cya-ji).

### tokyo-station-chiyoda

- Changed paths: `categories`, `role`, `recommendedVisitHours.min`, `recommendedVisitHours.max`, `editorial.fieldSources.recommendedVisitHours`, `editorial.changes`, `admission.reasonCode`, `admission.basis`, `kind`, `durationMetadata`.

### utsunomiya-oya

- Changed paths: `name`, `tags`, `highlights`, `editorial.changes`, `nameJa`, `content.en.name`, `content.en.highlights`, `content.ja.name`, `content.ja.highlights`.

## 46. Merge the Ueno (Taito) area hub into the Taito City ward hub

- Date: 2026-12-19.
- Reason: ueno-taito (Ueno (Taito)) duplicated the Taito City ward hub in Tokyo:taito and read as the ward itself. The hub record is removed and its only child, ueno-zoo, is re-parented to taito-city. Ueno Park, Ueno Zoo and the other Ueno sights stay as POIs under Taito City.
- Related PR: [PR #805](https://github.com/anee5h/trip-planner/pull/805) (Open).
- Canonical SHA-256: `68d6d64407f2` → `0906978a2247`.
- Revert: no.

- Sources: none.

### ueno-taito

- Changed paths: `(whole destination record)`.

### ueno-zoo

- Changed paths: `relationships.parentDestinationId`.

## 47. KAI-558–561 — Add 69 places across 15 Tokyo wards and verify ward links

- Date: 2026-12-19.
- Reason: Added 69 reviewed Tokyo ward destination records across Bunkyo, Meguro, Nakano, Setagaya, Edogawa, Katsushika, Shinagawa, Ota, Adachi, Arakawa, Kita, Itabashi, Nerima, Suginami and Chiyoda, refreshed each ward hub's featured sights, and linked Joypolis Odaiba and Rainbow Bridge directly to Minato City ward while removing Joypolis from Koto City featured sights. Each new record carries official and reference sources, opening hours, admission and access facts, a licensed Wikimedia Commons hero image and manual low-confidence planning metadata; derived destination models and generated detail files were regenerated.
- Related PR: KAI-558–561 (Local work).
- Canonical SHA-256: `0906978a2247` → `9198d859def3`.
- Revert: no.

- Source (2026-12-18): [https://chihiro.jp/tokyo/](https://chihiro.jp/tokyo/).
- Source (2026-12-18): [https://chihiro.jp/tokyo/visit/](https://chihiro.jp/tokyo/visit/).
- Source (2026-12-18): [https://honmonji.jp/](https://honmonji.jp/).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E3%81%82%E3%82%89%E3%81%8B%E3%82%8F%E9%81%8A%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%81%82%E3%82%89%E3%81%8B%E3%82%8F%E9%81%8A%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E3%81%97%E3%81%AA%E3%81%8C%E3%82%8F%E6%B0%B4%E6%97%8F%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%81%97%E3%81%AA%E3%81%8C%E3%82%8F%E6%B0%B4%E6%97%8F%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E3%81%A1%E3%81%B2%E3%82%8D%E7%BE%8E%E8%A1%93%E9%A4%A8%E3%83%BB%E6%9D%B1%E4%BA%AC](https://ja.wikipedia.org/wiki/%E3%81%A1%E3%81%B2%E3%82%8D%E7%BE%8E%E8%A1%93%E9%A4%A8%E3%83%BB%E6%9D%B1%E4%BA%AC).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E3%82%AE%E3%83%A3%E3%83%A9%E3%82%AF%E3%82%B7%E3%83%86%E3%82%A3](https://ja.wikipedia.org/wiki/%E3%82%AE%E3%83%A3%E3%83%A9%E3%82%AF%E3%82%B7%E3%83%86%E3%82%A3).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E3%83%8B%E3%83%9D%E3%82%AB%E3%82%B8](https://ja.wikipedia.org/wiki/%E3%83%8B%E3%83%9D%E3%82%AB%E3%82%B8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E4%B8%8B%E5%8C%97%E6%B2%A2](https://ja.wikipedia.org/wiki/%E4%B8%8B%E5%8C%97%E6%B2%A2).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E3%82%B5%E3%83%B3%E3%83%A2%E3%83%BC%E3%83%AB%E5%95%86%E5%BA%97%E8%A1%97](https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E3%82%B5%E3%83%B3%E3%83%A2%E3%83%BC%E3%83%AB%E5%95%86%E5%BA%97%E8%A1%97).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E3%83%96%E3%83%AD%E3%83%BC%E3%83%89%E3%82%A6%E3%82%A7%E3%82%A4](https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E3%83%96%E3%83%AD%E3%83%BC%E3%83%89%E3%82%A6%E3%82%A7%E3%82%A4).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E5%9B%9B%E5%AD%A3%E3%81%AE%E9%83%BD%E5%B8%82](https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E5%9B%9B%E5%AD%A3%E3%81%AE%E9%83%BD%E5%B8%82).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%85%89%E3%81%8C%E4%B8%98%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%85%89%E3%81%8C%E4%B8%98%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%85%AD%E7%BE%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%85%AD%E7%BE%A9%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E7%A5%9E%E7%A4%BE).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%93%81%E5%B7%9D%E5%8C%BA%E7%AB%8B%E5%93%81%E5%B7%9D%E6%AD%B4%E5%8F%B2%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%93%81%E5%B7%9D%E5%8C%BA%E7%AB%8B%E5%93%81%E5%B7%9D%E6%AD%B4%E5%8F%B2%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%93%81%E5%B7%9D%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%93%81%E5%B7%9D%E7%A5%9E%E7%A4%BE).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%93%B2%E5%AD%A6%E5%A0%82%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%93%B2%E5%AD%A6%E5%A0%82%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%96%84%E7%A6%8F%E5%AF%BA%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%96%84%E7%A6%8F%E5%AF%BA%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%9C%B0%E4%B8%8B%E9%89%84%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%9C%B0%E4%B8%8B%E9%89%84%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%A0%80%E5%88%87%E8%8F%96%E8%92%B2%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A0%80%E5%88%87%E8%8F%96%E8%92%B2%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E6%B5%B7%E8%8B%94%E3%81%AE%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E6%B5%B7%E8%8B%94%E3%81%AE%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E9%BB%92%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E9%BB%92%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%A4%A9%E7%8E%8B%E6%B4%B2%E3%82%A2%E3%82%A4%E3%83%AB](https://ja.wikipedia.org/wiki/%E5%A4%A9%E7%8E%8B%E6%B4%B2%E3%82%A2%E3%82%A4%E3%83%AB).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%B0%8F%E7%9F%B3%E5%B7%9D%E5%BE%8C%E6%A5%BD%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%B0%8F%E7%9F%B3%E5%B7%9D%E5%BE%8C%E6%A5%BD%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E5%B1%B1%E6%9C%AC%E4%BA%AD](https://ja.wikipedia.org/wiki/%E5%B1%B1%E6%9C%AC%E4%BA%AD).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%88%B8%E8%B6%8A%E9%8A%80%E5%BA%A7](https://ja.wikipedia.org/wiki/%E6%88%B8%E8%B6%8A%E9%8A%80%E5%BA%A7).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E6%B0%91%E8%97%9D%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E6%B0%91%E8%97%9D%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%97%A7%E5%8F%A4%E6%B2%B3%E5%BA%AD%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%97%A7%E5%8F%A4%E6%B2%B3%E5%BA%AD%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%98%A5%E8%8A%B1%E5%9C%92BONSAI%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%98%A5%E8%8A%B1%E5%9C%92BONSAI%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E3%82%A2%E3%83%8B%E3%83%A1%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E3%82%A2%E3%83%8B%E3%83%A1%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E3%83%89%E3%83%BC%E3%83%A0%E3%82%B7%E3%83%86%E3%82%A3%E3%82%A2%E3%83%88%E3%83%A9%E3%82%AF%E3%82%B7%E3%83%A7%E3%83%B3%E3%82%BA](https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E3%83%89%E3%83%BC%E3%83%A0%E3%82%B7%E3%83%86%E3%82%A3%E3%82%A2%E3%83%88%E3%83%A9%E3%82%AF%E3%82%B7%E3%83%A7%E3%83%B3%E3%82%BA).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E5%9B%BD%E9%9A%9B%E7%A9%BA%E6%B8%AF](https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E5%9B%BD%E9%9A%9B%E7%A9%BA%E6%B8%AF).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%9D%B1%E6%98%A0%E3%82%A2%E3%83%8B%E3%83%A1%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E6%9D%B1%E6%98%A0%E3%82%A2%E3%83%8B%E3%83%A1%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%9D%BE%E9%99%B0%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E6%9D%BE%E9%99%B0%E7%A5%9E%E7%A4%BE).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E6%95%99%E8%82%B2%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E6%95%99%E8%82%B2%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E7%86%B1%E5%B8%AF%E7%92%B0%E5%A2%83%E6%A4%8D%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E7%86%B1%E5%B8%AF%E7%92%B0%E5%A2%83%E6%A4%8D%E7%89%A9%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%9F%B4%E5%8F%88%E5%B8%9D%E9%87%88%E5%A4%A9](https://ja.wikipedia.org/wiki/%E6%9F%B4%E5%8F%88%E5%B8%9D%E9%87%88%E5%A4%A9).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%A0%B9%E6%B4%A5%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E6%A0%B9%E6%B4%A5%E7%A5%9E%E7%A4%BE).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%A2%85%E7%85%A7%E9%99%A2](https://ja.wikipedia.org/wiki/%E6%A2%85%E7%85%A7%E9%99%A2).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%B0%B4%E5%85%83%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B0%B4%E5%85%83%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%B1%90%E5%85%A5%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B1%90%E5%85%A5%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%B1%A0%E4%B8%8A%E6%9C%AC%E9%96%80%E5%AF%BA](https://ja.wikipedia.org/wiki/%E6%B1%A0%E4%B8%8A%E6%9C%AC%E9%96%80%E5%AF%BA).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%B4%97%E8%B6%B3%E6%B1%A0](https://ja.wikipedia.org/wiki/%E6%B4%97%E8%B6%B3%E6%B1%A0).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E6%B9%AF%E5%B3%B6%E5%A4%A9%E6%BA%80%E5%AE%AE](https://ja.wikipedia.org/wiki/%E6%B9%AF%E5%B3%B6%E5%A4%A9%E6%BA%80%E5%AE%AE).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E7%80%A7%E6%B3%89%E5%AF%BA](https://ja.wikipedia.org/wiki/%E7%80%A7%E6%B3%89%E5%AF%BA).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E7%8E%8B%E5%AD%90%E7%A8%B2%E8%8D%B7%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E7%8E%8B%E5%AD%90%E7%A8%B2%E8%8D%B7%E7%A5%9E%E7%A4%BE).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E7%9B%AE%E9%BB%92%E5%A4%A9%E7%A9%BA%E5%BA%AD%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%9B%AE%E9%BB%92%E5%A4%A9%E7%A9%BA%E5%BA%AD%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E7%9B%AE%E9%BB%92%E5%AF%84%E7%94%9F%E8%99%AB%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%9B%AE%E9%BB%92%E5%AF%84%E7%94%9F%E8%99%AB%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E7%9F%B3%E7%A5%9E%E4%BA%95%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%9F%B3%E7%A5%9E%E4%BA%95%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E7%A0%A7%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%A0%A7%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E7%A5%9E%E7%94%B0%E6%98%8E%E7%A5%9E](https://ja.wikipedia.org/wiki/%E7%A5%9E%E7%94%B0%E6%98%8E%E7%A5%9E).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E7%A9%B4%E5%AE%88%E7%A8%B2%E8%8D%B7%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E7%A9%B4%E5%AE%88%E7%A8%B2%E8%8D%B7%E7%A5%9E%E7%A4%BE).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E7%B4%99%E3%81%AE%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%B4%99%E3%81%AE%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E7%B8%BD%E6%8C%81%E5%AF%BA_(%E8%B6%B3%E7%AB%8B%E5%8C%BA)](<https://ja.wikipedia.org/wiki/%E7%B8%BD%E6%8C%81%E5%AF%BA_(%E8%B6%B3%E7%AB%8B%E5%8C%BA)>).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E8%88%8E%E4%BA%BA%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%88%8E%E4%BA%BA%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E8%8D%92%E5%B7%9D%E8%87%AA%E7%84%B6%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%8D%92%E5%B7%9D%E8%87%AA%E7%84%B6%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E8%91%9B%E8%A5%BF%E8%87%A8%E6%B5%B7%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%91%9B%E8%A5%BF%E8%87%A8%E6%B5%B7%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E8%91%9B%E8%A5%BF%E8%87%A8%E6%B5%B7%E6%B0%B4%E6%97%8F%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%91%9B%E8%A5%BF%E8%87%A8%E6%B5%B7%E6%B0%B4%E6%97%8F%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E8%91%9B%E9%A3%BE%E6%9F%B4%E5%8F%88%E5%AF%85%E3%81%95%E3%82%93%E8%A8%98%E5%BF%B5%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%91%9B%E9%A3%BE%E6%9F%B4%E5%8F%88%E5%AF%85%E3%81%95%E3%82%93%E8%A8%98%E5%BF%B5%E9%A4%A8).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E8%A1%8C%E8%88%B9%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%A1%8C%E8%88%B9%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E8%B5%A4%E7%BE%BD](https://ja.wikipedia.org/wiki/%E8%B5%A4%E7%BE%BD).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E8%B6%B3%E7%AB%8B%E5%8C%BA%E7%94%9F%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%B6%B3%E7%AB%8B%E5%8C%BA%E7%94%9F%E7%89%A9%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E9%98%BF%E4%BD%90%E8%B0%B7%E3%83%91%E3%83%BC%E3%83%AB%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E9%98%BF%E4%BD%90%E8%B0%B7%E3%83%91%E3%83%BC%E3%83%AB%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E9%A3%9B%E9%B3%A5%E5%B1%B1%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%A3%9B%E9%B3%A5%E5%B1%B1%E5%85%AC%E5%9C%92).
- Source (2026-12-18): [https://ja.wikipedia.org/wiki/%E9%AB%98%E5%86%86%E5%AF%BA](https://ja.wikipedia.org/wiki/%E9%AB%98%E5%86%86%E5%AF%BA).
- Source (2026-12-18): [https://kitsune.tokyo-oji.jp/](https://kitsune.tokyo-oji.jp/).
- Source (2026-12-18): [https://mingeikan.or.jp/](https://mingeikan.or.jp/).
- Source (2026-12-18): [https://mingeikan.or.jp/information/admission/](https://mingeikan.or.jp/information/admission/).
- Source (2026-12-18): [https://museum.toei-anim.co.jp/](https://museum.toei-anim.co.jp/).
- Source (2026-12-18): [https://nedujinja.or.jp/](https://nedujinja.or.jp/).
- Source (2026-12-18): [https://papermuseum.jp/](https://papermuseum.jp/).
- Source (2026-12-18): [https://papermuseum.jp/ja/guide/](https://papermuseum.jp/ja/guide/).
- Source (2026-12-18): [https://sam.or.jp/](https://sam.or.jp/).
- Source (2026-12-18): [https://seibutuen.jp/](https://seibutuen.jp/).
- Source (2026-12-18): [https://shinagawajinja.tokyo/](https://shinagawajinja.tokyo/).
- Source (2026-12-18): [https://tokyo-joypolis.com/](https://tokyo-joypolis.com/).
- Source (2026-12-18): [https://tokyo-joypolis.com/language/english/index.html](https://tokyo-joypolis.com/language/english/index.html).
- Source (2026-12-18): [https://visit-minato-city.tokyo/en/articles/603](https://visit-minato-city.tokyo/en/articles/603).
- Source (2026-12-18): [https://www.aquarium.gr.jp/](https://www.aquarium.gr.jp/).
- Source (2026-12-18): [https://www.araiyakushi.or.jp/](https://www.araiyakushi.or.jp/).
- Source (2026-12-18): [https://www.asagaya-pearl.com/](https://www.asagaya-pearl.com/).
- Source (2026-12-18): [https://www.at-raku.com/](https://www.at-raku.com/).
- Source (2026-12-18): [https://www.chikahaku.jp/](https://www.chikahaku.jp/).
- Source (2026-12-18): [https://www.city.arakawa.tokyo.jp/a016/bunkageijutsu/furusato/furusato.html](https://www.city.arakawa.tokyo.jp/a016/bunkageijutsu/furusato/furusato.html).
- Source (2026-12-18): [https://www.city.arakawa.tokyo.jp/yuuen/](https://www.city.arakawa.tokyo.jp/yuuen/).
- Source (2026-12-18): [https://www.city.itabashi.tokyo.jp/](https://www.city.itabashi.tokyo.jp/).
- Source (2026-12-18): [https://www.city.itabashi.tokyo.jp/artmuseum/](https://www.city.itabashi.tokyo.jp/artmuseum/).
- Source (2026-12-18): [https://www.city.katsushika.lg.jp/institution/1000096/1006888.html](https://www.city.katsushika.lg.jp/institution/1000096/1006888.html).
- Source (2026-12-18): [https://www.city.kita.tokyo.jp/](https://www.city.kita.tokyo.jp/).
- Source (2026-12-18): [https://www.city.kita.tokyo.jp/docs/facility/055/005518.htm](https://www.city.kita.tokyo.jp/docs/facility/055/005518.htm).
- Source (2026-12-18): [https://www.city.meguro.tokyo.jp/](https://www.city.meguro.tokyo.jp/).
- Source (2026-12-18): [https://www.city.meguro.tokyo.jp/shisetsu/shisetsu/koen/tenku.html](https://www.city.meguro.tokyo.jp/shisetsu/shisetsu/koen/tenku.html).
- Source (2026-12-18): [https://www.city.ota.tokyo.jp/](https://www.city.ota.tokyo.jp/).
- Source (2026-12-18): [https://www.city.shinagawa.tokyo.jp/historyhp/index.html](https://www.city.shinagawa.tokyo.jp/historyhp/index.html).
- Source (2026-12-18): [https://www.city.suginami.tokyo.jp/shisetsu/kouen/02/ogikubo/1007133.html](https://www.city.suginami.tokyo.jp/shisetsu/kouen/02/ogikubo/1007133.html).
- Source (2026-12-18): [https://www.city.tokyo-nakano.lg.jp/](https://www.city.tokyo-nakano.lg.jp/).
- Source (2026-12-18): [https://www.e-tennoz.com/](https://www.e-tennoz.com/).
- Source (2026-12-18): [https://www.edogawa-kankyozaidan.jp/zoo/gyousen/](https://www.edogawa-kankyozaidan.jp/zoo/gyousen/).
- Source (2026-12-18): [https://www.galaxcity.jp/](https://www.galaxcity.jp/).
- Source (2026-12-18): [https://www.gotokyo.org/en/destinations/tokyo/index.html](https://www.gotokyo.org/en/destinations/tokyo/index.html).
- Source (2026-12-18): [https://www.itbs-sem.jp/](https://www.itbs-sem.jp/).
- Source (2026-12-18): [https://www.itbs-sem.jp/guide/halltime-free/](https://www.itbs-sem.jp/guide/halltime-free/).
- Source (2026-12-18): [https://www.kandamyoujin.or.jp/](https://www.kandamyoujin.or.jp/).
- Source (2026-12-18): [https://www.katsushika-kanko.com/tora/](https://www.katsushika-kanko.com/tora/).
- Source (2026-12-18): [https://www.katsushika-kanko.com/yamamoto/](https://www.katsushika-kanko.com/yamamoto/).
- Source (2026-12-18): [https://www.kiseichu.org/](https://www.kiseichu.org/).
- Source (2026-12-18): [https://www.koenji-pal.jp/](https://www.koenji-pal.jp/).
- Source (2026-12-18): [https://www.nbw.jp/](https://www.nbw.jp/).
- Source (2026-12-18): [https://www.nippori-senigai.com/](https://www.nippori-senigai.com/).
- Source (2026-12-18): [https://www.nishiaraidaishi.or.jp/](https://www.nishiaraidaishi.or.jp/).
- Source (2026-12-18): [https://www.norimuseum.com/](https://www.norimuseum.com/).
- Source (2026-12-18): [https://www.seibu-la.co.jp/nettaikan/](https://www.seibu-la.co.jp/nettaikan/).
- Source (2026-12-18): [https://www.senjujinja926.com/](https://www.senjujinja926.com/).
- Source (2026-12-18): [https://www.setagayaartmuseum.or.jp/](https://www.setagayaartmuseum.or.jp/).
- Source (2026-12-18): [https://www.setagayaartmuseum.or.jp/guide/open/](https://www.setagayaartmuseum.or.jp/guide/open/).
- Source (2026-12-18): [https://www.shoinjinja.org/](https://www.shoinjinja.org/).
- Source (2026-12-18): [https://www.shutoko.jp/](https://www.shutoko.jp/).
- Source (2026-12-18): [https://www.taishakuten.com/](https://www.taishakuten.com/).
- Source (2026-12-18): [https://www.tetsugakudo.jp/](https://www.tetsugakudo.jp/).
- Source (2026-12-18): [https://www.togoshiginza.jp/](https://www.togoshiginza.jp/).
- Source (2026-12-18): [https://www.tokyo-airport-bldg.co.jp/en/](https://www.tokyo-airport-bldg.co.jp/en/).
- Source (2026-12-18): [https://www.tokyo-daibutsu.com/](https://www.tokyo-daibutsu.com/).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/format/index004.html](https://www.tokyo-park.or.jp/park/format/index004.html).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/format/index006.html](https://www.tokyo-park.or.jp/park/format/index006.html).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/format/index010.html](https://www.tokyo-park.or.jp/park/format/index010.html).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/format/index017.html](https://www.tokyo-park.or.jp/park/format/index017.html).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/format/index023.html](https://www.tokyo-park.or.jp/park/format/index023.html).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/format/index024.html](https://www.tokyo-park.or.jp/park/format/index024.html).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/format/index026.html](https://www.tokyo-park.or.jp/park/format/index026.html).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/format/index030.html](https://www.tokyo-park.or.jp/park/format/index030.html).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/format/index034.html](https://www.tokyo-park.or.jp/park/format/index034.html).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/format/index041.html](https://www.tokyo-park.or.jp/park/format/index041.html).
- Source (2026-12-18): [https://www.tokyo-park.or.jp/park/rikugien/](https://www.tokyo-park.or.jp/park/rikugien/).
- Source (2026-12-18): [https://www.tokyo-zoo.net/zoo/kasai/](https://www.tokyo-zoo.net/zoo/kasai/).
- Source (2026-12-18): [https://www.yushimatenjin.or.jp/](https://www.yushimatenjin.or.jp/).

### adachi-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### arakawa-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### bunkyo-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### chiyoda-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### edogawa-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### itabashi-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### joypolis

- Changed paths: `areaId`, `relationships`, `editorial`, `municipalityId`, `role`.

### katsushika-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### kita-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### koto-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### meguro-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### minato-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### nakano-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### nerima-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### ota-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### setagaya-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### shinagawa-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### suginami-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### rainbow-bridge

- Changed paths: `role`, `relationships`, `editorial`.

### nezu-shrine

- Changed paths: `(whole destination record)`.

### rikugien-gardens

- Changed paths: `(whole destination record)`.

### koishikawa-korakuen

- Changed paths: `(whole destination record)`.

### tokyo-dome-city-attractions

- Changed paths: `(whole destination record)`.

### yushima-tenjin

- Changed paths: `(whole destination record)`.

### nakameguro-riverside-walk

- Changed paths: `(whole destination record)`.

### meguro-parasitological-museum

- Changed paths: `(whole destination record)`.

### meguro-sky-garden

- Changed paths: `(whole destination record)`.

### ryusenji-meguro-fudoson

- Changed paths: `(whole destination record)`.

### japan-folk-crafts-museum

- Changed paths: `(whole destination record)`.

### nakano-broadway

- Changed paths: `(whole destination record)`.

### araiyakushi-baishoin

- Changed paths: `(whole destination record)`.

### tetsugakudo-park

- Changed paths: `(whole destination record)`.

### nakano-sun-mall

- Changed paths: `(whole destination record)`.

### nakano-shiki-no-mori-park

- Changed paths: `(whole destination record)`.

### shimokitazawa-vintage-shopping-district

- Changed paths: `(whole destination record)`.

### kinuta-park

- Changed paths: `(whole destination record)`.

### setagaya-art-museum

- Changed paths: `(whole destination record)`.

### shoin-shrine

- Changed paths: `(whole destination record)`.

### kasai-rinkai-park

- Changed paths: `(whole destination record)`.

### tokyo-sea-life-park

- Changed paths: `(whole destination record)`.

### subway-museum

- Changed paths: `(whole destination record)`.

### gyosen-park

- Changed paths: `(whole destination record)`.

### shunkaen-bonsai-museum

- Changed paths: `(whole destination record)`.

### shibamata-taishakuten

- Changed paths: `(whole destination record)`.

### mizumoto-park

- Changed paths: `(whole destination record)`.

### tora-san-museum

- Changed paths: `(whole destination record)`.

### yamamoto-tei

- Changed paths: `(whole destination record)`.

### horikiri-irish-garden

- Changed paths: `(whole destination record)`.

### shinagawa-aquarium

- Changed paths: `(whole destination record)`.

### togoshi-ginza

- Changed paths: `(whole destination record)`.

### shinagawa-shrine

- Changed paths: `(whole destination record)`.

### tennozu-isle-waterfront

- Changed paths: `(whole destination record)`.

### shinagawa-historical-museum

- Changed paths: `(whole destination record)`.

### ikegami-honmonji

- Changed paths: `(whole destination record)`.

### haneda-airport-terminal-3-observation-deck

- Changed paths: `(whole destination record)`.

### senzokuike-park

- Changed paths: `(whole destination record)`.

### anamori-inari-shrine

- Changed paths: `(whole destination record)`.

### omori-nori-museum

- Changed paths: `(whole destination record)`.

### nishiarai-daishi

- Changed paths: `(whole destination record)`.

### toneri-park

- Changed paths: `(whole destination record)`.

### adachi-park-of-living-things

- Changed paths: `(whole destination record)`.

### galaxcity

- Changed paths: `(whole destination record)`.

### senju-shrine

- Changed paths: `(whole destination record)`.

### nippori-fabric-town

- Changed paths: `(whole destination record)`.

### arakawa-yuen

- Changed paths: `(whole destination record)`.

### arakawa-nature-park

- Changed paths: `(whole destination record)`.

### shioiri-park

- Changed paths: `(whole destination record)`.

### arakawa-furusato-museum

- Changed paths: `(whole destination record)`.

### asukayama-park

- Changed paths: `(whole destination record)`.

### kyu-furukawa-gardens

- Changed paths: `(whole destination record)`.

### oji-inari-shrine

- Changed paths: `(whole destination record)`.

### paper-museum

- Changed paths: `(whole destination record)`.

### akabane-ichibangai

- Changed paths: `(whole destination record)`.

### tokyo-daibutsu-jorenji

- Changed paths: `(whole destination record)`.

### akatsuka-botanical-garden

- Changed paths: `(whole destination record)`.

### itabashi-art-museum

- Changed paths: `(whole destination record)`.

### itabashi-science-education-museum

- Changed paths: `(whole destination record)`.

### itabashi-tropical-environment-greenhouse-dome

- Changed paths: `(whole destination record)`.

### shakujii-park

- Changed paths: `(whole destination record)`.

### toei-animation-museum

- Changed paths: `(whole destination record)`.

### chihiro-art-museum-tokyo

- Changed paths: `(whole destination record)`.

### hikarigaoka-park

- Changed paths: `(whole destination record)`.

### suginami-animation-museum

- Changed paths: `(whole destination record)`.

### otaguro-park

- Changed paths: `(whole destination record)`.

### koenji-pal-shopping-street

- Changed paths: `(whole destination record)`.

### zenpukuji-park

- Changed paths: `(whole destination record)`.

### asagaya-pearl-center

- Changed paths: `(whole destination record)`.

### kanda-myojin

- Changed paths: `(whole destination record)`.

## 48. Move Hino visitor addresses into the destination catalogue

- Date: 2026-12-19.
- Reason: Review of PR #809 found the five Hino visitor street addresses hard-coded in DestinationAddress.tsx without catalogue provenance. Each record now carries location.address (EN) and location.addressJa (JA), an official source in editorial.sources and editorial.fieldSources.location, and a dated changes entry; record-level checkedAt/reviewedAt/reviewedBy stay at the 2026-08-02 editorial state because only the address was re-verified. The address component reads only destination.location.
- Related PR: [PR #809](https://github.com/anee5h/trip-planner/pull/809) (Open).
- Canonical SHA-256: `9198d859def3` → `14fe9011d982`.
- Revert: no.

- Source (2026-12-19): [https://www.takahatafudoson.or.jp/?page_id=28](https://www.takahatafudoson.or.jp/?page_id=28).
- Source (2026-12-19): [https://www.tokyo-zoo.net/tama/visitor-info/tickets/index.html](https://www.tokyo-zoo.net/tama/visitor-info/tickets/index.html).
- Source (2026-12-19): [https://www.city.hino.lg.jp/shisetsu/bunka/kanko/1015988.html](https://www.city.hino.lg.jp/shisetsu/bunka/kanko/1015988.html).
- Source (2026-12-19): [https://www.city.hino.lg.jp/shisetsu/bunka/shinsengumi/1005887.html](https://www.city.hino.lg.jp/shisetsu/bunka/shinsengumi/1005887.html).
- Source (2026-12-19): [https://www.keio-mogusaen.jp/guide/](https://www.keio-mogusaen.jp/guide/).

### takahata-fudoson

- Changed paths: `editorial.sources`, `editorial.changes`, `editorial.fieldSources.location`, `location`.

### tama-zoological-park

- Changed paths: `editorial.sources`, `editorial.fieldSources.location`, `editorial.changes`, `location`.

### keio-rail-land

- Changed paths: `editorial.sources`, `editorial.changes`, `editorial.fieldSources.location`, `location`.

### hijikata-toshizo-museum

- Changed paths: `editorial.sources`, `editorial.changes`, `editorial.fieldSources.location`, `location`.

### keio-mogusaen

- Changed paths: `editorial.sources`, `editorial.changes`, `editorial.fieldSources.location`, `location`.

## 49. Correct season vectors for Horikiri Iris Garden and Rakuten Mobile Park Miyagi

- Date: 2026-12-19.
- Reason: A read-only audit that asked TypeSafe's Jev model to score seasonal fit from each place's text flagged these two records, and a manual check against sources confirmed the catalogue was wrong. Horikiri Iris Garden scored autumn 9.1 and winter 7.1 although the iris festival peaks in early to mid June, so the vector now peaks in summer with bestMonths [6]. Rakuten Mobile Park Miyagi scored winter 9.1 although professional baseball plays from late March to October with no games from November to January, so winter drops to 2 and bestMonths becomes April to October. Both vectors are marked manual with low confidence because off-season values remain editorial estimates. Only these two records were changed; other Jev flags were left alone as ambiguous or false positives. checkedAt is left at each record's last full check (Horikiri 2026-12-18, Rakuten 2026-08-11) because only the season fields were re-checked, and the source access dates are recorded on the sources.
- Related PR: Jev season-fit corrections (Open).
- Canonical SHA-256: `14fe9011d982` → `351a7035a675`.
- Revert: no.

- Source (2026-12-19): [https://www.gotokyo.org/en/spot/860/](https://www.gotokyo.org/en/spot/860/).
- Source (2026-12-19): [https://watabi.org/en/articles/japan-baseball-guide](https://watabi.org/en/articles/japan-baseball-guide).

### horikiri-irish-garden

- Changed paths: `season.spring`, `season.summer`, `season.autumn`, `season.winter`, `bestMonths`, `bestSeason`, `seasonMetadata.basis`, `editorial.sources`, `editorial.changes`.

### rakuten-mobile-park-miyagi

- Changed paths: `season.spring`, `season.summer`, `season.autumn`, `season.winter`, `bestMonths`, `editorial.sources`, `editorial.changes`, `bestSeason`, `seasonMetadata`.

## 50. KAI-562 — Add 44 city-coverage places in Tokyo wards and Yokohama

- Date: 2026-12-19.
- Reason: Add 44 published places across eight city hubs (Setagaya, Nerima, Ota, Edogawa, Adachi, Itabashi, Suginami and Yokohama) so each exceeds 1.0 place per 100,000 residents, using sourced official/Wikipedia visitor information, licensed Wikimedia Commons images, manual low-confidence planning metadata, refreshed hub featured sights and regenerated outputs.
- Related PR: KAI-562 (Local work).
- Canonical SHA-256: `351a7035a675` → `c3368237f4fe`.
- Revert: no.

- Source (2026-12-19): [https://80000.or.jp/](https://80000.or.jp/).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/%C5%8Cjima_Komatsugawa_Park](https://en.wikipedia.org/wiki/%C5%8Cjima_Komatsugawa_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/%C5%8Csanbashi_Pier](https://en.wikipedia.org/wiki/%C5%8Csanbashi_Pier).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Akatsuka_Park](https://en.wikipedia.org/wiki/Akatsuka_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Harbor_View_Park_(Yokohama)](<https://en.wikipedia.org/wiki/Harbor_View_Park_(Yokohama)>).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kanazawa_Bunko](https://en.wikipedia.org/wiki/Kanazawa_Bunko).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Komazawa_Olympic_Park](https://en.wikipedia.org/wiki/Komazawa_Olympic_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Mitsubishi_Minatomirai_Industrial_Museum](https://en.wikipedia.org/wiki/Mitsubishi_Minatomirai_Industrial_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Musashi-Seki_Park](https://en.wikipedia.org/wiki/Musashi-Seki_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nippon_Maru_Memorial_Park](https://en.wikipedia.org/wiki/Nippon_Maru_Memorial_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nogeyama_Zoo](https://en.wikipedia.org/wiki/Nogeyama_Zoo).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Omori_Shell_Mounds](https://en.wikipedia.org/wiki/Omori_Shell_Mounds).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Sankei-en](https://en.wikipedia.org/wiki/Sankei-en).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Setagaya_Literary_Museum](https://en.wikipedia.org/wiki/Setagaya_Literary_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Shakujii_Castle](https://en.wikipedia.org/wiki/Shakujii_Castle).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tamagawadai_Park](https://en.wikipedia.org/wiki/Tamagawadai_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Anpanman_Children's_Museum_%26_Mall](https://en.wikipedia.org/wiki/Yokohama_Anpanman_Children's_Museum_%26_Mall).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Bay_Bridge](https://en.wikipedia.org/wiki/Yokohama_Bay_Bridge).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_History_Museum](https://en.wikipedia.org/wiki/Yokohama_History_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Museum_of_Art](https://en.wikipedia.org/wiki/Yokohama_Museum_of_Art).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Port_Museum](https://en.wikipedia.org/wiki/Yokohama_Port_Museum).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%97%E3%82%87%E3%81%86%E3%81%B6%E6%B2%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%81%97%E3%82%87%E3%81%86%E3%81%B6%E6%B2%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%99%E3%83%BC%E3%83%AA%E3%83%83%E3%82%AF%E3%83%BB%E3%83%9B%E3%83%BC%E3%83%AB](https://ja.wikipedia.org/wiki/%E3%83%99%E3%83%BC%E3%83%AA%E3%83%83%E3%82%AF%E3%83%BB%E3%83%9B%E3%83%BC%E3%83%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E6%BA%AA%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%89%E6%BA%AA%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E8%8F%B1%E3%81%BF%E3%81%AA%E3%81%A8%E3%81%BF%E3%82%89%E3%81%84%E6%8A%80%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%89%E8%8F%B1%E3%81%BF%E3%81%AA%E3%81%A8%E3%81%BF%E3%82%89%E3%81%84%E6%8A%80%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E5%85%AB%E5%B9%A1%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E5%85%AB%E5%B9%A1%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E6%96%87%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E6%96%87%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%8B%A2%E5%B1%B1%E7%9A%87%E5%A4%A7%E7%A5%9E%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%8B%A2%E5%B1%B1%E7%9A%87%E5%A4%A7%E7%A5%9E%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%85%83%E7%94%BA%E5%95%86%E5%BA%97%E8%A1%97](https://ja.wikipedia.org/wiki/%E5%85%83%E7%94%BA%E5%95%86%E5%BA%97%E8%A1%97).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E5%A4%A7%E6%A9%8B](https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E5%A4%A7%E6%A9%8B).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%9A%E6%91%A9%E5%B7%9D%E5%8F%B0%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%9A%E6%91%A9%E5%B7%9D%E5%8F%B0%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E3%81%95%E3%82%93%E6%A9%8B](https://ja.wikipedia.org/wiki/%E5%A4%A7%E3%81%95%E3%82%93%E6%A9%8B).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B3%B6%E5%B0%8F%E6%9D%BE%E5%B7%9D%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B3%B6%E5%B0%8F%E6%9D%BE%E5%B7%9D%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E8%B2%9D%E5%A1%9A](https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E8%B2%9D%E5%A1%9A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%96%B0%E5%B7%9D%E5%8D%83%E6%9C%AC%E6%A1%9C](https://ja.wikipedia.org/wiki/%E6%96%B0%E5%B7%9D%E5%8D%83%E6%9C%AC%E6%A1%9C).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E4%B8%B8%E3%83%A1%E3%83%A2%E3%83%AA%E3%82%A2%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E4%B8%B8%E3%83%A1%E3%83%A2%E3%83%AA%E3%82%A2%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9C%AC%E7%89%A7%E5%B1%B1%E9%A0%82%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%9C%AC%E7%89%A7%E5%B1%B1%E9%A0%82%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E9%83%BD%E7%AB%8B%E8%B5%A4%E5%A1%9A%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E9%83%BD%E7%AB%8B%E8%B5%A4%E5%A1%9A%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%81%BF%E3%81%AA%E3%81%A8%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%81%BF%E3%81%AA%E3%81%A8%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%82%A2%E3%83%B3%E3%83%91%E3%83%B3%E3%83%9E%E3%83%B3%E3%81%93%E3%81%A9%E3%82%82%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%82%A2%E3%83%B3%E3%83%91%E3%83%B3%E3%83%9E%E3%83%B3%E3%81%93%E3%81%A9%E3%82%82%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%82%B5%E3%82%A4%E3%83%89%E3%83%9E%E3%83%AA%E3%83%BC%E3%83%8A](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%82%B5%E3%82%A4%E3%83%89%E3%83%9E%E3%83%AA%E3%83%BC%E3%83%8A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%83%96%E3%83%AA%E3%83%83%E3%82%B8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%83%96%E3%83%AA%E3%83%83%E3%82%B8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E4%BA%BA%E5%BD%A2%E3%81%AE%E5%AE%B6](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E4%BA%BA%E5%BD%A2%E3%81%AE%E5%AE%B6).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%96%8B%E6%B8%AF%E8%A8%98%E5%BF%B5%E4%BC%9A%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%96%8B%E6%B8%AF%E8%A8%98%E5%BF%B5%E4%BC%9A%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%9B%BB%E4%BF%9D%E5%AD%98%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%9B%BB%E4%BF%9D%E5%AD%98%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%A8%8E%E9%96%A2](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%A8%8E%E9%96%A2).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%AD%A6%E8%94%B5%E9%96%A2%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%AD%A6%E8%94%B5%E9%96%A2%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%A0%E4%B8%8A%E6%A2%85%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B1%A0%E4%B8%8A%E6%A2%85%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%BD%E8%BB%8A%E9%81%93](https://ja.wikipedia.org/wiki/%E6%B1%BD%E8%BB%8A%E9%81%93).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B8%AF%E3%81%AE%E8%A6%8B%E3%81%88%E3%82%8B%E4%B8%98%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B8%AF%E3%81%AE%E8%A6%8B%E3%81%88%E3%82%8B%E4%B8%98%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9F%B3%E7%A5%9E%E4%BA%95%E5%9F%8E](https://ja.wikipedia.org/wiki/%E7%9F%B3%E7%A5%9E%E4%BA%95%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%AF%A0%E5%B4%8E%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%AF%A0%E5%B4%8E%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%B7%B4%E9%A6%AC%E5%8C%BA%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%B7%B4%E9%A6%AC%E5%8C%BA%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%87%A8%E6%B8%AF%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E8%87%A8%E6%B8%AF%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%98%86%E8%8A%B1%E6%81%92%E6%98%A5%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%98%86%E8%8A%B1%E6%81%92%E6%98%A5%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B6%B3%E7%AB%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%B6%B3%E7%AB%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%87%8E%E6%AF%9B%E5%B1%B1%E5%8B%95%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%87%8E%E6%AF%9B%E5%B1%B1%E5%8B%95%E7%89%A9%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%87%91%E6%B2%A2%E6%96%87%E5%BA%AB](https://ja.wikipedia.org/wiki/%E9%87%91%E6%B2%A2%E6%96%87%E5%BA%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%A7%92%E6%B2%A2%E3%82%AA%E3%83%AA%E3%83%B3%E3%83%94%E3%83%83%E3%82%AF%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%A7%92%E6%B2%A2%E3%82%AA%E3%83%AA%E3%83%B3%E3%83%94%E3%83%83%E3%82%AF%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://osanbashi.jp/](https://osanbashi.jp/).
- Source (2026-12-19): [https://sancho-yokohamaueki.com/](https://sancho-yokohamaueki.com/).
- Source (2026-12-19): [https://tokyo-eastpark.com/ohjima/](https://tokyo-eastpark.com/ohjima/).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/](https://www.city.adachi.tokyo.jp/).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/hakubutsukan/index.html](https://www.city.adachi.tokyo.jp/hakubutsukan/index.html).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/t-iji/shisetsu/koen/010.html](https://www.city.adachi.tokyo.jp/t-iji/shisetsu/koen/010.html).
- Source (2026-12-19): [https://www.city.edogawa.tokyo.jp/](https://www.city.edogawa.tokyo.jp/).
- Source (2026-12-19): [https://www.city.itabashi.tokyo.jp/kyodoshiryokan/](https://www.city.itabashi.tokyo.jp/kyodoshiryokan/).
- Source (2026-12-19): [https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/fukei/nerima_park/kunai/omonakoen/musashiseki.html](https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/fukei/nerima_park/kunai/omonakoen/musashiseki.html).
- Source (2026-12-19): [https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/bunkazai/b007.html](https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/bunkazai/b007.html).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/](https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/shisetsu/park/ikegamibaien.html](https://www.city.ota.tokyo.jp/shisetsu/park/ikegamibaien.html).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/shisetsu/park/tamagawadai.html](https://www.city.ota.tokyo.jp/shisetsu/park/tamagawadai.html).
- Source (2026-12-19): [https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html](https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html).
- Source (2026-12-19): [https://www.city.suginami.tokyo.jp/histmus/](https://www.city.suginami.tokyo.jp/histmus/).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/](https://www.city.yokohama.lg.jp/).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen007.html](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen007.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen012.html](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen012.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/naka/madoguchi-shisetsu/riyoshisetsu/kaikokinenkaikan/](https://www.city.yokohama.lg.jp/naka/madoguchi-shisetsu/riyoshisetsu/kaikokinenkaikan/).
- Source (2026-12-19): [https://www.customs.go.jp/yokohama/](https://www.customs.go.jp/yokohama/).
- Source (2026-12-19): [https://www.doll-museum.jp/](https://www.doll-museum.jp/).
- Source (2026-12-19): [https://www.gotokyo.org/en/destinations/kanagawa/index.html](https://www.gotokyo.org/en/destinations/kanagawa/index.html).
- Source (2026-12-19): [https://www.gotokyo.org/en/destinations/tokyo/index.html](https://www.gotokyo.org/en/destinations/tokyo/index.html).
- Source (2026-12-19): [https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/](https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/).
- Source (2026-12-19): [https://www.iseyama.jp/](https://www.iseyama.jp/).
- Source (2026-12-19): [https://www.mhi.com/expertise/museum/minatomirai](https://www.mhi.com/expertise/museum/minatomirai).
- Source (2026-12-19): [https://www.motomachi.or.jp/](https://www.motomachi.or.jp/).
- Source (2026-12-19): [https://www.neribun.or.jp/eng/museum.html](https://www.neribun.or.jp/eng/museum.html).
- Source (2026-12-19): [https://www.nippon-maru.or.jp/](https://www.nippon-maru.or.jp/).
- Source (2026-12-19): [https://www.nippon-maru.or.jp/port-museum/](https://www.nippon-maru.or.jp/port-museum/).
- Source (2026-12-19): [https://www.pacifico.co.jp/english/floorguide/outdoor/tabid/513/Default.aspx](https://www.pacifico.co.jp/english/floorguide/outdoor/tabid/513/Default.aspx).
- Source (2026-12-19): [https://www.pen-kanagawa.ed.jp/kanazawabunko/kanazawa.htm](https://www.pen-kanagawa.ed.jp/kanazawabunko/kanazawa.htm).
- Source (2026-12-19): [https://www.rekihaku.city.yokohama.jp/](https://www.rekihaku.city.yokohama.jp/).
- Source (2026-12-19): [https://www.sankeien.or.jp/](https://www.sankeien.or.jp/).
- Source (2026-12-19): [https://www.setabun.or.jp/](https://www.setabun.or.jp/).
- Source (2026-12-19): [https://www.shiden.yokohama/](https://www.shiden.yokohama/).
- Source (2026-12-19): [https://www.shutoko.jp/fun/lightup/baybridge/](https://www.shutoko.jp/fun/lightup/baybridge/).
- Source (2026-12-19): [https://www.tef.or.jp/kopgp/](https://www.tef.or.jp/kopgp/).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index005.html](https://www.tokyo-park.or.jp/park/format/index005.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index007.html](https://www.tokyo-park.or.jp/park/format/index007.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index025.html](https://www.tokyo-park.or.jp/park/format/index025.html).
- Source (2026-12-19): [https://www.yokohama-anpanman.jp/](https://www.yokohama-anpanman.jp/).
- Source (2026-12-19): [https://yokohama.art.museum/](https://yokohama.art.museum/).

### adachi-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### edogawa-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### itabashi-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### nerima-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### ota-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### setagaya-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### suginami-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### yokohama-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### komazawa-olympic-park

- Changed paths: `(whole destination record)`.

### roka-koshun-en-garden

- Changed paths: `(whole destination record)`.

### setagaya-literary-museum

- Changed paths: `(whole destination record)`.

### tamagawadai-park

- Changed paths: `(whole destination record)`.

### setagaya-hachimangu-shrine

- Changed paths: `(whole destination record)`.

### nerima-art-museum

- Changed paths: `(whole destination record)`.

### shakujii-castle

- Changed paths: `(whole destination record)`.

### musashiseki-park

- Changed paths: `(whole destination record)`.

### ota-city-local-history-museum

- Changed paths: `(whole destination record)`.

### omori-shell-mounds

- Changed paths: `(whole destination record)`.

### ikegami-ume-garden

- Changed paths: `(whole destination record)`.

### ojima-komatsugawa-park

- Changed paths: `(whole destination record)`.

### shinozaki-park

- Changed paths: `(whole destination record)`.

### shinkawa-senbonzakura

- Changed paths: `(whole destination record)`.

### adachi-city-local-history-museum

- Changed paths: `(whole destination record)`.

### senju-ohashi-bridge

- Changed paths: `(whole destination record)`.

### shobunuma-park

- Changed paths: `(whole destination record)`.

### itabashi-city-historical-museum

- Changed paths: `(whole destination record)`.

### akatsuka-park

- Changed paths: `(whole destination record)`.

### suginami-city-local-history-museum

- Changed paths: `(whole destination record)`.

### sankeien-garden

- Changed paths: `(whole destination record)`.

### yokohama-museum-of-art

- Changed paths: `(whole destination record)`.

### osanbashi-terminal

- Changed paths: `(whole destination record)`.

### yokohama-park

- Changed paths: `(whole destination record)`.

### harbor-view-park

- Changed paths: `(whole destination record)`.

### motomachi-shopping-street

- Changed paths: `(whole destination record)`.

### berrick-hall

- Changed paths: `(whole destination record)`.

### yokohama-tram-museum

- Changed paths: `(whole destination record)`.

### yokohama-history-museum

- Changed paths: `(whole destination record)`.

### nippon-maru-memorial-park

- Changed paths: `(whole destination record)`.

### yokohama-port-museum

- Changed paths: `(whole destination record)`.

### yokohama-anpanman-children-s-museum

- Changed paths: `(whole destination record)`.

### mitsubishi-minatomirai-industrial-museum

- Changed paths: `(whole destination record)`.

### nogeyama-zoo

- Changed paths: `(whole destination record)`.

### iseyama-kotaijingu

- Changed paths: `(whole destination record)`.

### kanazawa-bunko

- Changed paths: `(whole destination record)`.

### honmoku-sancho-park

- Changed paths: `(whole destination record)`.

### yokohama-doll-museum

- Changed paths: `(whole destination record)`.

### yokohama-customs-museum

- Changed paths: `(whole destination record)`.

### yokohama-port-opening-memorial-hall

- Changed paths: `(whole destination record)`.

### kishamichi-promenade

- Changed paths: `(whole destination record)`.

### rinko-park

- Changed paths: `(whole destination record)`.

### yokohama-bay-bridge

- Changed paths: `(whole destination record)`.

### yokohama-bay-side-marina

- Changed paths: `(whole destination record)`.

## 51. Remove hash-era template season vectors from 94 in_review records (batch 1)

- Date: 2026-12-19.
- Reason: These 94 in_review records carried fractional season values with no seasonMetadata and the default bestMonths, the signature of the hash-era template that season-model-v1 was meant to neutralize. They had no source, and a Jev season-fit audit showed they disagree with place text. Their season, bestMonths and bestSeason are removed and seasonMetadata is set to method unknown, so ranking treats season as neutral and the Explore season filter lists them as season unknown. The remaining 132 template records (published and verified) are left for later batches.
- Related PR: [PR #810](https://github.com/anee5h/trip-planner/pull/810) (Open).
- Canonical SHA-256: `c3368237f4fe` → `a931730a0052`.
- Revert: no.

- Sources: none.

### akita-museum-of-art

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### aoba-castle-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### asamushi-onsen

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### awa-odori-kaikan

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### bank-of-iwate-red-brick

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### bansuiso-matsuyama

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### bizan-ropeway-tokushima

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### botchan-train-matsuyama

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### chikurin-ji-kochi

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### dogo-haikara-dori

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### dogo-onsen-annex-asuka-no-yu

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### ehime-art-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### entsuin

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### former-hokkaido-government-office

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### fujita-memorial-garden

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### fukushima-prefectural-museum-of-art

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### fukuurajima

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### godaido

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### harimaya-bridge-kochi

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### hirome-market-kochi

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### hirosaki-neputa-mura

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### hokkaido-jingu

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### hokkaido-museum-of-modern-art

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### honmaru-palace

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### iizaka-onsen

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### ishite-ji-ehime

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### iwate-park-morioka-castle-ruins

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### jozenji-dori

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kabushima-shrine

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### kaminoyama-castle-town

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### kanrantei

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### katsurahama-beach

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### kitakata-kura-district

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### koiwai-farm

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### makino-botanical-garden

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### marugame-uchiwa-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### maruyama-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### matsushima-bay-cruise

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### morioka-handiworks-square

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### motsu-ji

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### mount-hakkoda-ropeway

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### mount-moiwa

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### mount-tsurugi-miyoshi

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### nagoya-city-art-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nagoya-city-science-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nakazu-banshoen-marugame

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### naruto-german-house

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### nijo-market

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### oboke-koboke-gorge

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### ochiai-folk-village

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### odori-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### oga-namahage-kan

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### osaki-hachimangu

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### oshima

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### osu-kannon

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### osu-shopping-district

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### ritsurin-garden

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### ryozen-ji-naruto

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### saigyo-modoshi-no-matsu

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### saisho-in

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### sakamoto-ryoma-memorial-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### sapporo-beer-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sapporo-clock-tower

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sapporo-tv-tower

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sazae-do

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### scmaglev-and-railway-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sendai-asaichi-morning-market

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sendai-city-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sendai-daikannon

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### sendai-ichibancho

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### sendai-mediatheque

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sendai-umino-mori-aquarium

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sendai-yagiyama-zoo

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### shikoku-mura

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### susukino

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### takamatsu-art-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### takamatsu-castle-tamamo

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### takkoku-no-iwa

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### tanukikoji-shopping-street

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tatehana-wharf-morning-market

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### tenshaen-garden-uwajima

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### tokugawa-art-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tokugawa-garden

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tokushima-modern-art-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### toyota-commemorative-museum-of-industry-and-technology

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### uwajima-date-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### uzu-no-michi-naruto

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### uzushio-cruise-naruto

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### warei-taisha-shrine

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### yamagata-bunshokan

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### yashima-takamatsu

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### yuzuki-castle-ruins-matsuyama

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### zuigan-ji

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### zuihoden

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

## 52. Remove hash-era template season vectors from 129 published records (batch 2)

- Date: 2026-12-19.
- Reason: These 129 published records carried fractional season values with no seasonMetadata and the default bestMonths, the signature of the hash-era template that season-model-v1 was meant to neutralize. They had no source, and a Jev season-fit audit showed many contradict the place text (for example summer 9+ for hot-season outdoor sites). Their season, bestMonths and bestSeason are removed and seasonMetadata is set to method unknown, so ranking treats season as neutral and the Explore season filter lists them as season unknown. The 3 verified template records are left for the last batch.
- Related PR: [PR #811](https://github.com/anee5h/trip-planner/pull/811) (Open).
- Canonical SHA-256: `a931730a0052` → `8c424ed141ba`.
- Revert: no.

- Sources: none.

### ameya-yokocho

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### canal-city-hakata

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### chiba-city-folk-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### chiba-city-museum-of-art

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### chiba-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### chiba-port-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### chiba-shrine

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### chiba-zoological-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### dotonbori

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### engakuji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### enoshima-aquarium

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### enoshima-iwaya-caves

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### enoshima-sea-candle

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### enoshima-shrine

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### fujiko-f-fujio-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### fukuoka-art-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### fukuoka-castle-ruins

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### fukuoka-tower

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### fukuoka-yatai

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### fushimi-inari-taisha

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### ginkaku-ji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### golden-gai

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### gotoku-ji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### hachioji-castle-tokyo

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### hakata-machiya-folk-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### hasedera

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### heian-jingu

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### hokokuji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### ikuta-ryokuchi

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### inage-seaside-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### inamuragasaki

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### iwatsuki-ningyo-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### jochi-ji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kabukicho

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kamakurakokomae-station

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kanayama-shrine

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kashiya-yokocho

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kasori-shell-mounds

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### katori-jingu

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kawagoe-festival-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kawagoe-hikawa-shrine

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kawasaki-daishi

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kennin-ji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kinkaku-ji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kita-in

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kitano-ijinkan

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kobe-animal-kingdom

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kobe-harborland

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kobe-maritime-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kobe-port-tower

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### komachi-street

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kotoku-in-great-buddha

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kuromon-market

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kushida-shrine

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kyoto-imperial-palace

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kyoto-international-manga-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kyoto-national-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### kyoto-railway-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### lazona-kawasaki-plaza

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### maizuru-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### makuhari-seaside-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### matsushima-town

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### meriken-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### miraikan

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### musashi-ichinomiya-hikawa-shrine

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### museum-of-aeronautical-sciences

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nakasu

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nankinmachi-chinatown

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nanzen-ji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### narita-airport-observation-decks

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### naritasan-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### national-museum-of-nature-and-science

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nihon-minka-en

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nikko-toshogu-shrine-tochigi

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### ninna-ji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nishiki-market

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nunobiki-falls

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nunobiki-herb-gardens

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### nunobiki-ropeway

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### ohori-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### omiya-bonsai-art-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### omiya-bonsai-village

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### omiya-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### omoide-yokocho

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### osaka-aquarium-kaiyukan

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### osaka-castle-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### osaka-museum-of-housing-and-living

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### osaka-station-city

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### philosopher-s-walk

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### renkeiji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### ryoan-ji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### saitama-shintoshin

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### saitama-stadium-2002

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### saitama-super-arena

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### samuel-cocking-garden

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sanjusangen-do

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sasuke-inari-shrine

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### shingashi-river

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### shinjuku-gyo-en

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### shinsaibashi

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### shinsekai

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### shinsho-ji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### shonan-kaigan-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sunshine-aquarium

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### sunshine-city

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### taisho-roman-street

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tama-zoological-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### taro-okamoto-museum-of-art

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tempozan-ferris-wheel

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tenjin

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tennoji-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### the-museum-of-modern-art-saitama

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### the-national-museum-of-art-osaka

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tochoji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### toki-no-kane

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tokyo-national-museum

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### toyosu-market

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tsujido-seaside-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tsurugaoka-hachimangu

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### tsutenkaku

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### ueno-park

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### ueno-zoo

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### umeda-sky-building

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### universal-studios-japan

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### yanaka

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### yasaka-shrine

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### yokohama-zoorasia

- Changed paths: `season`, `bestMonths`, `bestSeason`, `seasonMetadata`.

### yugyo-ji

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

### zeniarai-benten

- Changed paths: `season`, `bestMonths`, `seasonMetadata`.

## 53. KAI-563 — Add 42 city-coverage places in Kanagawa, Saitama, Ibaraki and Tochigi

- Date: 2026-12-19.
- Reason: Add 42 published places across ten city hubs (Chigasaki, Yokosuka, Odawara, Sagamihara, Kawasaki, Kawaguchi, Tokorozawa, Saitama, Tsukuba and Utsunomiya) so each exceeds 1.0 place per 100,000 residents, using official/municipal visitor information, licensed Wikimedia Commons images, manual low-confidence planning metadata, refreshed hub featured sights and regenerated outputs. Review fixes also remove manufactured rating vectors from all 86 places added on 2026-12-19 (ratings are now explicitly absent/unavailable) and replace the offshore Eboshi-iwa reef with the land-based Chigasaki City Museum.
- Related PR: KAI-563 (Local work).
- Canonical SHA-256: `8c424ed141ba` → `70d0f3a7bb0e`.
- Revert: no.

- Source (2026-12-19): [https://80000.or.jp/](https://80000.or.jp/).
- Source (2026-12-19): [https://dobuita-st.com/](https://dobuita-st.com/).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/%C5%8Cjima_Komatsugawa_Park](https://en.wikipedia.org/wiki/%C5%8Cjima_Komatsugawa_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/%C5%8Csanbashi_Pier](https://en.wikipedia.org/wiki/%C5%8Csanbashi_Pier).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Akatsuka_Park](https://en.wikipedia.org/wiki/Akatsuka_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Harbor_View_Park_(Yokohama)](<https://en.wikipedia.org/wiki/Harbor_View_Park_(Yokohama)>).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kanagawa_Prefectural_Museum_of_Natural_History](https://en.wikipedia.org/wiki/Kanagawa_Prefectural_Museum_of_Natural_History).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kanazawa_Bunko](https://en.wikipedia.org/wiki/Kanazawa_Bunko).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kawaguchi_Green_Center](https://en.wikipedia.org/wiki/Kawaguchi_Green_Center).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kawasaki_Racecourse](https://en.wikipedia.org/wiki/Kawasaki_Racecourse).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Komazawa_Olympic_Park](https://en.wikipedia.org/wiki/Komazawa_Olympic_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Lake_Sagami_Pleasure_Forest](https://en.wikipedia.org/wiki/Lake_Sagami_Pleasure_Forest).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Mikasa_Park](https://en.wikipedia.org/wiki/Mikasa_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Mitsubishi_Minatomirai_Industrial_Museum](https://en.wikipedia.org/wiki/Mitsubishi_Minatomirai_Industrial_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Musashi-Seki_Park](https://en.wikipedia.org/wiki/Musashi-Seki_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Muza_Kawasaki_Symphony_Hall](https://en.wikipedia.org/wiki/Muza_Kawasaki_Symphony_Hall).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nippon_Maru_Memorial_Park](https://en.wikipedia.org/wiki/Nippon_Maru_Memorial_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nogeyama_Zoo](https://en.wikipedia.org/wiki/Nogeyama_Zoo).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Omori_Shell_Mounds](https://en.wikipedia.org/wiki/Omori_Shell_Mounds).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Saitama_Prefectural_Museum_of_History_and_Folklore](https://en.wikipedia.org/wiki/Saitama_Prefectural_Museum_of_History_and_Folklore).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Sankei-en](https://en.wikipedia.org/wiki/Sankei-en).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Setagaya_Literary_Museum](https://en.wikipedia.org/wiki/Setagaya_Literary_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Shakujii_Castle](https://en.wikipedia.org/wiki/Shakujii_Castle).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tamagawadai_Park](https://en.wikipedia.org/wiki/Tamagawadai_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tochigi_Prefectural_Museum](https://en.wikipedia.org/wiki/Tochigi_Prefectural_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tokorozawa_Aviation_Museum](https://en.wikipedia.org/wiki/Tokorozawa_Aviation_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tokorozawa_Sakura_Town](https://en.wikipedia.org/wiki/Tokorozawa_Sakura_Town).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tokorozawa_Shinmei_Shrine](https://en.wikipedia.org/wiki/Tokorozawa_Shinmei_Shrine).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tsukuba_Space_Center](https://en.wikipedia.org/wiki/Tsukuba_Space_Center).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Uvance_Todoroki_Stadium_by_Fujitsu](https://en.wikipedia.org/wiki/Uvance_Todoroki_Stadium_by_Fujitsu).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Anpanman_Children's_Museum_%26_Mall](https://en.wikipedia.org/wiki/Yokohama_Anpanman_Children's_Museum_%26_Mall).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Bay_Bridge](https://en.wikipedia.org/wiki/Yokohama_Bay_Bridge).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_History_Museum](https://en.wikipedia.org/wiki/Yokohama_History_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Museum_of_Art](https://en.wikipedia.org/wiki/Yokohama_Museum_of_Art).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Port_Museum](https://en.wikipedia.org/wiki/Yokohama_Port_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokosuka_Museum_of_Art](https://en.wikipedia.org/wiki/Yokosuka_Museum_of_Art).
- Source (2026-12-19): [https://greencenter.1110city.com](https://greencenter.1110city.com).
- Source (2026-12-19): [https://hatimanyama.jp/](https://hatimanyama.jp/).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%8B%E3%82%8F%E3%81%95%E3%81%8D%E5%AE%99%E3%81%A8%E7%B7%91%E3%81%AE%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%81%8B%E3%82%8F%E3%81%95%E3%81%8D%E5%AE%99%E3%81%A8%E7%B7%91%E3%81%AE%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%8C%E3%81%BF%E6%B9%96MORI_MORI](https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%8C%E3%81%BF%E6%B9%96MORI_MORI).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%97%E3%82%87%E3%81%86%E3%81%B6%E6%B2%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%81%97%E3%82%87%E3%81%86%E3%81%B6%E6%B2%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%A4%E3%81%8F%E3%81%B0%E3%82%A8%E3%82%AD%E3%82%B9%E3%83%9D%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E3%81%A4%E3%81%8F%E3%81%B0%E3%82%A8%E3%82%AD%E3%82%B9%E3%83%9D%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%A8%E3%81%93%E3%82%8D%E3%81%96%E3%82%8F%E3%82%B5%E3%82%AF%E3%83%A9%E3%82%BF%E3%82%A6%E3%83%B3](https://ja.wikipedia.org/wiki/%E3%81%A8%E3%81%93%E3%82%8D%E3%81%96%E3%82%8F%E3%82%B5%E3%82%AF%E3%83%A9%E3%82%BF%E3%82%A6%E3%83%B3).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%A9%E3%81%B6%E6%9D%BF%E9%80%9A%E3%82%8A](https://ja.wikipedia.org/wiki/%E3%81%A9%E3%81%B6%E6%9D%BF%E9%80%9A%E3%82%8A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%A5%E3%83%9D%E3%83%BB%E3%83%A9](https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%A5%E3%83%9D%E3%83%BB%E3%83%A9).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%B5%E3%82%B6%E3%83%B3%E3%83%93%E3%83%BC%E3%83%81%E3%81%A1%E3%81%8C%E3%81%95%E3%81%8D](https://ja.wikipedia.org/wiki/%E3%82%B5%E3%82%B6%E3%83%B3%E3%83%93%E3%83%BC%E3%83%81%E3%81%A1%E3%81%8C%E3%81%95%E3%81%8D).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%99%E3%83%BC%E3%83%AA%E3%83%83%E3%82%AF%E3%83%BB%E3%83%9B%E3%83%BC%E3%83%AB](https://ja.wikipedia.org/wiki/%E3%83%99%E3%83%BC%E3%83%AA%E3%83%83%E3%82%AF%E3%83%BB%E3%83%9B%E3%83%BC%E3%83%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B6%E5%B7%9D%E5%B4%8E%E3%82%B7%E3%83%B3%E3%83%95%E3%82%A9%E3%83%8B%E3%83%BC%E3%83%9B%E3%83%BC%E3%83%AB](https://ja.wikipedia.org/wiki/%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B6%E5%B7%9D%E5%B4%8E%E3%82%B7%E3%83%B3%E3%83%95%E3%82%A9%E3%83%8B%E3%83%BC%E3%83%9B%E3%83%BC%E3%83%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%B4%E3%82%A7%E3%83%AB%E3%83%8B%E3%83%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%83%B4%E3%82%A7%E3%83%AB%E3%83%8B%E3%83%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E6%BA%AA%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%89%E6%BA%AA%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E7%AC%A0%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%89%E7%AC%A0%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E8%8F%B1%E3%81%BF%E3%81%AA%E3%81%A8%E3%81%BF%E3%82%89%E3%81%84%E6%8A%80%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%89%E8%8F%B1%E3%81%BF%E3%81%AA%E3%81%A8%E3%81%BF%E3%82%89%E3%81%84%E6%8A%80%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E5%85%AB%E5%B9%A1%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E5%85%AB%E5%B9%A1%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E6%96%87%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E6%96%87%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%BA%8C%E3%83%B6%E9%A0%98%E7%94%A8%E6%B0%B4](https://ja.wikipedia.org/wiki/%E4%BA%8C%E3%83%B6%E9%A0%98%E7%94%A8%E6%B0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%8B%A2%E5%B1%B1%E7%9A%87%E5%A4%A7%E7%A5%9E%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%8B%A2%E5%B1%B1%E7%9A%87%E5%A4%A7%E7%A5%9E%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%85%83%E7%94%BA%E5%95%86%E5%BA%97%E8%A1%97](https://ja.wikipedia.org/wiki/%E5%85%83%E7%94%BA%E5%95%86%E5%BA%97%E8%A1%97).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%85%AB%E5%B9%A1%E5%B1%B1%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%85%AB%E5%B9%A1%E5%B1%B1%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E5%A4%A7%E6%A9%8B](https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E5%A4%A7%E6%A9%8B).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%9F%BC%E7%8E%89%E7%9C%8C%E7%AB%8B%E6%AD%B4%E5%8F%B2%E3%81%A8%E6%B0%91%E4%BF%97%E3%81%AE%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%9F%BC%E7%8E%89%E7%9C%8C%E7%AB%8B%E6%AD%B4%E5%8F%B2%E3%81%A8%E6%B0%91%E4%BF%97%E3%81%AE%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%9A%E6%91%A9%E5%B7%9D%E5%8F%B0%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%9A%E6%91%A9%E5%B7%9D%E5%8F%B0%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A2%E8%A6%8B%E3%83%B6%E5%B4%8E%E5%8B%95%E7%89%A9%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A2%E8%A6%8B%E3%83%B6%E5%B4%8E%E5%8B%95%E7%89%A9%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E3%81%95%E3%82%93%E6%A9%8B](https://ja.wikipedia.org/wiki/%E5%A4%A7%E3%81%95%E3%82%93%E6%A9%8B).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B3%B6%E5%B0%8F%E6%9D%BE%E5%B7%9D%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B3%B6%E5%B0%8F%E6%9D%BE%E5%B7%9D%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E8%B2%9D%E5%A1%9A](https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E8%B2%9D%E5%A1%9A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E5%9F%8E%E5%9D%80%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E5%9F%8E%E5%9D%80%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%AE%AE%E3%83%B6%E7%80%AC%E6%B9%96](https://ja.wikipedia.org/wiki/%E5%AE%AE%E3%83%B6%E7%80%AC%E6%B9%96).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B2%A9%E6%A7%BB%E5%9F%8E](https://ja.wikipedia.org/wiki/%E5%B2%A9%E6%A7%BB%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E3%82%AA%E3%83%BC%E3%83%88%E3%83%AC%E3%83%BC%E3%82%B9%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E3%82%AA%E3%83%BC%E3%83%88%E3%83%AC%E3%83%BC%E3%82%B9%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E3%82%B0%E3%83%AA%E3%83%BC%E3%83%B3%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E3%82%B0%E3%83%AA%E3%83%BC%E3%83%B3%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E7%A5%9E%E7%A4%BE_(%E5%B7%9D%E5%8F%A3%E5%B8%82)](<https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E7%A5%9E%E7%A4%BE_(%E5%B7%9D%E5%8F%A3%E5%B8%82)>).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E3%83%9E%E3%83%AA%E3%82%A8%E3%83%B3](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E3%83%9E%E3%83%AA%E3%82%A8%E3%83%B3).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E5%B8%82%E3%82%A2%E3%83%BC%E3%83%88%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E5%B8%82%E3%82%A2%E3%83%BC%E3%83%88%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E7%AB%B6%E9%A6%AC%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E7%AB%B6%E9%A6%AC%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%BD%A9%E3%81%AE%E5%9B%BD%E3%81%95%E3%81%84%E3%81%9F%E3%81%BE%E8%8A%B8%E8%A1%93%E5%8A%87%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%BD%A9%E3%81%AE%E5%9B%BD%E3%81%95%E3%81%84%E3%81%9F%E3%81%BE%E8%8A%B8%E8%A1%93%E5%8A%87%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%89%80%E6%B2%A2%E8%88%AA%E7%A9%BA%E7%99%BA%E7%A5%A5%E8%A8%98%E5%BF%B5%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%89%80%E6%B2%A2%E8%88%AA%E7%A9%BA%E7%99%BA%E7%A5%A5%E8%A8%98%E5%BF%B5%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%89%80%E6%BE%A4%E7%A5%9E%E6%98%8E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E6%89%80%E6%BE%A4%E7%A5%9E%E6%98%8E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%96%B0%E5%B7%9D%E5%8D%83%E6%9C%AC%E6%A1%9C](https://ja.wikipedia.org/wiki/%E6%96%B0%E5%B7%9D%E5%8D%83%E6%9C%AC%E6%A1%9C).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E4%B8%B8%E3%83%A1%E3%83%A2%E3%83%AA%E3%82%A2%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E4%B8%B8%E3%83%A1%E3%83%A2%E3%83%AA%E3%82%A2%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9C%AC%E7%89%A7%E5%B1%B1%E9%A0%82%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%9C%AC%E7%89%A7%E5%B1%B1%E9%A0%82%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E9%83%BD%E7%AB%8B%E8%B5%A4%E5%A1%9A%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E9%83%BD%E7%AB%8B%E8%B5%A4%E5%A1%9A%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A0%83%E6%9C%A8%E7%9C%8C%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A0%83%E6%9C%A8%E7%9C%8C%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%81%BF%E3%81%AA%E3%81%A8%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%81%BF%E3%81%AA%E3%81%A8%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%82%A2%E3%83%B3%E3%83%91%E3%83%B3%E3%83%9E%E3%83%B3%E3%81%93%E3%81%A9%E3%82%82%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%82%A2%E3%83%B3%E3%83%91%E3%83%B3%E3%83%9E%E3%83%B3%E3%81%93%E3%81%A9%E3%82%82%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%82%B5%E3%82%A4%E3%83%89%E3%83%9E%E3%83%AA%E3%83%BC%E3%83%8A](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%82%B5%E3%82%A4%E3%83%89%E3%83%9E%E3%83%AA%E3%83%BC%E3%83%8A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%83%96%E3%83%AA%E3%83%83%E3%82%B8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%83%96%E3%83%AA%E3%83%83%E3%82%B8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E4%BA%BA%E5%BD%A2%E3%81%AE%E5%AE%B6](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E4%BA%BA%E5%BD%A2%E3%81%AE%E5%AE%B6).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%96%8B%E6%B8%AF%E8%A8%98%E5%BF%B5%E4%BC%9A%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%96%8B%E6%B8%AF%E8%A8%98%E5%BF%B5%E4%BC%9A%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%9B%BB%E4%BF%9D%E5%AD%98%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%9B%BB%E4%BF%9D%E5%AD%98%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%A8%8E%E9%96%A2](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%A8%8E%E9%96%A2).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E9%A0%88%E8%B3%80%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E9%A0%88%E8%B3%80%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%AD%A6%E8%94%B5%E9%96%A2%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%AD%A6%E8%94%B5%E9%96%A2%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B0%B7%E5%B7%9D%E7%A5%9E%E7%A4%BE_(%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82)](<https://ja.wikipedia.org/wiki/%E6%B0%B7%E5%B7%9D%E7%A5%9E%E7%A4%BE_(%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82)>).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%A0%E4%B8%8A%E6%A2%85%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B1%A0%E4%B8%8A%E6%A2%85%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%BD%E8%BB%8A%E9%81%93](https://ja.wikipedia.org/wiki/%E6%B1%BD%E8%BB%8A%E9%81%93).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B4%A5%E4%B9%85%E4%BA%95%E5%9F%8E](https://ja.wikipedia.org/wiki/%E6%B4%A5%E4%B9%85%E4%BA%95%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B8%AF%E3%81%AE%E8%A6%8B%E3%81%88%E3%82%8B%E4%B8%98%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B8%AF%E3%81%AE%E8%A6%8B%E3%81%88%E3%82%8B%E4%B8%98%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E9%BA%BB%E6%BA%9D%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E9%BA%BB%E6%BA%9D%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9F%B3%E7%A5%9E%E4%BA%95%E5%9F%8E](https://ja.wikipedia.org/wiki/%E7%9F%B3%E7%A5%9E%E4%BA%95%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%94%9F%E5%91%BD%E3%81%AE%E6%98%9F%E3%83%BB%E5%9C%B0%E7%90%83%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%94%9F%E5%91%BD%E3%81%AE%E6%98%9F%E3%83%BB%E5%9C%B0%E7%90%83%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%AD%89%E3%80%85%E5%8A%9B%E9%99%B8%E4%B8%8A%E7%AB%B6%E6%8A%80%E5%A0%B4](https://ja.wikipedia.org/wiki/%E7%AD%89%E3%80%85%E5%8A%9B%E9%99%B8%E4%B8%8A%E7%AB%B6%E6%8A%80%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%AD%91%E6%B3%A2%E5%AE%87%E5%AE%99%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E7%AD%91%E6%B3%A2%E5%AE%87%E5%AE%99%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%AF%A0%E5%B4%8E%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%AF%A0%E5%B4%8E%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%B7%B4%E9%A6%AC%E5%8C%BA%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%B7%B4%E9%A6%AC%E5%8C%BA%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%87%A8%E6%B8%AF%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E8%87%A8%E6%B8%AF%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%98%86%E8%8A%B1%E6%81%92%E6%98%A5%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%98%86%E8%8A%B1%E6%81%92%E6%98%A5%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%A5%BF%E6%AD%A6%E5%9C%92%E3%82%86%E3%81%86%E3%81%88%E3%82%93%E3%81%A1](https://ja.wikipedia.org/wiki/%E8%A5%BF%E6%AD%A6%E5%9C%92%E3%82%86%E3%81%86%E3%81%88%E3%82%93%E3%81%A1).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%A6%8B%E6%B2%BC%E9%80%9A%E8%88%B9%E5%A0%80](https://ja.wikipedia.org/wiki/%E8%A6%8B%E6%B2%BC%E9%80%9A%E8%88%B9%E5%A0%80).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B5%A4%E5%B1%B1%E5%9F%8E](https://ja.wikipedia.org/wiki/%E8%B5%A4%E5%B1%B1%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B6%B3%E7%AB%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%B6%B3%E7%AB%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%87%8E%E6%AF%9B%E5%B1%B1%E5%8B%95%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%87%8E%E6%AF%9B%E5%B1%B1%E5%8B%95%E7%89%A9%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%87%91%E6%B2%A2%E6%96%87%E5%BA%AB](https://ja.wikipedia.org/wiki/%E9%87%91%E6%B2%A2%E6%96%87%E5%BA%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%A7%92%E6%B2%A2%E3%82%AA%E3%83%AA%E3%83%B3%E3%83%94%E3%83%83%E3%82%AF%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%A7%92%E6%B2%A2%E3%82%AA%E3%83%AA%E3%83%B3%E3%83%94%E3%83%83%E3%82%AF%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://nh.kanagawa-museum.jp/](https://nh.kanagawa-museum.jp/).
- Source (2026-12-19): [https://osanbashi.jp/](https://osanbashi.jp/).
- Source (2026-12-19): [https://sagamiharacitymuseum.jp/](https://sagamiharacitymuseum.jp/).
- Source (2026-12-19): [https://saitama-rekimin.spec.ed.jp/](https://saitama-rekimin.spec.ed.jp/).
- Source (2026-12-19): [https://sancho-yokohamaueki.com/](https://sancho-yokohamaueki.com/).
- Source (2026-12-19): [https://tam-web.jsf.or.jp/](https://tam-web.jsf.or.jp/).
- Source (2026-12-19): [https://tokorozawa-sakuratown.jp/](https://tokorozawa-sakuratown.jp/).
- Source (2026-12-19): [https://tokyo-eastpark.com/ohjima/](https://tokyo-eastpark.com/ohjima/).
- Source (2026-12-19): [https://www.chigasaki-museum.jp/](https://www.chigasaki-museum.jp/).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/](https://www.city.adachi.tokyo.jp/).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/hakubutsukan/index.html](https://www.city.adachi.tokyo.jp/hakubutsukan/index.html).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/t-iji/shisetsu/koen/010.html](https://www.city.adachi.tokyo.jp/t-iji/shisetsu/koen/010.html).
- Source (2026-12-19): [https://www.city.chigasaki.kanagawa.jp/bunka_rekishi/1023599/index.html](https://www.city.chigasaki.kanagawa.jp/bunka_rekishi/1023599/index.html).
- Source (2026-12-19): [https://www.city.edogawa.tokyo.jp/](https://www.city.edogawa.tokyo.jp/).
- Source (2026-12-19): [https://www.city.itabashi.tokyo.jp/kyodoshiryokan/](https://www.city.itabashi.tokyo.jp/kyodoshiryokan/).
- Source (2026-12-19): [https://www.city.kawaguchi.lg.jp/](https://www.city.kawaguchi.lg.jp/).
- Source (2026-12-19): [https://www.city.kawasaki.jp/](https://www.city.kawasaki.jp/).
- Source (2026-12-19): [https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/fukei/nerima_park/kunai/omonakoen/musashiseki.html](https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/fukei/nerima_park/kunai/omonakoen/musashiseki.html).
- Source (2026-12-19): [https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/bunkazai/b007.html](https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/bunkazai/b007.html).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/](https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/shisetsu/park/ikegamibaien.html](https://www.city.ota.tokyo.jp/shisetsu/park/ikegamibaien.html).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/shisetsu/park/tamagawadai.html](https://www.city.ota.tokyo.jp/shisetsu/park/tamagawadai.html).
- Source (2026-12-19): [https://www.city.sagamihara.kanagawa.jp/](https://www.city.sagamihara.kanagawa.jp/).
- Source (2026-12-19): [https://www.city.saitama.jp/](https://www.city.saitama.jp/).
- Source (2026-12-19): [https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html](https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html).
- Source (2026-12-19): [https://www.city.suginami.tokyo.jp/histmus/](https://www.city.suginami.tokyo.jp/histmus/).
- Source (2026-12-19): [https://www.city.utsunomiya.tochigi.jp/citypromotion/kanko/meisho/jyiousi/1007275.html](https://www.city.utsunomiya.tochigi.jp/citypromotion/kanko/meisho/jyiousi/1007275.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/](https://www.city.yokohama.lg.jp/).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen007.html](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen007.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen012.html](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen012.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/naka/madoguchi-shisetsu/riyoshisetsu/kaikokinenkaikan/](https://www.city.yokohama.lg.jp/naka/madoguchi-shisetsu/riyoshisetsu/kaikokinenkaikan/).
- Source (2026-12-19): [https://www.customs.go.jp/yokohama/](https://www.customs.go.jp/yokohama/).
- Source (2026-12-19): [https://www.doll-museum.jp/](https://www.doll-museum.jp/).
- Source (2026-12-19): [https://www.gotokyo.org/en/destinations/ibaraki/index.html](https://www.gotokyo.org/en/destinations/ibaraki/index.html).
- Source (2026-12-19): [https://www.gotokyo.org/en/destinations/kanagawa/index.html](https://www.gotokyo.org/en/destinations/kanagawa/index.html).
- Source (2026-12-19): [https://www.gotokyo.org/en/destinations/saitama/index.html](https://www.gotokyo.org/en/destinations/saitama/index.html).
- Source (2026-12-19): [https://www.gotokyo.org/en/destinations/tochigi/index.html](https://www.gotokyo.org/en/destinations/tochigi/index.html).
- Source (2026-12-19): [https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/](https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/).
- Source (2026-12-19): [https://www.iseyama.jp/](https://www.iseyama.jp/).
- Source (2026-12-19): [https://www.jaxa.jp/about/centers/tksc/](https://www.jaxa.jp/about/centers/tksc/).
- Source (2026-12-19): [https://www.kanagawaparks.com/verny-mikasa/mikasa/](https://www.kanagawaparks.com/verny-mikasa/mikasa/).
- Source (2026-12-19): [https://www.kanagawaparks.com/verny-mikasa/verny/](https://www.kanagawaparks.com/verny-mikasa/verny/).
- Source (2026-12-19): [https://www.kawasaki-sym-hall.jp/](https://www.kawasaki-sym-hall.jp/).
- Source (2026-12-19): [https://www.mhi.com/expertise/museum/minatomirai](https://www.mhi.com/expertise/museum/minatomirai).
- Source (2026-12-19): [https://www.motomachi.or.jp/](https://www.motomachi.or.jp/).
- Source (2026-12-19): [https://www.neribun.or.jp/eng/museum.html](https://www.neribun.or.jp/eng/museum.html).
- Source (2026-12-19): [https://www.nippon-maru.or.jp/](https://www.nippon-maru.or.jp/).
- Source (2026-12-19): [https://www.nippon-maru.or.jp/port-museum/](https://www.nippon-maru.or.jp/port-museum/).
- Source (2026-12-19): [https://www.pacifico.co.jp/english/floorguide/outdoor/tabid/513/Default.aspx](https://www.pacifico.co.jp/english/floorguide/outdoor/tabid/513/Default.aspx).
- Source (2026-12-19): [https://www.pen-kanagawa.ed.jp/kanazawabunko/kanazawa.htm](https://www.pen-kanagawa.ed.jp/kanazawabunko/kanazawa.htm).
- Source (2026-12-19): [https://www.rekihaku.city.yokohama.jp/](https://www.rekihaku.city.yokohama.jp/).
- Source (2026-12-19): [https://www.saf.or.jp/arthall/](https://www.saf.or.jp/arthall/).
- Source (2026-12-19): [https://www.sagamiko-resort.jp/](https://www.sagamiko-resort.jp/).
- Source (2026-12-19): [https://www.sankeien.or.jp/](https://www.sankeien.or.jp/).
- Source (2026-12-19): [https://www.seibuen-yuuenchi.jp/](https://www.seibuen-yuuenchi.jp/).
- Source (2026-12-19): [https://www.setabun.or.jp/](https://www.setabun.or.jp/).
- Source (2026-12-19): [https://www.shiden.yokohama/](https://www.shiden.yokohama/).
- Source (2026-12-19): [https://www.shinmeisha.or.jp/](https://www.shinmeisha.or.jp/).
- Source (2026-12-19): [https://www.shutoko.jp/fun/lightup/baybridge/](https://www.shutoko.jp/fun/lightup/baybridge/).
- Source (2026-12-19): [https://www.tef.or.jp/kopgp/](https://www.tef.or.jp/kopgp/).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index005.html](https://www.tokyo-park.or.jp/park/format/index005.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index007.html](https://www.tokyo-park.or.jp/park/format/index007.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index025.html](https://www.tokyo-park.or.jp/park/format/index025.html).
- Source (2026-12-19): [https://www.yokohama-anpanman.jp/](https://www.yokohama-anpanman.jp/).
- Source (2026-12-19): [https://www.yokosuka-moa.jp/](https://www.yokosuka-moa.jp/).
- Source (2026-12-19): [https://www.yumemizoo.com/](https://www.yumemizoo.com/).
- Source (2026-12-19): [https://yokohama.art.museum/](https://yokohama.art.museum/).

### chigasaki-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### kawaguchi-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### kawasaki-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### odawara-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### sagamihara-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### saitama-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### tokorozawa-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### tsukuba-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### utsunomiya-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### yokosuka-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### komazawa-olympic-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### roka-koshun-en-garden

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### setagaya-literary-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### tamagawadai-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### setagaya-hachimangu-shrine

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### nerima-art-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### shakujii-castle

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### musashiseki-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### ota-city-local-history-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### omori-shell-mounds

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### ikegami-ume-garden

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### ojima-komatsugawa-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### shinozaki-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### shinkawa-senbonzakura

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### adachi-city-local-history-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### senju-ohashi-bridge

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### shobunuma-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### itabashi-city-historical-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### akatsuka-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### suginami-city-local-history-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### sankeien-garden

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-museum-of-art

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### osanbashi-terminal

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### harbor-view-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### motomachi-shopping-street

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### berrick-hall

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-tram-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-history-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### nippon-maru-memorial-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-port-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-anpanman-children-s-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### mitsubishi-minatomirai-industrial-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### nogeyama-zoo

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### iseyama-kotaijingu

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### kanazawa-bunko

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### honmoku-sancho-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-doll-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-customs-museum

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-port-opening-memorial-hall

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### kishamichi-promenade

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### rinko-park

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-bay-bridge

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### yokohama-bay-side-marina

- Changed paths: `ratings`, `ratingsSchemaVersion`, `ratingMetadata`.

### southern-beach-chigasaki

- Changed paths: `(whole destination record)`.

### chigasaki-city-museum-of-art

- Changed paths: `(whole destination record)`.

### chigasaki-city-museum

- Changed paths: `(whole destination record)`.

### yokosuka-museum-of-art

- Changed paths: `(whole destination record)`.

### mikasa-park

- Changed paths: `(whole destination record)`.

### verny-park

- Changed paths: `(whole destination record)`.

### dobuita-street

- Changed paths: `(whole destination record)`.

### kanagawa-prefectural-museum-of-natural-history

- Changed paths: `(whole destination record)`.

### sagamihara-city-museum

- Changed paths: `(whole destination record)`.

### sagamihara-park

- Changed paths: `(whole destination record)`.

### sagamihara-asamizo-park

- Changed paths: `(whole destination record)`.

### lake-miyagase

- Changed paths: `(whole destination record)`.

### tsukui-castle

- Changed paths: `(whole destination record)`.

### sagamihara-hikawa-shrine

- Changed paths: `(whole destination record)`.

### sagamiko-resort-mori-mori

- Changed paths: `(whole destination record)`.

### yumemigasaki-zoological-park

- Changed paths: `(whole destination record)`.

### kawasaki-science-museum

- Changed paths: `(whole destination record)`.

### kawasaki-racecourse

- Changed paths: `(whole destination record)`.

### muza-kawasaki-symphony-hall

- Changed paths: `(whole destination record)`.

### kawasaki-art-center

- Changed paths: `(whole destination record)`.

### todoroki-athletics-stadium

- Changed paths: `(whole destination record)`.

### nikaryo-canal

- Changed paths: `(whole destination record)`.

### kawaguchi-city-green-center

- Changed paths: `(whole destination record)`.

### kawaguchi-science-museum

- Changed paths: `(whole destination record)`.

### cupola-kawaguchi

- Changed paths: `(whole destination record)`.

### kawaguchi-shrine

- Changed paths: `(whole destination record)`.

### akayama-castle

- Changed paths: `(whole destination record)`.

### kawaguchi-auto-racecourse

- Changed paths: `(whole destination record)`.

### tokorozawa-aviation-museum

- Changed paths: `(whole destination record)`.

### tokorozawa-sakura-town

- Changed paths: `(whole destination record)`.

### seibuen-yuenchi

- Changed paths: `(whole destination record)`.

### tokorozawa-shinmei-shrine

- Changed paths: `(whole destination record)`.

### saitama-prefectural-museum-of-history-and-folklore

- Changed paths: `(whole destination record)`.

### iwatsuki-castle

- Changed paths: `(whole destination record)`.

### minuma-tsusenbori

- Changed paths: `(whole destination record)`.

### saitama-arts-theater

- Changed paths: `(whole destination record)`.

### jaxa-tsukuba-space-center

- Changed paths: `(whole destination record)`.

### tsukuba-expo-center

- Changed paths: `(whole destination record)`.

### utsunomiya-castle-ruins-park

- Changed paths: `(whole destination record)`.

### hachimanyama-park

- Changed paths: `(whole destination record)`.

### tochigi-prefectural-museum

- Changed paths: `(whole destination record)`.

### kawasaki-marien

- Changed paths: `(whole destination record)`.

## 54. KAI-564 — Add 42 city-coverage places in Chiba, Shizuoka, Aichi, Gifu and Niigata

- Date: 2026-12-19.
- Reason: Add 42 published places across eleven city hubs (Kisarazu, Funabashi, Matsudo, Gotemba, Toyota, Gifu, Hamamatsu, Okazaki, Shizuoka, Niigata and Nagoya) so each exceeds 1.0 place per 100,000 residents, using official/municipal visitor information, licensed Wikimedia Commons images, refreshed hub featured sights and regenerated outputs. Admissions are recorded where primary official evidence verified free/paid/open-area facts or official area pages support no-single-admission context; the remaining six stay unavailable/source_missing. Swaps: closed Nagoya City Museum replaced by Shikemichi; Gotemba Kogen Toki no Sumika replaced by Gotemba Premium Outlets; Funabashi Hachiman Shrine replaced by Nakayama Racecourse. Review fixes: remove template season/bestMonths/bestSeason vectors from all 128 records added on 2026-12-19 (explicit unknown-season metadata remains) and remove unverified rating vectors; align reservation copy with admission state; replace municipal-root admission sources with facility-specific official pages and set Ryotanji/Daijuji paid admissions.
- Related PR: KAI-564 (Local work).
- Canonical SHA-256: `70d0f3a7bb0e` → `4da75e1a5786`.
- Revert: no.

- Source (2026-12-19): [https://80000.or.jp/](https://80000.or.jp/).
- Source (2026-12-19): [https://commons.wikimedia.org/wiki/File:JMSDF-KureMuseum.jpg](https://commons.wikimedia.org/wiki/File:JMSDF-KureMuseum.jpg).
- Source (2026-12-19): [https://commons.wikimedia.org/wiki/File:Wine_Cheddar_Brand_of_Furano_Cheese_-_Cheese_Factory_-_Furano_-_Hokkaido_-_Japan_(48012225498).jpg](<https://commons.wikimedia.org/wiki/File:Wine_Cheddar_Brand_of_Furano_Cheese_-_Cheese_Factory_-_Furano_-_Hokkaido_-_Japan_(48012225498).jpg>).
- Source (2026-12-19): [https://culture-archives.city.nanto.toyama.jp/heritages/sekai0001/](https://culture-archives.city.nanto.toyama.jp/heritages/sekai0001/).
- Source (2026-12-19): [https://daijuji.jp/](https://daijuji.jp/).
- Source (2026-12-19): [https://dobuita-st.com/](https://dobuita-st.com/).
- Source (2026-12-19): [https://e-flowerpark.com/](https://e-flowerpark.com/).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/%C5%8Cjima_Komatsugawa_Park](https://en.wikipedia.org/wiki/%C5%8Cjima_Komatsugawa_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/%C5%8Csanbashi_Pier](https://en.wikipedia.org/wiki/%C5%8Csanbashi_Pier).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Akatsuka_Park](https://en.wikipedia.org/wiki/Akatsuka_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Daiju-ji](https://en.wikipedia.org/wiki/Daiju-ji).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Funabashi_Racecourse](https://en.wikipedia.org/wiki/Funabashi_Racecourse).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Gifu_City_Museum_of_History](https://en.wikipedia.org/wiki/Gifu_City_Museum_of_History).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Gifu_Great_Buddha](https://en.wikipedia.org/wiki/Gifu_Great_Buddha).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Gotemba_Premium_Outlets](https://en.wikipedia.org/wiki/Gotemba_Premium_Outlets).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Hamamatsu_Castle](https://en.wikipedia.org/wiki/Hamamatsu_Castle).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Harbor_View_Park_(Yokohama)](<https://en.wikipedia.org/wiki/Harbor_View_Park_(Yokohama)>).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kanagawa_Prefectural_Museum_of_Natural_History](https://en.wikipedia.org/wiki/Kanagawa_Prefectural_Museum_of_Natural_History).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kanazawa_Bunko](https://en.wikipedia.org/wiki/Kanazawa_Bunko).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kawaguchi_Green_Center](https://en.wikipedia.org/wiki/Kawaguchi_Green_Center).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kawasaki_Racecourse](https://en.wikipedia.org/wiki/Kawasaki_Racecourse).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Komazawa_Olympic_Park](https://en.wikipedia.org/wiki/Komazawa_Olympic_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kun%C5%8Dzan_T%C5%8Dsh%C5%8D-g%C5%AB](https://en.wikipedia.org/wiki/Kun%C5%8Dzan_T%C5%8Dsh%C5%8D-g%C5%AB).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kyoto_Imperial_Palace](https://en.wikipedia.org/wiki/Kyoto_Imperial_Palace).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Lake_Sagami_Pleasure_Forest](https://en.wikipedia.org/wiki/Lake_Sagami_Pleasure_Forest).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Mariko-juku](https://en.wikipedia.org/wiki/Mariko-juku).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Meij%C5%8D_Park](https://en.wikipedia.org/wiki/Meij%C5%8D_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Mikasa_Park](https://en.wikipedia.org/wiki/Mikasa_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Mitsubishi_Minatomirai_Industrial_Museum](https://en.wikipedia.org/wiki/Mitsubishi_Minatomirai_Industrial_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Musashi-Seki_Park](https://en.wikipedia.org/wiki/Musashi-Seki_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Muza_Kawasaki_Symphony_Hall](https://en.wikipedia.org/wiki/Muza_Kawasaki_Symphony_Hall).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nagoya_City_Archives](https://en.wikipedia.org/wiki/Nagoya_City_Archives).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nakatajima_Sand_Dunes](https://en.wikipedia.org/wiki/Nakatajima_Sand_Dunes).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nakayama_Racecourse](https://en.wikipedia.org/wiki/Nakayama_Racecourse).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Narita-san](https://en.wikipedia.org/wiki/Narita-san).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nihondaira](https://en.wikipedia.org/wiki/Nihondaira).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Niji_no_Matsubara](https://en.wikipedia.org/wiki/Niji_no_Matsubara).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nippon_Maru_Memorial_Park](https://en.wikipedia.org/wiki/Nippon_Maru_Memorial_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nogeyama_Zoo](https://en.wikipedia.org/wiki/Nogeyama_Zoo).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Omori_Shell_Mounds](https://en.wikipedia.org/wiki/Omori_Shell_Mounds).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Port_of_Nagoya_Public_Aquarium](https://en.wikipedia.org/wiki/Port_of_Nagoya_Public_Aquarium).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Renkei-ji](https://en.wikipedia.org/wiki/Renkei-ji).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Saitama_Prefectural_Museum_of_History_and_Folklore](https://en.wikipedia.org/wiki/Saitama_Prefectural_Museum_of_History_and_Folklore).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Sankei-en](https://en.wikipedia.org/wiki/Sankei-en).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Sasuke_Inari_Shrine](https://en.wikipedia.org/wiki/Sasuke_Inari_Shrine).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Setagaya_Literary_Museum](https://en.wikipedia.org/wiki/Setagaya_Literary_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Shakujii_Castle](https://en.wikipedia.org/wiki/Shakujii_Castle).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Shizuoka_Sengen_Shrine](https://en.wikipedia.org/wiki/Shizuoka_Sengen_Shrine).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Shonan_Kaigan_Park](https://en.wikipedia.org/wiki/Shonan_Kaigan_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tamagawadai_Park](https://en.wikipedia.org/wiki/Tamagawadai_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tochigi_Prefectural_Museum](https://en.wikipedia.org/wiki/Tochigi_Prefectural_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tokorozawa_Aviation_Museum](https://en.wikipedia.org/wiki/Tokorozawa_Aviation_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tokorozawa_Sakura_Town](https://en.wikipedia.org/wiki/Tokorozawa_Sakura_Town).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tokorozawa_Shinmei_Shrine](https://en.wikipedia.org/wiki/Tokorozawa_Shinmei_Shrine).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Toyota_Municipal_Museum_of_Art](https://en.wikipedia.org/wiki/Toyota_Municipal_Museum_of_Art).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Toyota_Stadium_(Japan)](<https://en.wikipedia.org/wiki/Toyota_Stadium_(Japan)>).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tsukuba_Space_Center](https://en.wikipedia.org/wiki/Tsukuba_Space_Center).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tsuruma_Park](https://en.wikipedia.org/wiki/Tsuruma_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Uvance_Todoroki_Stadium_by_Fujitsu](https://en.wikipedia.org/wiki/Uvance_Todoroki_Stadium_by_Fujitsu).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Anpanman_Children's_Museum_%26_Mall](https://en.wikipedia.org/wiki/Yokohama_Anpanman_Children's_Museum_%26_Mall).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Bay_Bridge](https://en.wikipedia.org/wiki/Yokohama_Bay_Bridge).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_History_Museum](https://en.wikipedia.org/wiki/Yokohama_History_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Museum_of_Art](https://en.wikipedia.org/wiki/Yokohama_Museum_of_Art).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Port_Museum](https://en.wikipedia.org/wiki/Yokohama_Port_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokosuka_Museum_of_Art](https://en.wikipedia.org/wiki/Yokosuka_Museum_of_Art).
- Source (2026-12-19): [https://gokayama-info.jp/en/archives/1270](https://gokayama-info.jp/en/archives/1270).
- Source (2026-12-19): [https://greencenter.1110city.com](https://greencenter.1110city.com).
- Source (2026-12-19): [https://hamazoo.net/](https://hamazoo.net/).
- Source (2026-12-19): [https://hatimanyama.jp/](https://hatimanyama.jp/).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%8B%E3%82%8F%E3%81%95%E3%81%8D%E5%AE%99%E3%81%A8%E7%B7%91%E3%81%AE%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%81%8B%E3%82%8F%E3%81%95%E3%81%8D%E5%AE%99%E3%81%A8%E7%B7%91%E3%81%AE%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%8C%E3%81%BF%E6%B9%96MORI_MORI](https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%8C%E3%81%BF%E6%B9%96MORI_MORI).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%97%E3%82%87%E3%81%86%E3%81%B6%E6%B2%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%81%97%E3%82%87%E3%81%86%E3%81%B6%E6%B2%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%A4%E3%81%8F%E3%81%B0%E3%82%A8%E3%82%AD%E3%82%B9%E3%83%9D%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E3%81%A4%E3%81%8F%E3%81%B0%E3%82%A8%E3%82%AD%E3%82%B9%E3%83%9D%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%A8%E3%81%93%E3%82%8D%E3%81%96%E3%82%8F%E3%82%B5%E3%82%AF%E3%83%A9%E3%82%BF%E3%82%A6%E3%83%B3](https://ja.wikipedia.org/wiki/%E3%81%A8%E3%81%93%E3%82%8D%E3%81%96%E3%82%8F%E3%82%B5%E3%82%AF%E3%83%A9%E3%82%BF%E3%82%A6%E3%83%B3).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%A9%E3%81%B6%E6%9D%BF%E9%80%9A%E3%82%8A](https://ja.wikipedia.org/wiki/%E3%81%A9%E3%81%B6%E6%9D%BF%E9%80%9A%E3%82%8A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%89%E3%82%89%E3%81%BD%E3%83%BC%E3%81%A8TOKYO-BAY](https://ja.wikipedia.org/wiki/%E3%82%89%E3%82%89%E3%81%BD%E3%83%BC%E3%81%A8TOKYO-BAY).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%AB%E3%82%AF%E3%82%AD%E3%83%A5%E3%83%BC](https://ja.wikipedia.org/wiki/%E3%82%AB%E3%82%AF%E3%82%AD%E3%83%A5%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%A5%E3%83%9D%E3%83%BB%E3%83%A9](https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%A5%E3%83%9D%E3%83%BB%E3%83%A9).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%B5%E3%82%B6%E3%83%B3%E3%83%93%E3%83%BC%E3%83%81%E3%81%A1%E3%81%8C%E3%81%95%E3%81%8D](https://ja.wikipedia.org/wiki/%E3%82%B5%E3%82%B6%E3%83%B3%E3%83%93%E3%83%BC%E3%83%81%E3%81%A1%E3%81%8C%E3%81%95%E3%81%8D).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%99%E3%83%BC%E3%83%AA%E3%83%83%E3%82%AF%E3%83%BB%E3%83%9B%E3%83%BC%E3%83%AB](https://ja.wikipedia.org/wiki/%E3%83%99%E3%83%BC%E3%83%AA%E3%83%83%E3%82%AF%E3%83%BB%E3%83%9B%E3%83%BC%E3%83%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B6%E5%B7%9D%E5%B4%8E%E3%82%B7%E3%83%B3%E3%83%95%E3%82%A9%E3%83%8B%E3%83%BC%E3%83%9B%E3%83%BC%E3%83%AB](https://ja.wikipedia.org/wiki/%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B6%E5%B7%9D%E5%B4%8E%E3%82%B7%E3%83%B3%E3%83%95%E3%82%A9%E3%83%8B%E3%83%BC%E3%83%9B%E3%83%BC%E3%83%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%B4%E3%82%A7%E3%83%AB%E3%83%8B%E3%83%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%83%B4%E3%82%A7%E3%83%AB%E3%83%8B%E3%83%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E5%B7%9E%E8%B6%B3%E5%8A%A9%E5%B1%8B%E6%95%B7](https://ja.wikipedia.org/wiki/%E4%B8%89%E5%B7%9E%E8%B6%B3%E5%8A%A9%E5%B1%8B%E6%95%B7).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E6%BA%AA%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%89%E6%BA%AA%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E7%95%AA%E7%80%AC](https://ja.wikipedia.org/wiki/%E4%B8%89%E7%95%AA%E7%80%AC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E7%AC%A0%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%89%E7%AC%A0%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E8%8F%B1%E3%81%BF%E3%81%AA%E3%81%A8%E3%81%BF%E3%82%89%E3%81%84%E6%8A%80%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%89%E8%8F%B1%E3%81%BF%E3%81%AA%E3%81%A8%E3%81%BF%E3%82%89%E3%81%84%E6%8A%80%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E5%85%AB%E5%B9%A1%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E5%85%AB%E5%B9%A1%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E6%96%87%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E6%96%87%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E5%B1%B1%E7%AB%B6%E9%A6%AC%E5%A0%B4](https://ja.wikipedia.org/wiki/%E4%B8%AD%E5%B1%B1%E7%AB%B6%E9%A6%AC%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E7%94%B0%E5%B3%B6%E7%A0%82%E4%B8%98](https://ja.wikipedia.org/wiki/%E4%B8%AD%E7%94%B0%E5%B3%B6%E7%A0%82%E4%B8%98).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E5%9B%9B%E5%AD%A3%E3%81%AE%E9%83%BD%E5%B8%82](https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E5%9B%9B%E5%AD%A3%E3%81%AE%E9%83%BD%E5%B8%82).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B9%85%E8%83%BD%E5%B1%B1%E6%9D%B1%E7%85%A7%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%B9%85%E8%83%BD%E5%B1%B1%E6%9D%B1%E7%85%A7%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%BA%8C%E3%83%B6%E9%A0%98%E7%94%A8%E6%B0%B4](https://ja.wikipedia.org/wiki/%E4%BA%8C%E3%83%B6%E9%A0%98%E7%94%A8%E6%B0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%8B%A2%E5%B1%B1%E7%9A%87%E5%A4%A7%E7%A5%9E%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%8B%A2%E5%B1%B1%E7%9A%87%E5%A4%A7%E7%A5%9E%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%85%83%E7%94%BA%E5%95%86%E5%BA%97%E8%A1%97](https://ja.wikipedia.org/wiki/%E5%85%83%E7%94%BA%E5%95%86%E5%BA%97%E8%A1%97).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%85%AB%E5%B9%A1%E5%B1%B1%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%85%AB%E5%B9%A1%E5%B1%B1%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E5%A4%A7%E6%A9%8B](https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E5%A4%A7%E6%A9%8B).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82%E5%B8%82%E6%94%BF%E8%B3%87%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82%E5%B8%82%E6%94%BF%E8%B3%87%E6%96%99%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E6%B8%AF%E6%B0%B4%E6%97%8F%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E6%B8%AF%E6%B0%B4%E6%97%8F%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%9F%8E%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%9F%8E%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%93%81%E5%B7%9D%E5%8C%BA%E7%AB%8B%E5%93%81%E5%B7%9D%E6%AD%B4%E5%8F%B2%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%93%81%E5%B7%9D%E5%8C%BA%E7%AB%8B%E5%93%81%E5%B7%9D%E6%AD%B4%E5%8F%B2%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%93%B2%E5%AD%A6%E5%A0%82%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%93%B2%E5%AD%A6%E5%A0%82%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%9B%9B%E9%96%93%E9%81%93](https://ja.wikipedia.org/wiki/%E5%9B%9B%E9%96%93%E9%81%93).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%9F%BC%E7%8E%89%E7%9C%8C%E7%AB%8B%E6%AD%B4%E5%8F%B2%E3%81%A8%E6%B0%91%E4%BF%97%E3%81%AE%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%9F%BC%E7%8E%89%E7%9C%8C%E7%AB%8B%E6%AD%B4%E5%8F%B2%E3%81%A8%E6%B0%91%E4%BF%97%E3%81%AE%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A0%80%E5%88%87%E8%8F%96%E8%92%B2%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A0%80%E5%88%87%E8%8F%96%E8%92%B2%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%9A%E6%91%A9%E5%B7%9D%E5%8F%B0%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%9A%E6%91%A9%E5%B7%9D%E5%8F%B0%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A2%E8%A6%8B%E3%83%B6%E5%B4%8E%E5%8B%95%E7%89%A9%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A2%E8%A6%8B%E3%83%B6%E5%B4%8E%E5%8B%95%E7%89%A9%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E3%81%95%E3%82%93%E6%A9%8B](https://ja.wikipedia.org/wiki/%E5%A4%A7%E3%81%95%E3%82%93%E6%A9%8B).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B3%B6%E5%B0%8F%E6%9D%BE%E5%B7%9D%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B3%B6%E5%B0%8F%E6%9D%BE%E5%B7%9D%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E6%B5%B7%E8%8B%94%E3%81%AE%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E6%B5%B7%E8%8B%94%E3%81%AE%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E8%B2%9D%E5%A1%9A](https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E8%B2%9D%E5%A1%9A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A8%B9%E5%AF%BA](https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A8%B9%E5%AF%BA).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E9%BB%92%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E9%BB%92%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E5%9F%8E%E5%9D%80%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E5%9F%8E%E5%9D%80%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%AE%AE%E3%83%B6%E7%80%AC%E6%B9%96](https://ja.wikipedia.org/wiki/%E5%AE%AE%E3%83%B6%E7%80%AC%E6%B9%96).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B2%90%E9%98%9C%E5%A4%A7%E4%BB%8F](https://ja.wikipedia.org/wiki/%E5%B2%90%E9%98%9C%E5%A4%A7%E4%BB%8F).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B2%90%E9%98%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B2%90%E9%98%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B2%A1%E5%B4%8E%E5%B8%82%E7%BE%8E%E8%A1%93%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B2%A1%E5%B4%8E%E5%B8%82%E7%BE%8E%E8%A1%93%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B2%A9%E6%A7%BB%E5%9F%8E](https://ja.wikipedia.org/wiki/%E5%B2%A9%E6%A7%BB%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E3%82%AA%E3%83%BC%E3%83%88%E3%83%AC%E3%83%BC%E3%82%B9%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E3%82%AA%E3%83%BC%E3%83%88%E3%83%AC%E3%83%BC%E3%82%B9%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E3%82%B0%E3%83%AA%E3%83%BC%E3%83%B3%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E3%82%B0%E3%83%AA%E3%83%BC%E3%83%B3%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E7%A5%9E%E7%A4%BE_(%E5%B7%9D%E5%8F%A3%E5%B8%82)](<https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E7%A5%9E%E7%A4%BE_(%E5%B7%9D%E5%8F%A3%E5%B8%82)>).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E3%83%9E%E3%83%AA%E3%82%A8%E3%83%B3](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E3%83%9E%E3%83%AA%E3%82%A8%E3%83%B3).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E5%B8%82%E3%82%A2%E3%83%BC%E3%83%88%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E5%B8%82%E3%82%A2%E3%83%BC%E3%83%88%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E7%AB%B6%E9%A6%AC%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E7%AB%B6%E9%A6%AC%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%BD%A9%E3%81%AE%E5%9B%BD%E3%81%95%E3%81%84%E3%81%9F%E3%81%BE%E8%8A%B8%E8%A1%93%E5%8A%87%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%BD%A9%E3%81%AE%E5%9B%BD%E3%81%95%E3%81%84%E3%81%9F%E3%81%BE%E8%8A%B8%E8%A1%93%E5%8A%87%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%BE%A1%E6%AE%BF%E5%A0%B4%E3%83%97%E3%83%AC%E3%83%9F%E3%82%A2%E3%83%A0%E3%83%BB%E3%82%A2%E3%82%A6%E3%83%88%E3%83%AC%E3%83%83%E3%83%88](https://ja.wikipedia.org/wiki/%E5%BE%A1%E6%AE%BF%E5%A0%B4%E3%83%97%E3%83%AC%E3%83%9F%E3%82%A2%E3%83%A0%E3%83%BB%E3%82%A2%E3%82%A6%E3%83%88%E3%83%AC%E3%83%83%E3%83%88).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%84%8F%E5%AF%8C%E6%AF%94%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E6%84%8F%E5%AF%8C%E6%AF%94%E7%A5%9E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%89%80%E6%B2%A2%E8%88%AA%E7%A9%BA%E7%99%BA%E7%A5%A5%E8%A8%98%E5%BF%B5%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%89%80%E6%B2%A2%E8%88%AA%E7%A9%BA%E7%99%BA%E7%A5%A5%E8%A8%98%E5%BF%B5%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%89%80%E6%BE%A4%E7%A5%9E%E6%98%8E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E6%89%80%E6%BE%A4%E7%A5%9E%E6%98%8E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%96%B0%E5%B7%9D%E5%8D%83%E6%9C%AC%E6%A1%9C](https://ja.wikipedia.org/wiki/%E6%96%B0%E5%B7%9D%E5%8D%83%E6%9C%AC%E6%A1%9C).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%96%B0%E6%BD%9F%E5%B8%82%E6%B0%B4%E6%97%8F%E9%A4%A8_%E3%83%9E%E3%83%AA%E3%83%B3%E3%83%94%E3%82%A2%E6%97%A5%E6%9C%AC%E6%B5%B7](https://ja.wikipedia.org/wiki/%E6%96%B0%E6%BD%9F%E5%B8%82%E6%B0%B4%E6%97%8F%E9%A4%A8_%E3%83%9E%E3%83%AA%E3%83%B3%E3%83%94%E3%82%A2%E6%97%A5%E6%9C%AC%E6%B5%B7).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%96%B0%E6%BD%9F%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%96%B0%E6%BD%9F%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E4%B8%B8%E3%83%A1%E3%83%A2%E3%83%AA%E3%82%A2%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E4%B8%B8%E3%83%A1%E3%83%A2%E3%83%AA%E3%82%A2%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E5%B9%B3](https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E5%B9%B3).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9C%89%E6%9D%BE%E3%83%BB%E9%B3%B4%E6%B5%B7%E7%B5%9E%E4%BC%9A%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9C%89%E6%9D%BE%E3%83%BB%E9%B3%B4%E6%B5%B7%E7%B5%9E%E4%BC%9A%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9C%A8%E6%9B%B4%E6%B4%A5%E5%B8%82%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8%E9%87%91%E3%81%AE%E3%81%99%E3%81%9A](https://ja.wikipedia.org/wiki/%E6%9C%A8%E6%9B%B4%E6%B4%A5%E5%B8%82%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8%E9%87%91%E3%81%AE%E3%81%99%E3%81%9A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9C%AC%E7%89%A7%E5%B1%B1%E9%A0%82%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%9C%AC%E7%89%A7%E5%B1%B1%E9%A0%82%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E3%82%A2%E3%83%8B%E3%83%A1%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E3%82%A2%E3%83%8B%E3%83%A1%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E5%9B%BD%E9%9A%9B%E7%A9%BA%E6%B8%AF](https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E5%9B%BD%E9%9A%9B%E7%A9%BA%E6%B8%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E9%83%BD%E7%AB%8B%E8%B5%A4%E5%A1%9A%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E9%83%BD%E7%AB%8B%E8%B5%A4%E5%A1%9A%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%B1%E6%98%A0%E3%82%A2%E3%83%8B%E3%83%A1%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E6%9D%B1%E6%98%A0%E3%82%A2%E3%83%8B%E3%83%A1%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%BE%E6%88%B8%E5%B8%82%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%BE%E6%88%B8%E5%B8%82%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%BE%E6%88%B8%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E6%9D%BE%E6%88%B8%E7%A5%9E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A0%83%E6%9C%A8%E7%9C%8C%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A0%83%E6%9C%A8%E7%9C%8C%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%81%BF%E3%81%AA%E3%81%A8%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%81%BF%E3%81%AA%E3%81%A8%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%82%A2%E3%83%B3%E3%83%91%E3%83%B3%E3%83%9E%E3%83%B3%E3%81%93%E3%81%A9%E3%82%82%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%82%A2%E3%83%B3%E3%83%91%E3%83%B3%E3%83%9E%E3%83%B3%E3%81%93%E3%81%A9%E3%82%82%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%82%B5%E3%82%A4%E3%83%89%E3%83%9E%E3%83%AA%E3%83%BC%E3%83%8A](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%82%B5%E3%82%A4%E3%83%89%E3%83%9E%E3%83%AA%E3%83%BC%E3%83%8A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%83%96%E3%83%AA%E3%83%83%E3%82%B8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%83%96%E3%83%AA%E3%83%83%E3%82%B8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E4%BA%BA%E5%BD%A2%E3%81%AE%E5%AE%B6](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E4%BA%BA%E5%BD%A2%E3%81%AE%E5%AE%B6).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%96%8B%E6%B8%AF%E8%A8%98%E5%BF%B5%E4%BC%9A%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%96%8B%E6%B8%AF%E8%A8%98%E5%BF%B5%E4%BC%9A%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%9B%BB%E4%BF%9D%E5%AD%98%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%9B%BB%E4%BF%9D%E5%AD%98%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%A8%8E%E9%96%A2](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%A8%8E%E9%96%A2).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E9%A0%88%E8%B3%80%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E9%A0%88%E8%B3%80%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%AD%A6%E8%94%B5%E9%96%A2%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%AD%A6%E8%94%B5%E9%96%A2%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B0%B4%E5%85%83%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B0%B4%E5%85%83%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B0%B7%E5%B7%9D%E7%A5%9E%E7%A4%BE_(%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82)](<https://ja.wikipedia.org/wiki/%E6%B0%B7%E5%B7%9D%E7%A5%9E%E7%A4%BE_(%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82)>).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%90%E5%85%A5%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B1%90%E5%85%A5%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%A0%E4%B8%8A%E6%A2%85%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B1%A0%E4%B8%8A%E6%A2%85%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%BD%E8%BB%8A%E9%81%93](https://ja.wikipedia.org/wiki/%E6%B1%BD%E8%BB%8A%E9%81%93).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B4%A5%E4%B9%85%E4%BA%95%E5%9F%8E](https://ja.wikipedia.org/wiki/%E6%B4%A5%E4%B9%85%E4%BA%95%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%9F%8E](https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%B8%82%E3%83%95%E3%83%A9%E3%83%AF%E3%83%BC%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%B8%82%E3%83%95%E3%83%A9%E3%83%AF%E3%83%BC%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%B8%82%E5%8B%95%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%B8%82%E5%8B%95%E7%89%A9%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B5%B7%E3%81%BB%E3%81%9F%E3%82%8B%E3%83%91%E3%83%BC%E3%82%AD%E3%83%B3%E3%82%B0%E3%82%A8%E3%83%AA%E3%82%A2](https://ja.wikipedia.org/wiki/%E6%B5%B7%E3%81%BB%E3%81%9F%E3%82%8B%E3%83%91%E3%83%BC%E3%82%AD%E3%83%B3%E3%82%B0%E3%82%A8%E3%83%AA%E3%82%A2).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B5%B7%E4%B8%8A%E8%87%AA%E8%A1%9B%E9%9A%8A%E5%91%89%E5%8F%B2%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%B5%B7%E4%B8%8A%E8%87%AA%E8%A1%9B%E9%9A%8A%E5%91%89%E5%8F%B2%E6%96%99%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B8%AF%E3%81%AE%E8%A6%8B%E3%81%88%E3%82%8B%E4%B8%98%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B8%AF%E3%81%AE%E8%A6%8B%E3%81%88%E3%82%8B%E4%B8%98%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9B%AE%E9%BB%92%E5%A4%A9%E7%A9%BA%E5%BA%AD%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%9B%AE%E9%BB%92%E5%A4%A9%E7%A9%BA%E5%BA%AD%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9B%AE%E9%BB%92%E5%AF%84%E7%94%9F%E8%99%AB%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%9B%AE%E9%BB%92%E5%AF%84%E7%94%9F%E8%99%AB%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E9%BA%BB%E6%BA%9D%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E9%BA%BB%E6%BA%9D%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9F%B3%E7%A5%9E%E4%BA%95%E5%9F%8E](https://ja.wikipedia.org/wiki/%E7%9F%B3%E7%A5%9E%E4%BA%95%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%A0%A7%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%A0%A7%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%94%9F%E5%91%BD%E3%81%AE%E6%98%9F%E3%83%BB%E5%9C%B0%E7%90%83%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%94%9F%E5%91%BD%E3%81%AE%E6%98%9F%E3%83%BB%E5%9C%B0%E7%90%83%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%AD%89%E3%80%85%E5%8A%9B%E9%99%B8%E4%B8%8A%E7%AB%B6%E6%8A%80%E5%A0%B4](https://ja.wikipedia.org/wiki/%E7%AD%89%E3%80%85%E5%8A%9B%E9%99%B8%E4%B8%8A%E7%AB%B6%E6%8A%80%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%AD%91%E6%B3%A2%E5%AE%87%E5%AE%99%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E7%AD%91%E6%B3%A2%E5%AE%87%E5%AE%99%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%AF%A0%E5%B4%8E%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%AF%A0%E5%B4%8E%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%B7%B4%E9%A6%AC%E5%8C%BA%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%B7%B4%E9%A6%AC%E5%8C%BA%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%87%A8%E6%B8%AF%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E8%87%A8%E6%B8%AF%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%88%98%E5%B1%B1%E5%AF%BA%E6%B8%A9%E6%B3%89](https://ja.wikipedia.org/wiki/%E8%88%98%E5%B1%B1%E5%AF%BA%E6%B8%A9%E6%B3%89).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%88%B9%E6%A9%8B%E5%B8%82%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%88%B9%E6%A9%8B%E5%B8%82%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%88%B9%E6%A9%8B%E7%AB%B6%E9%A6%AC%E5%A0%B4](https://ja.wikipedia.org/wiki/%E8%88%B9%E6%A9%8B%E7%AB%B6%E9%A6%AC%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%8D%92%E5%B7%9D%E8%87%AA%E7%84%B6%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%8D%92%E5%B7%9D%E8%87%AA%E7%84%B6%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%98%86%E8%8A%B1%E6%81%92%E6%98%A5%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%98%86%E8%8A%B1%E6%81%92%E6%98%A5%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%A1%8C%E8%88%B9%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%A1%8C%E8%88%B9%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%A5%BF%E6%AD%A6%E5%9C%92%E3%82%86%E3%81%86%E3%81%88%E3%82%93%E3%81%A1](https://ja.wikipedia.org/wiki/%E8%A5%BF%E6%AD%A6%E5%9C%92%E3%82%86%E3%81%86%E3%81%88%E3%82%93%E3%81%A1).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%A6%8B%E6%B2%BC%E9%80%9A%E8%88%B9%E5%A0%80](https://ja.wikipedia.org/wiki/%E8%A6%8B%E6%B2%BC%E9%80%9A%E8%88%B9%E5%A0%80).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B1%8A%E7%94%B0%E3%82%B9%E3%82%BF%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E8%B1%8A%E7%94%B0%E3%82%B9%E3%82%BF%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B1%8A%E7%94%B0%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%B1%8A%E7%94%B0%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B5%A4%E5%B1%B1%E5%9F%8E](https://ja.wikipedia.org/wiki/%E8%B5%A4%E5%B1%B1%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B6%B3%E7%AB%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%B6%B3%E7%AB%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%81%93%E3%81%AE%E9%A7%85%E6%96%B0%E6%BD%9F%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E6%9D%91](https://ja.wikipedia.org/wiki/%E9%81%93%E3%81%AE%E9%A7%85%E6%96%B0%E6%BD%9F%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E6%9D%91).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%87%8E%E6%AF%9B%E5%B1%B1%E5%8B%95%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%87%8E%E6%AF%9B%E5%B1%B1%E5%8B%95%E7%89%A9%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%87%91%E6%B2%A2%E6%96%87%E5%BA%AB](https://ja.wikipedia.org/wiki/%E9%87%91%E6%B2%A2%E6%96%87%E5%BA%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%95%B7%E8%89%AF%E5%B7%9D%E3%81%86%E3%81%8B%E3%81%84%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E9%95%B7%E8%89%AF%E5%B7%9D%E3%81%86%E3%81%8B%E3%81%84%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%9D%99%E5%B2%A1%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E9%9D%99%E5%B2%A1%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%9D%99%E5%B2%A1%E6%B5%85%E9%96%93%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E9%9D%99%E5%B2%A1%E6%B5%85%E9%96%93%E7%A5%9E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%9E%A0%E5%AD%90%E5%AE%BF](https://ja.wikipedia.org/wiki/%E9%9E%A0%E5%AD%90%E5%AE%BF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%A6%99%E5%B5%90%E6%B8%93](https://ja.wikipedia.org/wiki/%E9%A6%99%E5%B5%90%E6%B8%93).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%A7%92%E6%B2%A2%E3%82%AA%E3%83%AA%E3%83%B3%E3%83%94%E3%83%83%E3%82%AF%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%A7%92%E6%B2%A2%E3%82%AA%E3%83%AA%E3%83%B3%E3%83%94%E3%83%83%E3%82%AF%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%B6%B4%E8%88%9E%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%B6%B4%E8%88%9E%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%BE%8D%E6%BD%AD%E5%AF%BA_(%E6%B5%9C%E6%9D%BE%E5%B8%82)](<https://ja.wikipedia.org/wiki/%E9%BE%8D%E6%BD%AD%E5%AF%BA_(%E6%B5%9C%E6%9D%BE%E5%B8%82)>).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/21%E4%B8%96%E7%B4%80%E3%81%AE%E6%A3%AE%E3%81%A8%E5%BA%83%E5%A0%B4](https://ja.wikipedia.org/wiki/21%E4%B8%96%E7%B4%80%E3%81%AE%E6%A3%AE%E3%81%A8%E5%BA%83%E5%A0%B4).
- Source (2026-12-19): [https://jokaku.jp/business/great-castles/](https://jokaku.jp/business/great-castles/).
- Source (2026-12-19): [https://kure-trip.jp/spots/15](https://kure-trip.jp/spots/15).
- Source (2026-12-19): [https://machida-guide.or.jp/](https://machida-guide.or.jp/).
- Source (2026-12-19): [https://maruchiba.jp/feature/detail_528.html](https://maruchiba.jp/feature/detail_528.html).
- Source (2026-12-19): [https://mitsui-shopping-park.com/lalaport/tokyo-bay/](https://mitsui-shopping-park.com/lalaport/tokyo-bay/).
- Source (2026-12-19): [https://miyoshi-tourism.jp/en/spot/24284/](https://miyoshi-tourism.jp/en/spot/24284/).
- Source (2026-12-19): [https://miyoshi-tourism.jp/en/spot/53/](https://miyoshi-tourism.jp/en/spot/53/).
- Source (2026-12-19): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%8D%83%E8%91%89%E7%9C%8C%E9%87%8E%E7%94%B0%E5%B8%82%E9%87%8E%E7%94%B0110](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%8D%83%E8%91%89%E7%9C%8C%E9%87%8E%E7%94%B0%E5%B8%82%E9%87%8E%E7%94%B0110).
- Source (2026-12-19): [https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%91%89%E5%B8%82%E5%AE%9D%E7%94%BA5-32](https://msearch.gsi.go.jp/address-search/AddressSearch?q=%E5%BA%83%E5%B3%B6%E7%9C%8C%E5%91%89%E5%B8%82%E5%AE%9D%E7%94%BA5-32).
- Source (2026-12-19): [https://museum.toei-anim.co.jp/](https://museum.toei-anim.co.jp/).
- Source (2026-12-19): [https://nagoyaaqua.jp/](https://nagoyaaqua.jp/).
- Source (2026-12-19): [https://nh.kanagawa-museum.jp/](https://nh.kanagawa-museum.jp/).
- Source (2026-12-19): [https://nihondairakankou.jp/](https://nihondairakankou.jp/).
- Source (2026-12-19): [https://osanbashi.jp/](https://osanbashi.jp/).
- Source (2026-12-19): [https://renkeiji.jp/](https://renkeiji.jp/).
- Source (2026-12-19): [https://sagamiharacitymuseum.jp/](https://sagamiharacitymuseum.jp/).
- Source (2026-12-19): [https://saitama-rekimin.spec.ed.jp/](https://saitama-rekimin.spec.ed.jp/).
- Source (2026-12-19): [https://sam.or.jp/](https://sam.or.jp/).
- Source (2026-12-19): [https://sancho-yokohamaueki.com/](https://sancho-yokohamaueki.com/).
- Source (2026-12-19): [https://sankan.kunaicho.go.jp/guide/kyoto.html](https://sankan.kunaicho.go.jp/guide/kyoto.html).
- Source (2026-12-19): [https://sasukeinari.jp/](https://sasukeinari.jp/).
- Source (2026-12-19): [https://shibata-info.jp/](https://shibata-info.jp/).
- Source (2026-12-19): [https://shizubi.jp/](https://shizubi.jp/).
- Source (2026-12-19): [https://tam-web.jsf.or.jp/](https://tam-web.jsf.or.jp/).
- Source (2026-12-19): [https://tokorozawa-sakuratown.jp/](https://tokorozawa-sakuratown.jp/).
- Source (2026-12-19): [https://tokyo-eastpark.com/ohjima/](https://tokyo-eastpark.com/ohjima/).
- Source (2026-12-19): [https://tokyo-odaiba.net/](https://tokyo-odaiba.net/).
- Source (2026-12-19): [https://tsurumapark.info/](https://tsurumapark.info/).
- Source (2026-12-19): [https://visitkochijapan.com/en/see-and-do/10014](https://visitkochijapan.com/en/see-and-do/10014).
- Source (2026-12-19): [https://whc.unesco.org/en/list/734/maps/](https://whc.unesco.org/en/list/734/maps/).
- Source (2026-12-19): [https://www.asago-kanko.com/](https://www.asago-kanko.com/).
- Source (2026-12-19): [https://www.chigasaki-museum.jp/](https://www.chigasaki-museum.jp/).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/](https://www.city.adachi.tokyo.jp/).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/hakubutsukan/index.html](https://www.city.adachi.tokyo.jp/hakubutsukan/index.html).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/t-iji/shisetsu/koen/010.html](https://www.city.adachi.tokyo.jp/t-iji/shisetsu/koen/010.html).
- Source (2026-12-19): [https://www.city.arakawa.tokyo.jp/a016/bunkageijutsu/furusato/furusato.html](https://www.city.arakawa.tokyo.jp/a016/bunkageijutsu/furusato/furusato.html).
- Source (2026-12-19): [https://www.city.chigasaki.kanagawa.jp/bunka_rekishi/1023599/index.html](https://www.city.chigasaki.kanagawa.jp/bunka_rekishi/1023599/index.html).
- Source (2026-12-19): [https://www.city.edogawa.tokyo.jp/](https://www.city.edogawa.tokyo.jp/).
- Source (2026-12-19): [https://www.city.fujinomiya.shizuoka.jp/](https://www.city.fujinomiya.shizuoka.jp/).
- Source (2026-12-19): [https://www.city.funabashi.lg.jp/](https://www.city.funabashi.lg.jp/).
- Source (2026-12-19): [https://www.city.funabashi.lg.jp/shisetsu/bunka/0001/0005/0001/p011081.html](https://www.city.funabashi.lg.jp/shisetsu/bunka/0001/0005/0001/p011081.html).
- Source (2026-12-19): [https://www.city.hamamatsu.shizuoka.jp/](https://www.city.hamamatsu.shizuoka.jp/).
- Source (2026-12-19): [https://www.city.itabashi.tokyo.jp/](https://www.city.itabashi.tokyo.jp/).
- Source (2026-12-19): [https://www.city.itabashi.tokyo.jp/kyodoshiryokan/](https://www.city.itabashi.tokyo.jp/kyodoshiryokan/).
- Source (2026-12-19): [https://www.city.katsushika.lg.jp/institution/1000096/1006888.html](https://www.city.katsushika.lg.jp/institution/1000096/1006888.html).
- Source (2026-12-19): [https://www.city.kawaguchi.lg.jp/](https://www.city.kawaguchi.lg.jp/).
- Source (2026-12-19): [https://www.city.kawasaki.jp/](https://www.city.kawasaki.jp/).
- Source (2026-12-19): [https://www.city.kisarazu.lg.jp/soshiki/kyoikuiinkai/kyodohakubutsukankinnosuzu/1/2742.html](https://www.city.kisarazu.lg.jp/soshiki/kyoikuiinkai/kyodohakubutsukankinnosuzu/1/2742.html).
- Source (2026-12-19): [https://www.city.matsudo.chiba.jp/shisetsu-guide/kouen_ryokuka/top/index.html](https://www.city.matsudo.chiba.jp/shisetsu-guide/kouen_ryokuka/top/index.html).
- Source (2026-12-19): [https://www.city.meguro.tokyo.jp/shisetsu/shisetsu/koen/tenku.html](https://www.city.meguro.tokyo.jp/shisetsu/shisetsu/koen/tenku.html).
- Source (2026-12-19): [https://www.city.nagoya.jp/kankobunkakoryu/page/0000080120.html](https://www.city.nagoya.jp/kankobunkakoryu/page/0000080120.html).
- Source (2026-12-19): [https://www.city.nagoya.jp/kankou/rekishi/1004614/1004627/1016058.html](https://www.city.nagoya.jp/kankou/rekishi/1004614/1004627/1016058.html).
- Source (2026-12-19): [https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/fukei/nerima_park/kunai/omonakoen/musashiseki.html](https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/fukei/nerima_park/kunai/omonakoen/musashiseki.html).
- Source (2026-12-19): [https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/bunkazai/b007.html](https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/bunkazai/b007.html).
- Source (2026-12-19): [https://www.city.niigata.lg.jp/](https://www.city.niigata.lg.jp/).
- Source (2026-12-19): [https://www.city.okazaki.lg.jp/museum/](https://www.city.okazaki.lg.jp/museum/).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/](https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/shisetsu/park/ikegamibaien.html](https://www.city.ota.tokyo.jp/shisetsu/park/ikegamibaien.html).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/shisetsu/park/tamagawadai.html](https://www.city.ota.tokyo.jp/shisetsu/park/tamagawadai.html).
- Source (2026-12-19): [https://www.city.otsuki.yamanashi.jp/](https://www.city.otsuki.yamanashi.jp/).
- Source (2026-12-19): [https://www.city.sagamihara.kanagawa.jp/](https://www.city.sagamihara.kanagawa.jp/).
- Source (2026-12-19): [https://www.city.saitama.jp/](https://www.city.saitama.jp/).
- Source (2026-12-19): [https://www.city.shinagawa.tokyo.jp/historyhp/index.html](https://www.city.shinagawa.tokyo.jp/historyhp/index.html).
- Source (2026-12-19): [https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html](https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html).
- Source (2026-12-19): [https://www.city.shizuoka.lg.jp/](https://www.city.shizuoka.lg.jp/).
- Source (2026-12-19): [https://www.city.suginami.tokyo.jp/histmus/](https://www.city.suginami.tokyo.jp/histmus/).
- Source (2026-12-19): [https://www.city.suginami.tokyo.jp/shisetsu/kouen/02/ogikubo/1007133.html](https://www.city.suginami.tokyo.jp/shisetsu/kouen/02/ogikubo/1007133.html).
- Source (2026-12-19): [https://www.city.tokyo-nakano.lg.jp/](https://www.city.tokyo-nakano.lg.jp/).
- Source (2026-12-19): [https://www.city.toyota.aichi.jp/](https://www.city.toyota.aichi.jp/).
- Source (2026-12-19): [https://www.city.utsunomiya.tochigi.jp/citypromotion/kanko/meisho/jyiousi/1007275.html](https://www.city.utsunomiya.tochigi.jp/citypromotion/kanko/meisho/jyiousi/1007275.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/](https://www.city.yokohama.lg.jp/).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen007.html](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen007.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen012.html](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen012.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/naka/madoguchi-shisetsu/riyoshisetsu/kaikokinenkaikan/](https://www.city.yokohama.lg.jp/naka/madoguchi-shisetsu/riyoshisetsu/kaikokinenkaikan/).
- Source (2026-12-19): [https://www.crossroadfukuoka.jp/](https://www.crossroadfukuoka.jp/).
- Source (2026-12-19): [https://www.crossroadfukuoka.jp/en/spot/12456](https://www.crossroadfukuoka.jp/en/spot/12456).
- Source (2026-12-19): [https://www.customs.go.jp/yokohama/](https://www.customs.go.jp/yokohama/).
- Source (2026-12-19): [https://www.doll-museum.jp/](https://www.doll-museum.jp/).
- Source (2026-12-19): [https://www.edogawa-kankyozaidan.jp/zoo/gyousen/](https://www.edogawa-kankyozaidan.jp/zoo/gyousen/).
- Source (2026-12-19): [https://www.entetsuassist-dms.com/hamamatsu-jyo/](https://www.entetsuassist-dms.com/hamamatsu-jyo/).
- Source (2026-12-19): [https://www.f-keiba.com/](https://www.f-keiba.com/).
- Source (2026-12-19): [https://www.farm-tomita.co.jp/](https://www.farm-tomita.co.jp/).
- Source (2026-12-19): [https://www.furano-cheese.jp/](https://www.furano-cheese.jp/).
- Source (2026-12-19): [https://www.furano-cheese.jp/html/access.html](https://www.furano-cheese.jp/html/access.html).
- Source (2026-12-19): [https://www.furano-cheese.jp/html/koubou.html](https://www.furano-cheese.jp/html/koubou.html).
- Source (2026-12-19): [https://www.furano-cheese.jp/html/taiken.html](https://www.furano-cheese.jp/html/taiken.html).
- Source (2026-12-19): [https://www.gifu-daibutsu.com/wp/?page_id=148](https://www.gifu-daibutsu.com/wp/?page_id=148).
- Source (2026-12-19): [https://www.gotokyo.org/en/destinations/chiba/index.html](https://www.gotokyo.org/en/destinations/chiba/index.html).
- Source (2026-12-19): [https://www.gotokyo.org/en/spot/860/](https://www.gotokyo.org/en/spot/860/).
- Source (2026-12-19): [https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/](https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/).
- Source (2026-12-19): [https://www.hkc.or.jp/eng/](https://www.hkc.or.jp/eng/).
- Source (2026-12-19): [https://www.info-toyama.com/](https://www.info-toyama.com/).
- Source (2026-12-19): [https://www.iseyama.jp/](https://www.iseyama.jp/).
- Source (2026-12-19): [https://www.jaxa.jp/about/centers/tksc/](https://www.jaxa.jp/about/centers/tksc/).
- Source (2026-12-19): [https://www.jmsdf-kure-museum.go.jp/](https://www.jmsdf-kure-museum.go.jp/).
- Source (2026-12-19): [https://www.jmsdf-kure-museum.go.jp/en](https://www.jmsdf-kure-museum.go.jp/en).
- Source (2026-12-19): [https://www.jmsdf-kure-museum.go.jp/exhibition/](https://www.jmsdf-kure-museum.go.jp/exhibition/).
- Source (2026-12-19): [https://www.jmsdf-kure-museum.go.jp/guide](https://www.jmsdf-kure-museum.go.jp/guide).
- Source (2026-12-19): [https://www.jmsdf-kure-museum.go.jp/whatsnew/12%e6%9c%88%e4%bc%91%e9%a4%a8%e6%97%a5%e3%81%ae%e3%81%8a%e7%9f%a5%e3%82%89%e3%81%9b-7/](https://www.jmsdf-kure-museum.go.jp/whatsnew/12%e6%9c%88%e4%bc%91%e9%a4%a8%e6%97%a5%e3%81%ae%e3%81%8a%e7%9f%a5%e3%82%89%e3%81%9b-7/).
- Source (2026-12-19): [https://www.jra.go.jp/facilities/race/nakayama/](https://www.jra.go.jp/facilities/race/nakayama/).
- Source (2026-12-19): [https://www.kaetsunou.co.jp/company/sekaiisan/](https://www.kaetsunou.co.jp/company/sekaiisan/).
- Source (2026-12-19): [https://www.kakukyu.jp/](https://www.kakukyu.jp/).
- Source (2026-12-19): [https://www.kanagawaparks.com/verny-mikasa/mikasa/](https://www.kanagawaparks.com/verny-mikasa/mikasa/).
- Source (2026-12-19): [https://www.kanagawaparks.com/verny-mikasa/verny/](https://www.kanagawaparks.com/verny-mikasa/verny/).
- Source (2026-12-19): [https://www.karatsu-kankou.jp/en/spots/detail/4](https://www.karatsu-kankou.jp/en/spots/detail/4).
- Source (2026-12-19): [https://www.kawasaki-sym-hall.jp/](https://www.kawasaki-sym-hall.jp/).
- Source (2026-12-19): [https://www.kikkoman.com/en/culture/foodeducation/plant.html](https://www.kikkoman.com/en/culture/foodeducation/plant.html).
- Source (2026-12-19): [https://www.kikkoman.com/en/culture/soysaucemuseum/](https://www.kikkoman.com/en/culture/soysaucemuseum/).
- Source (2026-12-19): [https://www.kiseichu.org/](https://www.kiseichu.org/).
- Source (2026-12-19): [https://www.marinepia.or.jp/](https://www.marinepia.or.jp/).
- Source (2026-12-19): [https://www.matsudojinja.com/](https://www.matsudojinja.com/).
- Source (2026-12-19): [https://www.matsushima-kanko.com/miru/detail.php?id=137](https://www.matsushima-kanko.com/miru/detail.php?id=137).
- Source (2026-12-19): [https://www.mhi.com/expertise/museum/minatomirai](https://www.mhi.com/expertise/museum/minatomirai).
- Source (2026-12-19): [https://www.motomachi.or.jp/](https://www.motomachi.or.jp/).
- Source (2026-12-19): [https://www.museum.toyota.aichi.jp](https://www.museum.toyota.aichi.jp).
- Source (2026-12-19): [https://www.nagatoro.gr.jp/](https://www.nagatoro.gr.jp/).
- Source (2026-12-19): [https://www.nagoya-info.jp/en/spot/detail/33/](https://www.nagoya-info.jp/en/spot/detail/33/).
- Source (2026-12-19): [https://www.naritasan.or.jp/](https://www.naritasan.or.jp/).
- Source (2026-12-19): [https://www.neribun.or.jp/eng/museum.html](https://www.neribun.or.jp/eng/museum.html).
- Source (2026-12-19): [https://www.nippon-maru.or.jp/](https://www.nippon-maru.or.jp/).
- Source (2026-12-19): [https://www.nippon-maru.or.jp/port-museum/](https://www.nippon-maru.or.jp/port-museum/).
- Source (2026-12-19): [https://www.norimuseum.com/](https://www.norimuseum.com/).
- Source (2026-12-19): [https://www.openstreetmap.org/?mlat=34.242222&mlon=132.555389#map=17/34.242222/132.555389](https://www.openstreetmap.org/?mlat=34.242222&mlon=132.555389#map=17/34.242222/132.555389).
- Source (2026-12-19): [https://www.oze-fnd.or.jp/](https://www.oze-fnd.or.jp/).
- Source (2026-12-19): [https://www.pacifico.co.jp/english/floorguide/outdoor/tabid/513/Default.aspx](https://www.pacifico.co.jp/english/floorguide/outdoor/tabid/513/Default.aspx).
- Source (2026-12-19): [https://www.pen-kanagawa.ed.jp/kanazawabunko/kanazawa.htm](https://www.pen-kanagawa.ed.jp/kanazawabunko/kanazawa.htm).
- Source (2026-12-19): [https://www.premiumoutlets.co.jp/gotemba/](https://www.premiumoutlets.co.jp/gotemba/).
- Source (2026-12-19): [https://www.rekihaku.city.yokohama.jp/](https://www.rekihaku.city.yokohama.jp/).
- Source (2026-12-19): [https://www.rekihaku.gifu.gifu.jp/](https://www.rekihaku.gifu.gifu.jp/).
- Source (2026-12-19): [https://www.s-n-p.jp/shonankaigan_park/](https://www.s-n-p.jp/shonankaigan_park/).
- Source (2026-12-19): [https://www.saf.or.jp/arthall/](https://www.saf.or.jp/arthall/).
- Source (2026-12-19): [https://www.sagamiko-resort.jp/](https://www.sagamiko-resort.jp/).
- Source (2026-12-19): [https://www.sankeien.or.jp/](https://www.sankeien.or.jp/).
- Source (2026-12-19): [https://www.seibuen-yuuenchi.jp/](https://www.seibuen-yuuenchi.jp/).
- Source (2026-12-19): [https://www.setabun.or.jp/](https://www.setabun.or.jp/).
- Source (2026-12-19): [https://www.shibori-kaikan.com/](https://www.shibori-kaikan.com/).
- Source (2026-12-19): [https://www.shiden.yokohama/](https://www.shiden.yokohama/).
- Source (2026-12-19): [https://www.shinmeisha.or.jp/](https://www.shinmeisha.or.jp/).
- Source (2026-12-19): [https://www.shirahama-ryokan.jp/](https://www.shirahama-ryokan.jp/).
- Source (2026-12-19): [https://www.shirotori-garden.jp/english/](https://www.shirotori-garden.jp/english/).
- Source (2026-12-19): [https://www.shutoko.jp/fun/lightup/baybridge/](https://www.shutoko.jp/fun/lightup/baybridge/).
- Source (2026-12-19): [https://www.tabi-nanto.jp/archives/4497](https://www.tabi-nanto.jp/archives/4497).
- Source (2026-12-19): [https://www.tbt.gr.jp/](https://www.tbt.gr.jp/).
- Source (2026-12-19): [https://www.tef.or.jp/kopgp/](https://www.tef.or.jp/kopgp/).
- Source (2026-12-19): [https://www.tetsugakudo.jp/](https://www.tetsugakudo.jp/).
- Source (2026-12-19): [https://www.tokyo-airport-bldg.co.jp/en/](https://www.tokyo-airport-bldg.co.jp/en/).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index004.html](https://www.tokyo-park.or.jp/park/format/index004.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index005.html](https://www.tokyo-park.or.jp/park/format/index005.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index007.html](https://www.tokyo-park.or.jp/park/format/index007.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index017.html](https://www.tokyo-park.or.jp/park/format/index017.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index025.html](https://www.tokyo-park.or.jp/park/format/index025.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index041.html](https://www.tokyo-park.or.jp/park/format/index041.html).
- Source (2026-12-19): [https://www.toshima-kanko.jp/](https://www.toshima-kanko.jp/).
- Source (2026-12-19): [https://www.toshogu.or.jp/english/](https://www.toshogu.or.jp/english/).
- Source (2026-12-19): [https://www.toyota-stadium.co.jp/](https://www.toyota-stadium.co.jp/).
- Source (2026-12-19): [https://www.ukaimuseum.jp/](https://www.ukaimuseum.jp/).
- Source (2026-12-19): [https://www.umihotaru.com/](https://www.umihotaru.com/).
- Source (2026-12-19): [https://www.yokohama-anpanman.jp/](https://www.yokohama-anpanman.jp/).
- Source (2026-12-19): [https://www.yokosuka-moa.jp/](https://www.yokosuka-moa.jp/).
- Source (2026-12-19): [https://www.yumemizoo.com/](https://www.yumemizoo.com/).
- Source (2026-12-19): [https://yokohama.art.museum/](https://yokohama.art.museum/).

### atsuta-shrine-nagoya

- Changed paths: `relationships`.

### funabashi-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### gifu-city

- Changed paths: `relationships`, `recommendedVisitHours`, `durationMetadata`.

### gotemba-city

- Changed paths: `relationships`, `durationMetadata`.

### hamamatsu-city

- Changed paths: `relationships`, `recommendedVisitHours`, `durationMetadata`.

### ikebukuro-toshima

- Changed paths: `admission`.

### kisarazu-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### kyoto-imperial-palace

- Changed paths: `admission`.

### matsudo-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### nagano-kamikochi

- Changed paths: `admission`.

### nagoya-city

- Changed paths: `relationships`, `durationMetadata`.

### naritasan-park

- Changed paths: `admission`.

### niigata-city

- Changed paths: `relationships`.

### odaiba-minato

- Changed paths: `admission`.

### okazaki-city

- Changed paths: `relationships`, `recommendedVisitHours`, `durationMetadata`.

### oze-national-park

- Changed paths: `admission`.

### renkeiji

- Changed paths: `admission`.

### saitama-nagatoro

- Changed paths: `admission`.

### sasuke-inari-shrine

- Changed paths: `admission`.

### shinsho-ji

- Changed paths: `admission`.

### shizuoka-city

- Changed paths: `relationships`, `recommendedVisitHours`, `durationMetadata`.

### shonan-kaigan-park

- Changed paths: `admission`.

### toyota-city

- Changed paths: `relationships`, `recommendedVisitHours`, `durationMetadata`.

### nozuta-park

- Changed paths: `admission`.

### takao-599-museum

- Changed paths: `admission`.

### suwa-shrine-tachikawa

- Changed paths: `admission`.

### ritsuunkyo-viewpoint

- Changed paths: `admission`.

### shirahama-beach-adventure-world

- Changed paths: `admission`.

### shirahige-shrine-lake-biwa

- Changed paths: `admission`.

### nijinomatsubara-pine-grove

- Changed paths: `admission`.

### saigyo-modoshi-no-matsu

- Changed paths: `admission`.

### shibata-castle

- Changed paths: `admission`.

### saru-hashi

- Changed paths: `admission`.

### farm-tomita

- Changed paths: `admission`.

### shomyo-falls

- Changed paths: `admission`.

### shiraito-falls

- Changed paths: `admission`.

### kikkoman-soy-sauce-museum-noda

- Changed paths: `admission`.

### shirotori-garden

- Changed paths: `relationships`.

### sakurai-futamigaura-itoshima

- Changed paths: `admission`.

### oboke-koboke-gorges-tokushima

- Changed paths: `admission`.

### nakatsu-gorge-kochi

- Changed paths: `admission`.

### suganuma-gassho-village

- Changed paths: `admission`.

### furano-cheese-factory

- Changed paths: `admission`.

### jmsdf-kure-museum

- Changed paths: `admission`.

### meguro-parasitological-museum

- Changed paths: `admission`.

### meguro-sky-garden

- Changed paths: `admission`.

### tetsugakudo-park

- Changed paths: `admission`.

### nakano-shiki-no-mori-park

- Changed paths: `admission`.

### kinuta-park

- Changed paths: `admission`.

### gyosen-park

- Changed paths: `admission`.

### mizumoto-park

- Changed paths: `admission`.

### horikiri-irish-garden

- Changed paths: `admission`.

### shinagawa-historical-museum

- Changed paths: `admission`.

### haneda-airport-terminal-3-observation-deck

- Changed paths: `admission`.

### omori-nori-museum

- Changed paths: `admission`.

### arakawa-nature-park

- Changed paths: `admission`.

### shioiri-park

- Changed paths: `admission`.

### arakawa-furusato-museum

- Changed paths: `admission`.

### akatsuka-botanical-garden

- Changed paths: `admission`.

### toei-animation-museum

- Changed paths: `admission`.

### suginami-animation-museum

- Changed paths: `admission`.

### otaguro-park

- Changed paths: `admission`.

### komazawa-olympic-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### roka-koshun-en-garden

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### setagaya-literary-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### tamagawadai-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### setagaya-hachimangu-shrine

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### nerima-art-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### shakujii-castle

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### musashiseki-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### ota-city-local-history-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### omori-shell-mounds

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### ikegami-ume-garden

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### ojima-komatsugawa-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### shinozaki-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### shinkawa-senbonzakura

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### adachi-city-local-history-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### senju-ohashi-bridge

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### shobunuma-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### itabashi-city-historical-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### akatsuka-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### suginami-city-local-history-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### sankeien-garden

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-museum-of-art

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### osanbashi-terminal

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### harbor-view-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### motomachi-shopping-street

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### berrick-hall

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-tram-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-history-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### nippon-maru-memorial-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-port-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-anpanman-children-s-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### mitsubishi-minatomirai-industrial-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### nogeyama-zoo

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### iseyama-kotaijingu

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kanazawa-bunko

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### honmoku-sancho-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-doll-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-customs-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-port-opening-memorial-hall

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kishamichi-promenade

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### rinko-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-bay-bridge

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokohama-bay-side-marina

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### southern-beach-chigasaki

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### chigasaki-city-museum-of-art

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### chigasaki-city-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yokosuka-museum-of-art

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### mikasa-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### verny-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### dobuita-street

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kanagawa-prefectural-museum-of-natural-history

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### sagamihara-city-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### sagamihara-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### sagamihara-asamizo-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### lake-miyagase

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### tsukui-castle

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### sagamihara-hikawa-shrine

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### sagamiko-resort-mori-mori

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### yumemigasaki-zoological-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kawasaki-science-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kawasaki-racecourse

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### muza-kawasaki-symphony-hall

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kawasaki-art-center

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### todoroki-athletics-stadium

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### nikaryo-canal

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kawaguchi-city-green-center

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kawaguchi-science-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### cupola-kawaguchi

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kawaguchi-shrine

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### akayama-castle

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kawaguchi-auto-racecourse

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### tokorozawa-aviation-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### tokorozawa-sakura-town

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### seibuen-yuenchi

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### tokorozawa-shinmei-shrine

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### saitama-prefectural-museum-of-history-and-folklore

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### iwatsuki-castle

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### minuma-tsusenbori

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### saitama-arts-theater

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### jaxa-tsukuba-space-center

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### tsukuba-expo-center

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### utsunomiya-castle-ruins-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### hachimanyama-park

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### tochigi-prefectural-museum

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### kawasaki-marien

- Changed paths: `season`, `bestMonths`, `bestSeason`, `content`, `seasonMetadata`.

### umihotaru

- Changed paths: `(whole destination record)`.

### kisarazu-city-museum

- Changed paths: `(whole destination record)`.

### funabashi-city-museum

- Changed paths: `(whole destination record)`.

### funabashi-sanbanze-seaside-park

- Changed paths: `(whole destination record)`.

### funabashi-daijingu

- Changed paths: `(whole destination record)`.

### funabashi-racecourse

- Changed paths: `(whole destination record)`.

### lalaport-tokyo-bay

- Changed paths: `(whole destination record)`.

### nakayama-racecourse

- Changed paths: `(whole destination record)`.

### matsudo-city-museum

- Changed paths: `(whole destination record)`.

### matsudo-21st-century-forest-and-square

- Changed paths: `(whole destination record)`.

### matsudo-shrine

- Changed paths: `(whole destination record)`.

### gotemba-premium-outlets

- Changed paths: `(whole destination record)`.

### korankei-gorge

- Changed paths: `(whole destination record)`.

### toyota-municipal-museum-of-art

- Changed paths: `(whole destination record)`.

### sanshu-asuke-yashiki

- Changed paths: `(whole destination record)`.

### toyota-stadium

- Changed paths: `(whole destination record)`.

### gifu-city-museum-of-history

- Changed paths: `(whole destination record)`.

### nagaragawa-ukai-museum

- Changed paths: `(whole destination record)`.

### gifu-great-buddha

- Changed paths: `(whole destination record)`.

### hamamatsu-castle

- Changed paths: `(whole destination record)`.

### hamamatsu-flower-park

- Changed paths: `(whole destination record)`.

### hamamatsu-city-zoo

- Changed paths: `(whole destination record)`.

### nakatajima-sand-dunes

- Changed paths: `(whole destination record)`.

### kanzanji-onsen

- Changed paths: `(whole destination record)`.

### ryotanji-temple

- Changed paths: `(whole destination record)`.

### daijuji-temple

- Changed paths: `(whole destination record)`.

### hatcho-miso-no-sato

- Changed paths: `(whole destination record)`.

### okazaki-city-museum-of-art

- Changed paths: `(whole destination record)`.

### kunozan-toshogu-shrine

- Changed paths: `(whole destination record)`.

### nihondaira

- Changed paths: `(whole destination record)`.

### shizuoka-sengen-shrine

- Changed paths: `(whole destination record)`.

### shizuoka-city-museum-of-art

- Changed paths: `(whole destination record)`.

### mariko-juku

- Changed paths: `(whole destination record)`.

### niigata-city-aquarium-marinepia

- Changed paths: `(whole destination record)`.

### niigata-furusato-village

- Changed paths: `(whole destination record)`.

### niigata-city-art-museum

- Changed paths: `(whole destination record)`.

### port-of-nagoya-public-aquarium

- Changed paths: `(whole destination record)`.

### shikemichi

- Changed paths: `(whole destination record)`.

### tsuruma-park

- Changed paths: `(whole destination record)`.

### meijo-park

- Changed paths: `(whole destination record)`.

### arimatsu-shibori-museum

- Changed paths: `(whole destination record)`.

### nagoya-city-archives

- Changed paths: `(whole destination record)`.

## 55. KAI-565 — Add 47 city-coverage places in Kansai, Chugoku, Kyushu, Hokkaido and Tohoku

- Date: 2026-12-19.
- Reason: Add 47 published places across sixteen city hubs (Sakai, Himeji, Osaka, Okayama, Shimonoseki, Kurashiki, Hiroshima, Kumamoto, Kitakyushu, Kagoshima, Miyazaki, Asahikawa, Sapporo, Koriyama, Akita and Fukushima) so each exceeds 1.0 place per 100,000 residents, using official/municipal visitor information, licensed Wikimedia Commons images, refreshed hub featured sights and regenerated outputs. Admissions are recorded where primary official evidence verified free/paid/open-area facts; unsupported entries remain unavailable/source_missing. Review fixes: correct English a/an articles; restore strict kai564 assertions with separate KAI-565 branch; neutralize unsourced KAI-565 reservation claims; set honmyoji-temple admission unavailable; update open-area officialWebsite/source URLs to specific official/tourism pages; drop placeholder opening-hours metadata.
- Related PR: KAI-565 (Local work).
- Canonical SHA-256: `4da75e1a5786` → `1751a9f0cbd7`.
- Revert: no.

- Source (2026-12-19): [https://80000.or.jp/](https://80000.or.jp/).
- Source (2026-12-19): [https://daijuji.jp/](https://daijuji.jp/).
- Source (2026-12-19): [https://dobuita-st.com/](https://dobuita-st.com/).
- Source (2026-12-19): [https://e-flowerpark.com/](https://e-flowerpark.com/).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/%C5%8Cjima_Komatsugawa_Park](https://en.wikipedia.org/wiki/%C5%8Cjima_Komatsugawa_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/%C5%8Csanbashi_Pier](https://en.wikipedia.org/wiki/%C5%8Csanbashi_Pier).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Akatsuka_Park](https://en.wikipedia.org/wiki/Akatsuka_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Amerikamura](https://en.wikipedia.org/wiki/Amerikamura).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Bicycle_museum](https://en.wikipedia.org/wiki/Bicycle_museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Daiju-ji](https://en.wikipedia.org/wiki/Daiju-ji).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Funabashi_Racecourse](https://en.wikipedia.org/wiki/Funabashi_Racecourse).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Gifu_City_Museum_of_History](https://en.wikipedia.org/wiki/Gifu_City_Museum_of_History).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Gifu_Great_Buddha](https://en.wikipedia.org/wiki/Gifu_Great_Buddha).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Gotemba_Premium_Outlets](https://en.wikipedia.org/wiki/Gotemba_Premium_Outlets).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Hamamatsu_Castle](https://en.wikipedia.org/wiki/Hamamatsu_Castle).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Harbor_View_Park_(Yokohama)](<https://en.wikipedia.org/wiki/Harbor_View_Park_(Yokohama)>).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Himeji_Central_Park](https://en.wikipedia.org/wiki/Himeji_Central_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Hiroshima_City_Museum_of_Contemporary_Art](https://en.wikipedia.org/wiki/Hiroshima_City_Museum_of_Contemporary_Art).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Hitsujigaoka_Observation_Hill](https://en.wikipedia.org/wiki/Hitsujigaoka_Observation_Hill).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/K%C5%8Driyama_City_Museum_of_Art](https://en.wikipedia.org/wiki/K%C5%8Driyama_City_Museum_of_Art).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kagoshima_City](https://en.wikipedia.org/wiki/Kagoshima_City).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kanagawa_Prefectural_Museum_of_Natural_History](https://en.wikipedia.org/wiki/Kanagawa_Prefectural_Museum_of_Natural_History).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kanazawa_Bunko](https://en.wikipedia.org/wiki/Kanazawa_Bunko).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kat%C5%8D_Shrine](https://en.wikipedia.org/wiki/Kat%C5%8D_Shrine).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kawaguchi_Green_Center](https://en.wikipedia.org/wiki/Kawaguchi_Green_Center).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kawasaki_Racecourse](https://en.wikipedia.org/wiki/Kawasaki_Racecourse).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kitakyushu_City](https://en.wikipedia.org/wiki/Kitakyushu_City).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kitakyushu_Municipal_Museum_of_Art](https://en.wikipedia.org/wiki/Kitakyushu_Municipal_Museum_of_Art).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kokura_Castle](https://en.wikipedia.org/wiki/Kokura_Castle).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Komazawa_Olympic_Park](https://en.wikipedia.org/wiki/Komazawa_Olympic_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kumamoto_City](https://en.wikipedia.org/wiki/Kumamoto_City).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kumamoto_City_Zoological_and_Botanical_Gardens](https://en.wikipedia.org/wiki/Kumamoto_City_Zoological_and_Botanical_Gardens).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Kun%C5%8Dzan_T%C5%8Dsh%C5%8D-g%C5%AB](https://en.wikipedia.org/wiki/Kun%C5%8Dzan_T%C5%8Dsh%C5%8D-g%C5%AB).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Lake_Sagami_Pleasure_Forest](https://en.wikipedia.org/wiki/Lake_Sagami_Pleasure_Forest).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Mariko-juku](https://en.wikipedia.org/wiki/Mariko-juku).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Meij%C5%8D_Park](https://en.wikipedia.org/wiki/Meij%C5%8D_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Mikasa_Park](https://en.wikipedia.org/wiki/Mikasa_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Mitsubishi_Minatomirai_Industrial_Museum](https://en.wikipedia.org/wiki/Mitsubishi_Minatomirai_Industrial_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Miyazaki_City](https://en.wikipedia.org/wiki/Miyazaki_City).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Moerenuma_Park](https://en.wikipedia.org/wiki/Moerenuma_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Musashi-Seki_Park](https://en.wikipedia.org/wiki/Musashi-Seki_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Muza_Kawasaki_Symphony_Hall](https://en.wikipedia.org/wiki/Muza_Kawasaki_Symphony_Hall).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/My%C5%8Dkoku-ji](https://en.wikipedia.org/wiki/My%C5%8Dkoku-ji).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nagoya_City_Archives](https://en.wikipedia.org/wiki/Nagoya_City_Archives).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nakatajima_Sand_Dunes](https://en.wikipedia.org/wiki/Nakatajima_Sand_Dunes).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nakayama_Racecourse](https://en.wikipedia.org/wiki/Nakayama_Racecourse).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nansh%C5%AB-ji](https://en.wikipedia.org/wiki/Nansh%C5%AB-ji).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nihondaira](https://en.wikipedia.org/wiki/Nihondaira).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nippon_Maru_Memorial_Park](https://en.wikipedia.org/wiki/Nippon_Maru_Memorial_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Nogeyama_Zoo](https://en.wikipedia.org/wiki/Nogeyama_Zoo).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Okayama_Prefectural_Museum](https://en.wikipedia.org/wiki/Okayama_Prefectural_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Okurayama_Ski_Jump_Stadium](https://en.wikipedia.org/wiki/Okurayama_Ski_Jump_Stadium).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Old_Sakai_Lighthouse](https://en.wikipedia.org/wiki/Old_Sakai_Lighthouse).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Omori_Shell_Mounds](https://en.wikipedia.org/wiki/Omori_Shell_Mounds).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Osaka_Museum_of_History](https://en.wikipedia.org/wiki/Osaka_Museum_of_History).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Osaka_Museum_of_Natural_History](https://en.wikipedia.org/wiki/Osaka_Museum_of_Natural_History).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Osaka_Science_Museum](https://en.wikipedia.org/wiki/Osaka_Science_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Port_of_Nagoya_Public_Aquarium](https://en.wikipedia.org/wiki/Port_of_Nagoya_Public_Aquarium).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Saitama_Prefectural_Museum_of_History_and_Folklore](https://en.wikipedia.org/wiki/Saitama_Prefectural_Museum_of_History_and_Folklore).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Sankei-en](https://en.wikipedia.org/wiki/Sankei-en).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Sapporo_Maruyama_Zoo](https://en.wikipedia.org/wiki/Sapporo_Maruyama_Zoo).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Setagaya_Literary_Museum](https://en.wikipedia.org/wiki/Setagaya_Literary_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Shakujii_Castle](https://en.wikipedia.org/wiki/Shakujii_Castle).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Shizuoka_Sengen_Shrine](https://en.wikipedia.org/wiki/Shizuoka_Sengen_Shrine).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Takino_Suzuran_Hillside_National_Government_Park](https://en.wikipedia.org/wiki/Takino_Suzuran_Hillside_National_Government_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tamagawadai_Park](https://en.wikipedia.org/wiki/Tamagawadai_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Terukuni_shrine](https://en.wikipedia.org/wiki/Terukuni_shrine).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tochigi_Prefectural_Museum](https://en.wikipedia.org/wiki/Tochigi_Prefectural_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tokorozawa_Aviation_Museum](https://en.wikipedia.org/wiki/Tokorozawa_Aviation_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tokorozawa_Sakura_Town](https://en.wikipedia.org/wiki/Tokorozawa_Sakura_Town).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tokorozawa_Shinmei_Shrine](https://en.wikipedia.org/wiki/Tokorozawa_Shinmei_Shrine).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Toyota_Municipal_Museum_of_Art](https://en.wikipedia.org/wiki/Toyota_Municipal_Museum_of_Art).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Toyota_Stadium_(Japan)](<https://en.wikipedia.org/wiki/Toyota_Stadium_(Japan)>).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tsukuba_Space_Center](https://en.wikipedia.org/wiki/Tsukuba_Space_Center).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Tsuruma_Park](https://en.wikipedia.org/wiki/Tsuruma_Park).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Uvance_Todoroki_Stadium_by_Fujitsu](https://en.wikipedia.org/wiki/Uvance_Todoroki_Stadium_by_Fujitsu).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Anpanman_Children's_Museum_%26_Mall](https://en.wikipedia.org/wiki/Yokohama_Anpanman_Children's_Museum_%26_Mall).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Bay_Bridge](https://en.wikipedia.org/wiki/Yokohama_Bay_Bridge).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_History_Museum](https://en.wikipedia.org/wiki/Yokohama_History_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Museum_of_Art](https://en.wikipedia.org/wiki/Yokohama_Museum_of_Art).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokohama_Port_Museum](https://en.wikipedia.org/wiki/Yokohama_Port_Museum).
- Source (2026-12-19): [https://en.wikipedia.org/wiki/Yokosuka_Museum_of_Art](https://en.wikipedia.org/wiki/Yokosuka_Museum_of_Art).
- Source (2026-12-19): [https://greencenter.1110city.com](https://greencenter.1110city.com).
- Source (2026-12-19): [https://hamadera.osaka-park.or.jp/](https://hamadera.osaka-park.or.jp/).
- Source (2026-12-19): [https://hamazoo.net/](https://hamazoo.net/).
- Source (2026-12-19): [https://hatimanyama.jp/](https://hatimanyama.jp/).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%8B%E3%82%8F%E3%81%95%E3%81%8D%E5%AE%99%E3%81%A8%E7%B7%91%E3%81%AE%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%81%8B%E3%82%8F%E3%81%95%E3%81%8D%E5%AE%99%E3%81%A8%E7%B7%91%E3%81%AE%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%8C%E3%81%BF%E6%B9%96MORI_MORI](https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%8C%E3%81%BF%E6%B9%96MORI_MORI).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%A3%E3%81%BD%E3%82%8D%E7%BE%8A%E3%83%B6%E4%B8%98%E5%B1%95%E6%9C%9B%E5%8F%B0](https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%A3%E3%81%BD%E3%82%8D%E7%BE%8A%E3%83%B6%E4%B8%98%E5%B1%95%E6%9C%9B%E5%8F%B0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%97%E3%82%87%E3%81%86%E3%81%B6%E6%B2%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%81%97%E3%82%87%E3%81%86%E3%81%B6%E6%B2%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%A4%E3%81%8F%E3%81%B0%E3%82%A8%E3%82%AD%E3%82%B9%E3%83%9D%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E3%81%A4%E3%81%8F%E3%81%B0%E3%82%A8%E3%82%AD%E3%82%B9%E3%83%9D%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%A8%E3%81%93%E3%82%8D%E3%81%96%E3%82%8F%E3%82%B5%E3%82%AF%E3%83%A9%E3%82%BF%E3%82%A6%E3%83%B3](https://ja.wikipedia.org/wiki/%E3%81%A8%E3%81%93%E3%82%8D%E3%81%96%E3%82%8F%E3%82%B5%E3%82%AF%E3%83%A9%E3%82%BF%E3%82%A6%E3%83%B3).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%81%A9%E3%81%B6%E6%9D%BF%E9%80%9A%E3%82%8A](https://ja.wikipedia.org/wiki/%E3%81%A9%E3%81%B6%E6%9D%BF%E9%80%9A%E3%82%8A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%89%E3%82%89%E3%81%BD%E3%83%BC%E3%81%A8TOKYO-BAY](https://ja.wikipedia.org/wiki/%E3%82%89%E3%82%89%E3%81%BD%E3%83%BC%E3%81%A8TOKYO-BAY).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%A2%E3%83%A1%E3%83%AA%E3%82%AB%E6%9D%91](https://ja.wikipedia.org/wiki/%E3%82%A2%E3%83%A1%E3%83%AA%E3%82%AB%E6%9D%91).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%AB%E3%82%AF%E3%82%AD%E3%83%A5%E3%83%BC](https://ja.wikipedia.org/wiki/%E3%82%AB%E3%82%AF%E3%82%AD%E3%83%A5%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%83%E3%82%BA%E3%83%97%E3%83%A9%E3%82%B6%E5%A4%A7%E9%98%AA](https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%83%E3%82%BA%E3%83%97%E3%83%A9%E3%82%B6%E5%A4%A7%E9%98%AA).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%A5%E3%83%9D%E3%83%BB%E3%83%A9](https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%A5%E3%83%9D%E3%83%BB%E3%83%A9).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%82%B5%E3%82%B6%E3%83%B3%E3%83%93%E3%83%BC%E3%83%81%E3%81%A1%E3%81%8C%E3%81%95%E3%81%8D](https://ja.wikipedia.org/wiki/%E3%82%B5%E3%82%B6%E3%83%B3%E3%83%93%E3%83%BC%E3%83%81%E3%81%A1%E3%81%8C%E3%81%95%E3%81%8D).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%99%E3%83%BC%E3%83%AA%E3%83%83%E3%82%AF%E3%83%BB%E3%83%9B%E3%83%BC%E3%83%AB](https://ja.wikipedia.org/wiki/%E3%83%99%E3%83%BC%E3%83%AA%E3%83%83%E3%82%AF%E3%83%BB%E3%83%9B%E3%83%BC%E3%83%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B6%E5%B7%9D%E5%B4%8E%E3%82%B7%E3%83%B3%E3%83%95%E3%82%A9%E3%83%8B%E3%83%BC%E3%83%9B%E3%83%BC%E3%83%AB](https://ja.wikipedia.org/wiki/%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B6%E5%B7%9D%E5%B4%8E%E3%82%B7%E3%83%B3%E3%83%95%E3%82%A9%E3%83%8B%E3%83%BC%E3%83%9B%E3%83%BC%E3%83%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%A2%E3%82%A8%E3%83%AC%E6%B2%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%83%A2%E3%82%A8%E3%83%AC%E6%B2%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E3%83%B4%E3%82%A7%E3%83%AB%E3%83%8B%E3%83%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%83%B4%E3%82%A7%E3%83%AB%E3%83%8B%E3%83%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E5%B7%9E%E8%B6%B3%E5%8A%A9%E5%B1%8B%E6%95%B7](https://ja.wikipedia.org/wiki/%E4%B8%89%E5%B7%9E%E8%B6%B3%E5%8A%A9%E5%B1%8B%E6%95%B7).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E6%BA%AA%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%89%E6%BA%AA%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E7%95%AA%E7%80%AC](https://ja.wikipedia.org/wiki/%E4%B8%89%E7%95%AA%E7%80%AC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E7%AC%A0%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%89%E7%AC%A0%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%89%E8%8F%B1%E3%81%BF%E3%81%AA%E3%81%A8%E3%81%BF%E3%82%89%E3%81%84%E6%8A%80%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%89%E8%8F%B1%E3%81%BF%E3%81%AA%E3%81%A8%E3%81%BF%E3%82%89%E3%81%84%E6%8A%80%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%8B%E9%96%A2%E5%B8%82%E7%AB%8B%E3%81%97%E3%82%82%E3%81%AE%E3%81%9B%E3%81%8D%E6%B0%B4%E6%97%8F%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%8B%E9%96%A2%E5%B8%82%E7%AB%8B%E3%81%97%E3%82%82%E3%81%AE%E3%81%9B%E3%81%8D%E6%B0%B4%E6%97%8F%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E5%85%AB%E5%B9%A1%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E5%85%AB%E5%B9%A1%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E6%96%87%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E6%96%87%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E5%B1%B1%E7%AB%B6%E9%A6%AC%E5%A0%B4](https://ja.wikipedia.org/wiki/%E4%B8%AD%E5%B1%B1%E7%AB%B6%E9%A6%AC%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E7%94%B0%E5%B3%B6%E7%A0%82%E4%B8%98](https://ja.wikipedia.org/wiki/%E4%B8%AD%E7%94%B0%E5%B3%B6%E7%A0%82%E4%B8%98).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%B9%85%E8%83%BD%E5%B1%B1%E6%9D%B1%E7%85%A7%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%B9%85%E8%83%BD%E5%B1%B1%E6%9D%B1%E7%85%A7%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%BA%8C%E3%83%B6%E9%A0%98%E7%94%A8%E6%B0%B4](https://ja.wikipedia.org/wiki/%E4%BA%8C%E3%83%B6%E9%A0%98%E7%94%A8%E6%B0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%8B%A2%E5%B1%B1%E7%9A%87%E5%A4%A7%E7%A5%9E%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%8B%A2%E5%B1%B1%E7%9A%87%E5%A4%A7%E7%A5%9E%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%80%89%E6%95%B7%E3%82%A2%E3%82%A4%E3%83%93%E3%83%BC%E3%82%B9%E3%82%AF%E3%82%A8%E3%82%A2](https://ja.wikipedia.org/wiki/%E5%80%89%E6%95%B7%E3%82%A2%E3%82%A4%E3%83%93%E3%83%BC%E3%82%B9%E3%82%AF%E3%82%A8%E3%82%A2).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%85%83%E7%94%BA%E5%95%86%E5%BA%97%E8%A1%97](https://ja.wikipedia.org/wiki/%E5%85%83%E7%94%BA%E5%95%86%E5%BA%97%E8%A1%97).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%85%AB%E5%B9%A1%E5%B1%B1%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%85%AB%E5%B9%A1%E5%B1%B1%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%8A%A0%E8%97%A4%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%8A%A0%E8%97%A4%E7%A5%9E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%8C%97%E4%B9%9D%E5%B7%9E%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%8C%97%E4%B9%9D%E5%B7%9E%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E5%A4%A7%E6%A9%8B](https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E5%A4%A7%E6%A9%8B).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%8D%97%E5%AE%97%E5%AF%BA](https://ja.wikipedia.org/wiki/%E5%8D%97%E5%AE%97%E5%AF%BA).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82%E5%B8%82%E6%94%BF%E8%B3%87%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82%E5%B8%82%E6%94%BF%E8%B3%87%E6%96%99%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E6%B8%AF%E6%B0%B4%E6%97%8F%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E6%B8%AF%E6%B0%B4%E6%97%8F%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%9F%8E%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%9F%8E%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%9B%9B%E9%96%93%E9%81%93](https://ja.wikipedia.org/wiki/%E5%9B%9B%E9%96%93%E9%81%93).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%9F%BC%E7%8E%89%E7%9C%8C%E7%AB%8B%E6%AD%B4%E5%8F%B2%E3%81%A8%E6%B0%91%E4%BF%97%E3%81%AE%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%9F%BC%E7%8E%89%E7%9C%8C%E7%AB%8B%E6%AD%B4%E5%8F%B2%E3%81%A8%E6%B0%91%E4%BF%97%E3%81%AE%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%9A%E6%91%A9%E5%B7%9D%E5%8F%B0%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%9A%E6%91%A9%E5%B7%9D%E5%8F%B0%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A2%E8%A6%8B%E3%83%B6%E5%B4%8E%E5%8B%95%E7%89%A9%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A2%E8%A6%8B%E3%83%B6%E5%B4%8E%E5%8B%95%E7%89%A9%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E3%81%95%E3%82%93%E6%A9%8B](https://ja.wikipedia.org/wiki/%E5%A4%A7%E3%81%95%E3%82%93%E6%A9%8B).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E4%BB%99%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E4%BB%99%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%80%89%E5%B1%B1%E3%82%B8%E3%83%A3%E3%83%B3%E3%83%97%E7%AB%B6%E6%8A%80%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%80%89%E5%B1%B1%E3%82%B8%E3%83%A3%E3%83%B3%E3%83%97%E7%AB%B6%E6%8A%80%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B3%B6%E5%B0%8F%E6%9D%BE%E5%B7%9D%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B3%B6%E5%B0%8F%E6%9D%BE%E5%B7%9D%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E8%B2%9D%E5%A1%9A](https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E8%B2%9D%E5%A1%9A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A8%B9%E5%AF%BA](https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A8%B9%E5%AF%BA).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E5%B8%82%E7%AB%8B%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E5%B8%82%E7%AB%8B%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E5%B8%82%E7%AB%8B%E8%87%AA%E7%84%B6%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E5%B8%82%E7%AB%8B%E8%87%AA%E7%84%B6%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A6%99%E5%9B%BD%E5%AF%BA](https://ja.wikipedia.org/wiki/%E5%A6%99%E5%9B%BD%E5%AF%BA).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A7%AB%E8%B7%AF%E3%82%BB%E3%83%B3%E3%83%88%E3%83%A9%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E5%A7%AB%E8%B7%AF%E3%82%BB%E3%83%B3%E3%83%88%E3%83%A9%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%A7%AB%E8%B7%AF%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A7%AB%E8%B7%AF%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E5%9F%8E%E5%9D%80%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E5%9F%8E%E5%9D%80%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%AE%9A%E5%B1%B1%E6%B8%93%E6%B8%A9%E6%B3%89](https://ja.wikipedia.org/wiki/%E5%AE%9A%E5%B1%B1%E6%B8%93%E6%B8%A9%E6%B3%89).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%AE%AE%E3%83%B6%E7%80%AC%E6%B9%96](https://ja.wikipedia.org/wiki/%E5%AE%AE%E3%83%B6%E7%80%AC%E6%B9%96).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%AE%AE%E5%B4%8E%E5%B8%82%E3%83%95%E3%82%A7%E3%83%8B%E3%83%83%E3%82%AF%E3%82%B9%E8%87%AA%E7%84%B6%E5%8B%95%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%AE%AE%E5%B4%8E%E5%B8%82%E3%83%95%E3%82%A7%E3%83%8B%E3%83%83%E3%82%AF%E3%82%B9%E8%87%AA%E7%84%B6%E5%8B%95%E7%89%A9%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B0%8F%E5%80%89%E5%9F%8E](https://ja.wikipedia.org/wiki/%E5%B0%8F%E5%80%89%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B2%90%E9%98%9C%E5%A4%A7%E4%BB%8F](https://ja.wikipedia.org/wiki/%E5%B2%90%E9%98%9C%E5%A4%A7%E4%BB%8F).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B2%90%E9%98%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B2%90%E9%98%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B2%A1%E5%B1%B1%E7%9C%8C%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B2%A1%E5%B1%B1%E7%9C%8C%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B2%A1%E5%B4%8E%E5%B8%82%E7%BE%8E%E8%A1%93%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B2%A1%E5%B4%8E%E5%B8%82%E7%BE%8E%E8%A1%93%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B2%A9%E6%A7%BB%E5%9F%8E](https://ja.wikipedia.org/wiki/%E5%B2%A9%E6%A7%BB%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E3%82%AA%E3%83%BC%E3%83%88%E3%83%AC%E3%83%BC%E3%82%B9%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E3%82%AA%E3%83%BC%E3%83%88%E3%83%AC%E3%83%BC%E3%82%B9%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E3%82%B0%E3%83%AA%E3%83%BC%E3%83%B3%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E3%82%B0%E3%83%AA%E3%83%BC%E3%83%B3%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E5%B8%82%E7%AB%8B%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E7%A5%9E%E7%A4%BE_(%E5%B7%9D%E5%8F%A3%E5%B8%82)](<https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%8F%A3%E7%A5%9E%E7%A4%BE_(%E5%B7%9D%E5%8F%A3%E5%B8%82)>).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E3%83%9E%E3%83%AA%E3%82%A8%E3%83%B3](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E3%83%9E%E3%83%AA%E3%82%A8%E3%83%B3).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E5%B8%82%E3%82%A2%E3%83%BC%E3%83%88%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E5%B8%82%E3%82%A2%E3%83%BC%E3%83%88%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E7%AB%B6%E9%A6%AC%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%B7%9D%E5%B4%8E%E7%AB%B6%E9%A6%AC%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B8%83%E5%BC%95%E9%AB%98%E5%8E%9F](https://ja.wikipedia.org/wiki/%E5%B8%83%E5%BC%95%E9%AB%98%E5%8E%9F).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%B9%B3%E5%B0%BE%E5%8F%B0](https://ja.wikipedia.org/wiki/%E5%B9%B3%E5%B0%BE%E5%8F%B0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%BA%83%E5%B3%B6%E5%B8%82%E7%8F%BE%E4%BB%A3%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%BA%83%E5%B3%B6%E5%B8%82%E7%8F%BE%E4%BB%A3%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%BD%A9%E3%81%AE%E5%9B%BD%E3%81%95%E3%81%84%E3%81%9F%E3%81%BE%E8%8A%B8%E8%A1%93%E5%8A%87%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%BD%A9%E3%81%AE%E5%9B%BD%E3%81%95%E3%81%84%E3%81%9F%E3%81%BE%E8%8A%B8%E8%A1%93%E5%8A%87%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E5%BE%A1%E6%AE%BF%E5%A0%B4%E3%83%97%E3%83%AC%E3%83%9F%E3%82%A2%E3%83%A0%E3%83%BB%E3%82%A2%E3%82%A6%E3%83%88%E3%83%AC%E3%83%83%E3%83%88](https://ja.wikipedia.org/wiki/%E5%BE%A1%E6%AE%BF%E5%A0%B4%E3%83%97%E3%83%AC%E3%83%9F%E3%82%A2%E3%83%A0%E3%83%BB%E3%82%A2%E3%82%A6%E3%83%88%E3%83%AC%E3%83%83%E3%83%88).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%84%8F%E5%AF%8C%E6%AF%94%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E6%84%8F%E5%AF%8C%E6%AF%94%E7%A5%9E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%89%80%E6%B2%A2%E8%88%AA%E7%A9%BA%E7%99%BA%E7%A5%A5%E8%A8%98%E5%BF%B5%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%89%80%E6%B2%A2%E8%88%AA%E7%A9%BA%E7%99%BA%E7%A5%A5%E8%A8%98%E5%BF%B5%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%89%80%E6%BE%A4%E7%A5%9E%E6%98%8E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E6%89%80%E6%BE%A4%E7%A5%9E%E6%98%8E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%89%8B%E6%9F%84%E5%B1%B1%E5%B9%B3%E5%92%8C%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%89%8B%E6%9F%84%E5%B1%B1%E5%B9%B3%E5%92%8C%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%96%B0%E5%B7%9D%E5%8D%83%E6%9C%AC%E6%A1%9C](https://ja.wikipedia.org/wiki/%E6%96%B0%E5%B7%9D%E5%8D%83%E6%9C%AC%E6%A1%9C).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%96%B0%E6%BD%9F%E5%B8%82%E6%B0%B4%E6%97%8F%E9%A4%A8_%E3%83%9E%E3%83%AA%E3%83%B3%E3%83%94%E3%82%A2%E6%97%A5%E6%9C%AC%E6%B5%B7](https://ja.wikipedia.org/wiki/%E6%96%B0%E6%BD%9F%E5%B8%82%E6%B0%B4%E6%97%8F%E9%A4%A8_%E3%83%9E%E3%83%AA%E3%83%B3%E3%83%94%E3%82%A2%E6%97%A5%E6%9C%AC%E6%B5%B7).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%96%B0%E6%BD%9F%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%96%B0%E6%BD%9F%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E4%B8%B8%E3%83%A1%E3%83%A2%E3%83%AA%E3%82%A2%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E4%B8%B8%E3%83%A1%E3%83%A2%E3%83%AA%E3%82%A2%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E5%B9%B3](https://ja.wikipedia.org/wiki/%E6%97%A5%E6%9C%AC%E5%B9%B3).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%97%A7%E5%A0%BA%E7%87%88%E5%8F%B0](https://ja.wikipedia.org/wiki/%E6%97%A7%E5%A0%BA%E7%87%88%E5%8F%B0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%97%AD%E5%B7%9D%E5%B8%82%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%97%AD%E5%B7%9D%E5%B8%82%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9C%89%E6%9D%BE%E3%83%BB%E9%B3%B4%E6%B5%B7%E7%B5%9E%E4%BC%9A%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9C%89%E6%9D%BE%E3%83%BB%E9%B3%B4%E6%B5%B7%E7%B5%9E%E4%BC%9A%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9C%A8%E6%9B%B4%E6%B4%A5%E5%B8%82%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8%E9%87%91%E3%81%AE%E3%81%99%E3%81%9A](https://ja.wikipedia.org/wiki/%E6%9C%A8%E6%9B%B4%E6%B4%A5%E5%B8%82%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8%E9%87%91%E3%81%AE%E3%81%99%E3%81%9A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9C%AC%E5%A6%99%E5%AF%BA_(%E7%86%8A%E6%9C%AC%E5%B8%82)](<https://ja.wikipedia.org/wiki/%E6%9C%AC%E5%A6%99%E5%AF%BA_(%E7%86%8A%E6%9C%AC%E5%B8%82)>).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9C%AC%E7%89%A7%E5%B1%B1%E9%A0%82%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%9C%AC%E7%89%A7%E5%B1%B1%E9%A0%82%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9C%AD%E5%B9%8C%E5%B8%82%E5%86%86%E5%B1%B1%E5%8B%95%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%9C%AD%E5%B9%8C%E5%B8%82%E5%86%86%E5%B1%B1%E5%8B%95%E7%89%A9%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%89%E4%B8%A6%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E9%83%BD%E7%AB%8B%E8%B5%A4%E5%A1%9A%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E9%83%BD%E7%AB%8B%E8%B5%A4%E5%A1%9A%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%BE%E6%88%B8%E5%B8%82%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%BE%E6%88%B8%E5%B8%82%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%BE%E6%88%B8%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E6%9D%BE%E6%88%B8%E7%A5%9E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%9D%BF%E6%A9%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A0%83%E6%9C%A8%E7%9C%8C%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A0%83%E6%9C%A8%E7%9C%8C%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%81%BF%E3%81%AA%E3%81%A8%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%81%BF%E3%81%AA%E3%81%A8%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%82%A2%E3%83%B3%E3%83%91%E3%83%B3%E3%83%9E%E3%83%B3%E3%81%93%E3%81%A9%E3%82%82%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%82%A2%E3%83%B3%E3%83%91%E3%83%B3%E3%83%9E%E3%83%B3%E3%81%93%E3%81%A9%E3%82%82%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%82%B5%E3%82%A4%E3%83%89%E3%83%9E%E3%83%AA%E3%83%BC%E3%83%8A](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%82%B5%E3%82%A4%E3%83%89%E3%83%9E%E3%83%AA%E3%83%BC%E3%83%8A).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%83%96%E3%83%AA%E3%83%83%E3%82%B8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E3%83%99%E3%82%A4%E3%83%96%E3%83%AA%E3%83%83%E3%82%B8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E4%BA%BA%E5%BD%A2%E3%81%AE%E5%AE%B6](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E4%BA%BA%E5%BD%A2%E3%81%AE%E5%AE%B6).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%96%8B%E6%B8%AF%E8%A8%98%E5%BF%B5%E4%BC%9A%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%96%8B%E6%B8%AF%E8%A8%98%E5%BF%B5%E4%BC%9A%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%9B%BB%E4%BF%9D%E5%AD%98%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E5%B8%82%E9%9B%BB%E4%BF%9D%E5%AD%98%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%A8%8E%E9%96%A2](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%A8%8E%E9%96%A2).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E6%B5%9C%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%A8%AA%E9%A0%88%E8%B3%80%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E6%A8%AA%E9%A0%88%E8%B3%80%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%AD%A6%E8%94%B5%E9%96%A2%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%AD%A6%E8%94%B5%E9%96%A2%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B0%B7%E5%B7%9D%E7%A5%9E%E7%A4%BE_(%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82)](<https://ja.wikipedia.org/wiki/%E6%B0%B7%E5%B7%9D%E7%A5%9E%E7%A4%BE_(%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82)>).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%9F%E6%B4%A5%E6%B9%96](https://ja.wikipedia.org/wiki/%E6%B1%9F%E6%B4%A5%E6%B9%96).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%A0%E4%B8%8A%E6%A2%85%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B1%A0%E4%B8%8A%E6%A2%85%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%A0%E7%94%B0%E5%8B%95%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B1%A0%E7%94%B0%E5%8B%95%E7%89%A9%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B1%BD%E8%BB%8A%E9%81%93](https://ja.wikipedia.org/wiki/%E6%B1%BD%E8%BB%8A%E9%81%93).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B3%95%E5%96%84%E5%AF%BA](https://ja.wikipedia.org/wiki/%E6%B3%95%E5%96%84%E5%AF%BA).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B4%A5%E4%B9%85%E4%BA%95%E5%9F%8E](https://ja.wikipedia.org/wiki/%E6%B4%A5%E4%B9%85%E4%BA%95%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B5%9C%E5%AF%BA%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B5%9C%E5%AF%BA%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%9F%8E](https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%B8%82%E3%83%95%E3%83%A9%E3%83%AF%E3%83%BC%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%B8%82%E3%83%95%E3%83%A9%E3%83%AF%E3%83%BC%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%B8%82%E5%8B%95%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B5%9C%E6%9D%BE%E5%B8%82%E5%8B%95%E7%89%A9%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B5%B7%E3%81%BB%E3%81%9F%E3%82%8B%E3%83%91%E3%83%BC%E3%82%AD%E3%83%B3%E3%82%B0%E3%82%A8%E3%83%AA%E3%82%A2](https://ja.wikipedia.org/wiki/%E6%B5%B7%E3%81%BB%E3%81%9F%E3%82%8B%E3%83%91%E3%83%BC%E3%82%AD%E3%83%B3%E3%82%B0%E3%82%A8%E3%83%AA%E3%82%A2).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%B8%AF%E3%81%AE%E8%A6%8B%E3%81%88%E3%82%8B%E4%B8%98%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%B8%AF%E3%81%AE%E8%A6%8B%E3%81%88%E3%82%8B%E4%B8%98%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E6%BB%9D%E9%87%8E%E3%81%99%E3%81%9A%E3%82%89%E3%82%93%E4%B8%98%E9%99%B5%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E6%BB%9D%E9%87%8E%E3%81%99%E3%81%9A%E3%82%89%E3%82%93%E4%B8%98%E9%99%B5%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%85%A7%E5%9B%BD%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E7%85%A7%E5%9B%BD%E7%A5%9E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%86%8A%E6%9C%AC%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%86%8A%E6%9C%AC%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%86%8A%E6%9C%AC%E5%B8%82%E5%8B%95%E6%A4%8D%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%86%8A%E6%9C%AC%E5%B8%82%E5%8B%95%E6%A4%8D%E7%89%A9%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%94%B7%E5%B1%B1_(%E9%85%92%E9%80%A0%E3%83%A1%E3%83%BC%E3%82%AB%E3%83%BC)](<https://ja.wikipedia.org/wiki/%E7%94%B7%E5%B1%B1_(%E9%85%92%E9%80%A0%E3%83%A1%E3%83%BC%E3%82%AB%E3%83%BC)>).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%99%BD%E3%81%84%E6%81%8B%E4%BA%BA%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E7%99%BD%E3%81%84%E6%81%8B%E4%BA%BA%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%99%BE%E8%88%8C%E9%B3%A5%E5%85%AB%E5%B9%A1%E5%AE%AE](https://ja.wikipedia.org/wiki/%E7%99%BE%E8%88%8C%E9%B3%A5%E5%85%AB%E5%B9%A1%E5%AE%AE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%B8%82%E7%AB%8B%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E9%BA%BB%E6%BA%9D%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%9B%B8%E6%A8%A1%E5%8E%9F%E9%BA%BB%E6%BA%9D%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%9F%B3%E7%A5%9E%E4%BA%95%E5%9F%8E](https://ja.wikipedia.org/wiki/%E7%9F%B3%E7%A5%9E%E4%BA%95%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%94%9F%E5%91%BD%E3%81%AE%E6%98%9F%E3%83%BB%E5%9C%B0%E7%90%83%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%94%9F%E5%91%BD%E3%81%AE%E6%98%9F%E3%83%BB%E5%9C%B0%E7%90%83%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%A5%9E%E5%A5%88%E5%B7%9D%E7%9C%8C%E7%AB%8B%E7%9B%B8%E6%A8%A1%E5%8E%9F%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%A7%8B%E7%94%B0%E5%B8%82%E7%AB%8B%E8%B5%A4%E3%82%8C%E3%82%93%E3%81%8C%E9%83%B7%E5%9C%9F%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%A7%8B%E7%94%B0%E5%B8%82%E7%AB%8B%E8%B5%A4%E3%82%8C%E3%82%93%E3%81%8C%E9%83%B7%E5%9C%9F%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%AD%89%E3%80%85%E5%8A%9B%E9%99%B8%E4%B8%8A%E7%AB%B6%E6%8A%80%E5%A0%B4](https://ja.wikipedia.org/wiki/%E7%AD%89%E3%80%85%E5%8A%9B%E9%99%B8%E4%B8%8A%E7%AB%B6%E6%8A%80%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%AD%91%E6%B3%A2%E5%AE%87%E5%AE%99%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E7%AD%91%E6%B3%A2%E5%AE%87%E5%AE%99%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%AF%A0%E5%B4%8E%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E7%AF%A0%E5%B4%8E%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%B6%AD%E6%96%B0%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%B6%AD%E6%96%B0%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E7%B7%B4%E9%A6%AC%E5%8C%BA%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E7%B7%B4%E9%A6%AC%E5%8C%BA%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%87%A8%E6%B8%AF%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E8%87%A8%E6%B8%AF%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%88%98%E5%B1%B1%E5%AF%BA%E6%B8%A9%E6%B3%89](https://ja.wikipedia.org/wiki/%E8%88%98%E5%B1%B1%E5%AF%BA%E6%B8%A9%E6%B3%89).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%88%B9%E6%A9%8B%E5%B8%82%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%88%B9%E6%A9%8B%E5%B8%82%E9%83%B7%E5%9C%9F%E8%B3%87%E6%96%99%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%88%B9%E6%A9%8B%E7%AB%B6%E9%A6%AC%E5%A0%B4](https://ja.wikipedia.org/wiki/%E8%88%B9%E6%A9%8B%E7%AB%B6%E9%A6%AC%E5%A0%B4).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%8A%B1%E8%A6%8B%E5%B1%B1%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%8A%B1%E8%A6%8B%E5%B1%B1%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%8C%85%E3%83%B6%E5%B4%8E%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%98%86%E8%8A%B1%E6%81%92%E6%98%A5%E5%9C%92](https://ja.wikipedia.org/wiki/%E8%98%86%E8%8A%B1%E6%81%92%E6%98%A5%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%A5%BF%E6%AD%A6%E5%9C%92%E3%82%86%E3%81%86%E3%81%88%E3%82%93%E3%81%A1](https://ja.wikipedia.org/wiki/%E8%A5%BF%E6%AD%A6%E5%9C%92%E3%82%86%E3%81%86%E3%81%88%E3%82%93%E3%81%A1).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%A6%8B%E6%B2%BC%E9%80%9A%E8%88%B9%E5%A0%80](https://ja.wikipedia.org/wiki/%E8%A6%8B%E6%B2%BC%E9%80%9A%E8%88%B9%E5%A0%80).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B1%8A%E7%94%B0%E3%82%B9%E3%82%BF%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E8%B1%8A%E7%94%B0%E3%82%B9%E3%82%BF%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B1%8A%E7%94%B0%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%B1%8A%E7%94%B0%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B5%A4%E5%B1%B1%E5%9F%8E](https://ja.wikipedia.org/wiki/%E8%B5%A4%E5%B1%B1%E5%9F%8E).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E8%B6%B3%E7%AB%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E8%B6%B3%E7%AB%8B%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%81%93%E3%81%AE%E9%A7%85%E6%96%B0%E6%BD%9F%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E6%9D%91](https://ja.wikipedia.org/wiki/%E9%81%93%E3%81%AE%E9%A7%85%E6%96%B0%E6%BD%9F%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E6%9D%91).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%83%A1%E5%B1%B1%E5%B8%82%E3%81%B5%E3%82%8C%E3%81%82%E3%81%84%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E9%83%A1%E5%B1%B1%E5%B8%82%E3%81%B5%E3%82%8C%E3%81%82%E3%81%84%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%83%A1%E5%B1%B1%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E9%83%A1%E5%B1%B1%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%87%8E%E6%AF%9B%E5%B1%B1%E5%8B%95%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%87%8E%E6%AF%9B%E5%B1%B1%E5%8B%95%E7%89%A9%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%87%91%E6%B2%A2%E6%96%87%E5%BA%AB](https://ja.wikipedia.org/wiki/%E9%87%91%E6%B2%A2%E6%96%87%E5%BA%AB).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%95%B7%E8%89%AF%E5%B7%9D%E3%81%86%E3%81%8B%E3%81%84%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E9%95%B7%E8%89%AF%E5%B7%9D%E3%81%86%E3%81%8B%E3%81%84%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%96%8B%E6%88%90%E5%B1%B1%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%96%8B%E6%88%90%E5%B1%B1%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%9D%99%E5%B2%A1%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E9%9D%99%E5%B2%A1%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%9D%99%E5%B2%A1%E6%B5%85%E9%96%93%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E9%9D%99%E5%B2%A1%E6%B5%85%E9%96%93%E7%A5%9E%E7%A4%BE).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%9E%A0%E5%AD%90%E5%AE%BF](https://ja.wikipedia.org/wiki/%E9%9E%A0%E5%AD%90%E5%AE%BF).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%A6%99%E5%B5%90%E6%B8%93](https://ja.wikipedia.org/wiki/%E9%A6%99%E5%B5%90%E6%B8%93).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%A7%92%E6%B2%A2%E3%82%AA%E3%83%AA%E3%83%B3%E3%83%94%E3%83%83%E3%82%AF%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%A7%92%E6%B2%A2%E3%82%AA%E3%83%AA%E3%83%B3%E3%83%94%E3%83%83%E3%82%AF%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%B6%B4%E6%A9%8B](https://ja.wikipedia.org/wiki/%E9%B6%B4%E6%A9%8B).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%B6%B4%E8%88%9E%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E9%B6%B4%E8%88%9E%E5%85%AC%E5%9C%92).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/%E9%BE%8D%E6%BD%AD%E5%AF%BA_(%E6%B5%9C%E6%9D%BE%E5%B8%82)](<https://ja.wikipedia.org/wiki/%E9%BE%8D%E6%BD%AD%E5%AF%BA_(%E6%B5%9C%E6%9D%BE%E5%B8%82)>).
- Source (2026-12-19): [https://ja.wikipedia.org/wiki/21%E4%B8%96%E7%B4%80%E3%81%AE%E6%A3%AE%E3%81%A8%E5%BA%83%E5%A0%B4](https://ja.wikipedia.org/wiki/21%E4%B8%96%E7%B4%80%E3%81%AE%E6%A3%AE%E3%81%A8%E5%BA%83%E5%A0%B4).
- Source (2026-12-19): [https://kmma.jp/](https://kmma.jp/).
- Source (2026-12-19): [https://mitsui-shopping-park.com/lalaport/tokyo-bay/](https://mitsui-shopping-park.com/lalaport/tokyo-bay/).
- Source (2026-12-19): [https://nagoyaaqua.jp/](https://nagoyaaqua.jp/).
- Source (2026-12-19): [https://nh.kanagawa-museum.jp/](https://nh.kanagawa-museum.jp/).
- Source (2026-12-19): [https://nihondairakankou.jp/](https://nihondairakankou.jp/).
- Source (2026-12-19): [https://okurayama-jump.jp/](https://okurayama-jump.jp/).
- Source (2026-12-19): [https://omnh.jp/](https://omnh.jp/).
- Source (2026-12-19): [https://osanbashi.jp/](https://osanbashi.jp/).
- Source (2026-12-19): [https://sagamiharacitymuseum.jp/](https://sagamiharacitymuseum.jp/).
- Source (2026-12-19): [https://saitama-rekimin.spec.ed.jp/](https://saitama-rekimin.spec.ed.jp/).
- Source (2026-12-19): [https://sancho-yokohamaueki.com/](https://sancho-yokohamaueki.com/).
- Source (2026-12-19): [https://shizubi.jp/](https://shizubi.jp/).
- Source (2026-12-19): [https://space-park.jp/](https://space-park.jp/).
- Source (2026-12-19): [https://tam-web.jsf.or.jp/](https://tam-web.jsf.or.jp/).
- Source (2026-12-19): [https://tokorozawa-sakuratown.jp/](https://tokorozawa-sakuratown.jp/).
- Source (2026-12-19): [https://tokyo-eastpark.com/ohjima/](https://tokyo-eastpark.com/ohjima/).
- Source (2026-12-19): [https://tsurumapark.info/](https://tsurumapark.info/).
- Source (2026-12-19): [https://www.central-park.co.jp/](https://www.central-park.co.jp/).
- Source (2026-12-19): [https://www.chigasaki-museum.jp/](https://www.chigasaki-museum.jp/).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/](https://www.city.adachi.tokyo.jp/).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/hakubutsukan/index.html](https://www.city.adachi.tokyo.jp/hakubutsukan/index.html).
- Source (2026-12-19): [https://www.city.adachi.tokyo.jp/t-iji/shisetsu/koen/010.html](https://www.city.adachi.tokyo.jp/t-iji/shisetsu/koen/010.html).
- Source (2026-12-19): [https://www.city.akita.lg.jp/](https://www.city.akita.lg.jp/).
- Source (2026-12-19): [https://www.city.asahikawa.hokkaido.jp/hakubutukan/index.html](https://www.city.asahikawa.hokkaido.jp/hakubutukan/index.html).
- Source (2026-12-19): [https://www.city.chigasaki.kanagawa.jp/bunka_rekishi/1023599/index.html](https://www.city.chigasaki.kanagawa.jp/bunka_rekishi/1023599/index.html).
- Source (2026-12-19): [https://www.city.edogawa.tokyo.jp/](https://www.city.edogawa.tokyo.jp/).
- Source (2026-12-19): [https://www.city.fukushima.fukushima.jp/](https://www.city.fukushima.fukushima.jp/).
- Source (2026-12-19): [https://www.city.funabashi.lg.jp/](https://www.city.funabashi.lg.jp/).
- Source (2026-12-19): [https://www.city.funabashi.lg.jp/shisetsu/bunka/0001/0005/0001/p011081.html](https://www.city.funabashi.lg.jp/shisetsu/bunka/0001/0005/0001/p011081.html).
- Source (2026-12-19): [https://www.city.hamamatsu.shizuoka.jp/](https://www.city.hamamatsu.shizuoka.jp/).
- Source (2026-12-19): [https://www.city.himeji.hyogo.jp/](https://www.city.himeji.hyogo.jp/).
- Source (2026-12-19): [https://www.city.himeji.lg.jp/art/](https://www.city.himeji.lg.jp/art/).
- Source (2026-12-19): [https://www.city.himeji.lg.jp/kanko/0000002775.html](https://www.city.himeji.lg.jp/kanko/0000002775.html).
- Source (2026-12-19): [https://www.city.itabashi.tokyo.jp/kyodoshiryokan/](https://www.city.itabashi.tokyo.jp/kyodoshiryokan/).
- Source (2026-12-19): [https://www.city.kagoshima.lg.jp/](https://www.city.kagoshima.lg.jp/).
- Source (2026-12-19): [https://www.city.kawaguchi.lg.jp/](https://www.city.kawaguchi.lg.jp/).
- Source (2026-12-19): [https://www.city.kawasaki.jp/](https://www.city.kawasaki.jp/).
- Source (2026-12-19): [https://www.city.kisarazu.lg.jp/soshiki/kyoikuiinkai/kyodohakubutsukankinnosuzu/1/2742.html](https://www.city.kisarazu.lg.jp/soshiki/kyoikuiinkai/kyodohakubutsukankinnosuzu/1/2742.html).
- Source (2026-12-19): [https://www.city.koriyama.lg.jp/](https://www.city.koriyama.lg.jp/).
- Source (2026-12-19): [https://www.city.koriyama.lg.jp/site/artmuseum/](https://www.city.koriyama.lg.jp/site/artmuseum/).
- Source (2026-12-19): [https://www.city.koriyama.lg.jp/soshiki/132/3252.html](https://www.city.koriyama.lg.jp/soshiki/132/3252.html).
- Source (2026-12-19): [https://www.city.kumamoto.jp/](https://www.city.kumamoto.jp/).
- Source (2026-12-19): [https://www.city.matsudo.chiba.jp/shisetsu-guide/kouen_ryokuka/top/index.html](https://www.city.matsudo.chiba.jp/shisetsu-guide/kouen_ryokuka/top/index.html).
- Source (2026-12-19): [https://www.city.nagoya.jp/kankobunkakoryu/page/0000080120.html](https://www.city.nagoya.jp/kankobunkakoryu/page/0000080120.html).
- Source (2026-12-19): [https://www.city.nagoya.jp/kankou/rekishi/1004614/1004627/1016058.html](https://www.city.nagoya.jp/kankou/rekishi/1004614/1004627/1016058.html).
- Source (2026-12-19): [https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/fukei/nerima_park/kunai/omonakoen/musashiseki.html](https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/fukei/nerima_park/kunai/omonakoen/musashiseki.html).
- Source (2026-12-19): [https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/bunkazai/b007.html](https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/bunkazai/b007.html).
- Source (2026-12-19): [https://www.city.niigata.lg.jp/](https://www.city.niigata.lg.jp/).
- Source (2026-12-19): [https://www.city.okazaki.lg.jp/museum/](https://www.city.okazaki.lg.jp/museum/).
- Source (2026-12-19): [https://www.city.osaka.lg.jp/](https://www.city.osaka.lg.jp/).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/](https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/shisetsu/park/ikegamibaien.html](https://www.city.ota.tokyo.jp/shisetsu/park/ikegamibaien.html).
- Source (2026-12-19): [https://www.city.ota.tokyo.jp/shisetsu/park/tamagawadai.html](https://www.city.ota.tokyo.jp/shisetsu/park/tamagawadai.html).
- Source (2026-12-19): [https://www.city.sagamihara.kanagawa.jp/](https://www.city.sagamihara.kanagawa.jp/).
- Source (2026-12-19): [https://www.city.saitama.jp/](https://www.city.saitama.jp/).
- Source (2026-12-19): [https://www.city.sakai.lg.jp/](https://www.city.sakai.lg.jp/).
- Source (2026-12-19): [https://www.city.sakai.lg.jp/kurashi/koen/shokai/daisenkouen.html](https://www.city.sakai.lg.jp/kurashi/koen/shokai/daisenkouen.html).
- Source (2026-12-19): [https://www.city.sapporo.jp/zoo/](https://www.city.sapporo.jp/zoo/).
- Source (2026-12-19): [https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html](https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html).
- Source (2026-12-19): [https://www.city.shizuoka.lg.jp/](https://www.city.shizuoka.lg.jp/).
- Source (2026-12-19): [https://www.city.suginami.tokyo.jp/histmus/](https://www.city.suginami.tokyo.jp/histmus/).
- Source (2026-12-19): [https://www.city.toyota.aichi.jp/](https://www.city.toyota.aichi.jp/).
- Source (2026-12-19): [https://www.city.utsunomiya.tochigi.jp/citypromotion/kanko/meisho/jyiousi/1007275.html](https://www.city.utsunomiya.tochigi.jp/citypromotion/kanko/meisho/jyiousi/1007275.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/](https://www.city.yokohama.lg.jp/).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen007.html](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen007.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen012.html](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen012.html).
- Source (2026-12-19): [https://www.city.yokohama.lg.jp/naka/madoguchi-shisetsu/riyoshisetsu/kaikokinenkaikan/](https://www.city.yokohama.lg.jp/naka/madoguchi-shisetsu/riyoshisetsu/kaikokinenkaikan/).
- Source (2026-12-19): [https://www.customs.go.jp/yokohama/](https://www.customs.go.jp/yokohama/).
- Source (2026-12-19): [https://www.doll-museum.jp/](https://www.doll-museum.jp/).
- Source (2026-12-19): [https://www.entetsuassist-dms.com/hamamatsu-jyo/](https://www.entetsuassist-dms.com/hamamatsu-jyo/).
- Source (2026-12-19): [https://www.ezooko.jp/](https://www.ezooko.jp/).
- Source (2026-12-19): [https://www.f-keiba.com/](https://www.f-keiba.com/).
- Source (2026-12-19): [https://www.gifu-daibutsu.com/wp/?page_id=148](https://www.gifu-daibutsu.com/wp/?page_id=148).
- Source (2026-12-19): [https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/](https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/).
- Source (2026-12-19): [https://www.hiroshima-moca.jp/](https://www.hiroshima-moca.jp/).
- Source (2026-12-19): [https://www.hitsujigaoka.jp/](https://www.hitsujigaoka.jp/).
- Source (2026-12-19): [https://www.iseyama.jp/](https://www.iseyama.jp/).
- Source (2026-12-19): [https://www.ivysquare.co.jp/](https://www.ivysquare.co.jp/).
- Source (2026-12-19): [https://www.jaxa.jp/about/centers/tksc/](https://www.jaxa.jp/about/centers/tksc/).
- Source (2026-12-19): [https://www.jra.go.jp/facilities/race/nakayama/](https://www.jra.go.jp/facilities/race/nakayama/).
- Source (2026-12-19): [https://www.kaikyokan.com/](https://www.kaikyokan.com/).
- Source (2026-12-19): [https://www.kakukyu.jp/](https://www.kakukyu.jp/).
- Source (2026-12-19): [https://www.kanagawaparks.com/verny-mikasa/mikasa/](https://www.kanagawaparks.com/verny-mikasa/mikasa/).
- Source (2026-12-19): [https://www.kanagawaparks.com/verny-mikasa/verny/](https://www.kanagawaparks.com/verny-mikasa/verny/).
- Source (2026-12-19): [https://www.kawasaki-sym-hall.jp/](https://www.kawasaki-sym-hall.jp/).
- Source (2026-12-19): [https://www.kidsplaza.or.jp/](https://www.kidsplaza.or.jp/).
- Source (2026-12-19): [https://www.kokura-castle.jp/](https://www.kokura-castle.jp/).
- Source (2026-12-19): [https://www.marinepia.or.jp/](https://www.marinepia.or.jp/).
- Source (2026-12-19): [https://www.matsudojinja.com/](https://www.matsudojinja.com/).
- Source (2026-12-19): [https://www.mhi.com/expertise/museum/minatomirai](https://www.mhi.com/expertise/museum/minatomirai).
- Source (2026-12-19): [https://www.motomachi.or.jp/](https://www.motomachi.or.jp/).
- Source (2026-12-19): [https://www.museum.toyota.aichi.jp](https://www.museum.toyota.aichi.jp).
- Source (2026-12-19): [https://www.neribun.or.jp/eng/museum.html](https://www.neribun.or.jp/eng/museum.html).
- Source (2026-12-19): [https://www.nippon-maru.or.jp/](https://www.nippon-maru.or.jp/).
- Source (2026-12-19): [https://www.nippon-maru.or.jp/port-museum/](https://www.nippon-maru.or.jp/port-museum/).
- Source (2026-12-19): [https://www.otokoyama.com/](https://www.otokoyama.com/).
- Source (2026-12-19): [https://www.pacifico.co.jp/english/floorguide/outdoor/tabid/513/Default.aspx](https://www.pacifico.co.jp/english/floorguide/outdoor/tabid/513/Default.aspx).
- Source (2026-12-19): [https://www.pen-kanagawa.ed.jp/kanazawabunko/kanazawa.htm](https://www.pen-kanagawa.ed.jp/kanazawabunko/kanazawa.htm).
- Source (2026-12-19): [https://www.pref.okayama.jp/site/kenhaku/](https://www.pref.okayama.jp/site/kenhaku/).
- Source (2026-12-19): [https://www.premiumoutlets.co.jp/gotemba/](https://www.premiumoutlets.co.jp/gotemba/).
- Source (2026-12-19): [https://www.rekihaku.city.yokohama.jp/](https://www.rekihaku.city.yokohama.jp/).
- Source (2026-12-19): [https://www.rekihaku.gifu.gifu.jp/](https://www.rekihaku.gifu.gifu.jp/).
- Source (2026-12-19): [https://www.saf.or.jp/arthall/](https://www.saf.or.jp/arthall/).
- Source (2026-12-19): [https://www.sagamiko-resort.jp/](https://www.sagamiko-resort.jp/).
- Source (2026-12-19): [https://www.sankeien.or.jp/](https://www.sankeien.or.jp/).
- Source (2026-12-19): [https://www.sci-museum.jp/](https://www.sci-museum.jp/).
- Source (2026-12-19): [https://www.seibuen-yuuenchi.jp/](https://www.seibuen-yuuenchi.jp/).
- Source (2026-12-19): [https://www.setabun.or.jp/](https://www.setabun.or.jp/).
- Source (2026-12-19): [https://www.shibori-kaikan.com/](https://www.shibori-kaikan.com/).
- Source (2026-12-19): [https://www.shiden.yokohama/](https://www.shiden.yokohama/).
- Source (2026-12-19): [https://www.shinmeisha.or.jp/](https://www.shinmeisha.or.jp/).
- Source (2026-12-19): [https://www.shutoko.jp/fun/lightup/baybridge/](https://www.shutoko.jp/fun/lightup/baybridge/).
- Source (2026-12-19): [https://www.takinopark.com/](https://www.takinopark.com/).
- Source (2026-12-19): [https://www.tef.or.jp/kopgp/](https://www.tef.or.jp/kopgp/).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index005.html](https://www.tokyo-park.or.jp/park/format/index005.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index007.html](https://www.tokyo-park.or.jp/park/format/index007.html).
- Source (2026-12-19): [https://www.tokyo-park.or.jp/park/format/index025.html](https://www.tokyo-park.or.jp/park/format/index025.html).
- Source (2026-12-19): [https://www.toshogu.or.jp/english/](https://www.toshogu.or.jp/english/).
- Source (2026-12-19): [https://www.toyota-stadium.co.jp/](https://www.toyota-stadium.co.jp/).
- Source (2026-12-19): [https://www.ukaimuseum.jp/](https://www.ukaimuseum.jp/).
- Source (2026-12-19): [https://www.umihotaru.com/](https://www.umihotaru.com/).
- Source (2026-12-19): [https://www.yokohama-anpanman.jp/](https://www.yokohama-anpanman.jp/).
- Source (2026-12-19): [https://www.yokosuka-moa.jp/](https://www.yokosuka-moa.jp/).
- Source (2026-12-19): [https://www.yumemizoo.com/](https://www.yumemizoo.com/).
- Source (2026-12-19): [https://yokohama.art.museum/](https://yokohama.art.museum/).

### akita-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### asahikawa-city

- Changed paths: `relationships`, `recommendedVisitHours`, `durationMetadata`.

### fukushima-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### himeji-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### hiroshima-city

- Changed paths: `relationships`, `durationMetadata`.

### kagoshima-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### kitakyushu-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### koriyama-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### kumamoto-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### kurashiki-city

- Changed paths: `relationships`, `durationMetadata`.

### miyazaki-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### okayama-city

- Changed paths: `relationships`, `durationMetadata`.

### osaka-city

- Changed paths: `relationships`, `editorial`, `durationMetadata`.

### sakai-city

- Changed paths: `relationships`, `recommendedVisitHours`, `editorial`, `durationMetadata`.

### sapporo-city

- Changed paths: `relationships`, `durationMetadata`.

### shimonoseki-city

- Changed paths: `relationships`, `recommendedVisitHours`, `durationMetadata`.

### komazawa-olympic-park

- Changed paths: `openingHoursMetadata`.

### roka-koshun-en-garden

- Changed paths: `openingHoursMetadata`.

### setagaya-literary-museum

- Changed paths: `openingHoursMetadata`.

### tamagawadai-park

- Changed paths: `openingHoursMetadata`.

### setagaya-hachimangu-shrine

- Changed paths: `openingHoursMetadata`.

### nerima-art-museum

- Changed paths: `openingHoursMetadata`.

### shakujii-castle

- Changed paths: `openingHoursMetadata`.

### musashiseki-park

- Changed paths: `openingHoursMetadata`.

### ota-city-local-history-museum

- Changed paths: `openingHoursMetadata`.

### omori-shell-mounds

- Changed paths: `openingHoursMetadata`.

### ikegami-ume-garden

- Changed paths: `openingHoursMetadata`.

### ojima-komatsugawa-park

- Changed paths: `openingHoursMetadata`.

### shinozaki-park

- Changed paths: `openingHoursMetadata`.

### shinkawa-senbonzakura

- Changed paths: `openingHoursMetadata`.

### adachi-city-local-history-museum

- Changed paths: `openingHoursMetadata`.

### senju-ohashi-bridge

- Changed paths: `openingHoursMetadata`.

### shobunuma-park

- Changed paths: `openingHoursMetadata`.

### itabashi-city-historical-museum

- Changed paths: `openingHoursMetadata`.

### akatsuka-park

- Changed paths: `openingHoursMetadata`.

### suginami-city-local-history-museum

- Changed paths: `openingHoursMetadata`.

### sankeien-garden

- Changed paths: `openingHoursMetadata`.

### yokohama-museum-of-art

- Changed paths: `openingHoursMetadata`.

### osanbashi-terminal

- Changed paths: `openingHoursMetadata`.

### yokohama-park

- Changed paths: `openingHoursMetadata`.

### harbor-view-park

- Changed paths: `openingHoursMetadata`.

### motomachi-shopping-street

- Changed paths: `openingHoursMetadata`.

### berrick-hall

- Changed paths: `openingHoursMetadata`.

### yokohama-tram-museum

- Changed paths: `openingHoursMetadata`.

### yokohama-history-museum

- Changed paths: `openingHoursMetadata`.

### nippon-maru-memorial-park

- Changed paths: `openingHoursMetadata`.

### yokohama-port-museum

- Changed paths: `openingHoursMetadata`.

### yokohama-anpanman-children-s-museum

- Changed paths: `openingHoursMetadata`.

### mitsubishi-minatomirai-industrial-museum

- Changed paths: `openingHoursMetadata`.

### nogeyama-zoo

- Changed paths: `openingHoursMetadata`.

### iseyama-kotaijingu

- Changed paths: `openingHoursMetadata`.

### kanazawa-bunko

- Changed paths: `openingHoursMetadata`.

### honmoku-sancho-park

- Changed paths: `openingHoursMetadata`.

### yokohama-doll-museum

- Changed paths: `openingHoursMetadata`.

### yokohama-customs-museum

- Changed paths: `openingHoursMetadata`.

### yokohama-port-opening-memorial-hall

- Changed paths: `openingHoursMetadata`.

### kishamichi-promenade

- Changed paths: `openingHoursMetadata`.

### rinko-park

- Changed paths: `openingHoursMetadata`.

### yokohama-bay-bridge

- Changed paths: `openingHoursMetadata`.

### yokohama-bay-side-marina

- Changed paths: `openingHoursMetadata`.

### southern-beach-chigasaki

- Changed paths: `openingHoursMetadata`.

### chigasaki-city-museum-of-art

- Changed paths: `openingHoursMetadata`.

### chigasaki-city-museum

- Changed paths: `openingHoursMetadata`.

### yokosuka-museum-of-art

- Changed paths: `openingHoursMetadata`.

### mikasa-park

- Changed paths: `openingHoursMetadata`.

### verny-park

- Changed paths: `openingHoursMetadata`.

### dobuita-street

- Changed paths: `openingHoursMetadata`.

### kanagawa-prefectural-museum-of-natural-history

- Changed paths: `openingHoursMetadata`.

### sagamihara-city-museum

- Changed paths: `openingHoursMetadata`.

### sagamihara-park

- Changed paths: `openingHoursMetadata`.

### sagamihara-asamizo-park

- Changed paths: `openingHoursMetadata`.

### lake-miyagase

- Changed paths: `openingHoursMetadata`.

### tsukui-castle

- Changed paths: `openingHoursMetadata`.

### sagamihara-hikawa-shrine

- Changed paths: `openingHoursMetadata`.

### sagamiko-resort-mori-mori

- Changed paths: `openingHoursMetadata`.

### yumemigasaki-zoological-park

- Changed paths: `openingHoursMetadata`.

### kawasaki-science-museum

- Changed paths: `openingHoursMetadata`.

### kawasaki-racecourse

- Changed paths: `openingHoursMetadata`.

### muza-kawasaki-symphony-hall

- Changed paths: `openingHoursMetadata`.

### kawasaki-art-center

- Changed paths: `openingHoursMetadata`.

### todoroki-athletics-stadium

- Changed paths: `openingHoursMetadata`.

### nikaryo-canal

- Changed paths: `openingHoursMetadata`.

### kawaguchi-city-green-center

- Changed paths: `openingHoursMetadata`.

### kawaguchi-science-museum

- Changed paths: `openingHoursMetadata`.

### cupola-kawaguchi

- Changed paths: `openingHoursMetadata`.

### kawaguchi-shrine

- Changed paths: `openingHoursMetadata`.

### akayama-castle

- Changed paths: `openingHoursMetadata`.

### kawaguchi-auto-racecourse

- Changed paths: `openingHoursMetadata`, `description`, `content`.

### tokorozawa-aviation-museum

- Changed paths: `openingHoursMetadata`.

### tokorozawa-sakura-town

- Changed paths: `openingHoursMetadata`.

### seibuen-yuenchi

- Changed paths: `openingHoursMetadata`, `description`, `content`.

### tokorozawa-shinmei-shrine

- Changed paths: `openingHoursMetadata`.

### saitama-prefectural-museum-of-history-and-folklore

- Changed paths: `openingHoursMetadata`.

### iwatsuki-castle

- Changed paths: `openingHoursMetadata`.

### minuma-tsusenbori

- Changed paths: `openingHoursMetadata`.

### saitama-arts-theater

- Changed paths: `openingHoursMetadata`.

### jaxa-tsukuba-space-center

- Changed paths: `openingHoursMetadata`.

### tsukuba-expo-center

- Changed paths: `openingHoursMetadata`.

### utsunomiya-castle-ruins-park

- Changed paths: `openingHoursMetadata`.

### hachimanyama-park

- Changed paths: `openingHoursMetadata`.

### tochigi-prefectural-museum

- Changed paths: `openingHoursMetadata`.

### kawasaki-marien

- Changed paths: `openingHoursMetadata`.

### umihotaru

- Changed paths: `openingHoursMetadata`.

### kisarazu-city-museum

- Changed paths: `openingHoursMetadata`.

### funabashi-city-museum

- Changed paths: `openingHoursMetadata`.

### funabashi-sanbanze-seaside-park

- Changed paths: `openingHoursMetadata`.

### funabashi-daijingu

- Changed paths: `openingHoursMetadata`.

### funabashi-racecourse

- Changed paths: `openingHoursMetadata`.

### lalaport-tokyo-bay

- Changed paths: `openingHoursMetadata`.

### nakayama-racecourse

- Changed paths: `openingHoursMetadata`.

### matsudo-city-museum

- Changed paths: `openingHoursMetadata`.

### matsudo-21st-century-forest-and-square

- Changed paths: `openingHoursMetadata`.

### matsudo-shrine

- Changed paths: `openingHoursMetadata`.

### gotemba-premium-outlets

- Changed paths: `openingHoursMetadata`.

### korankei-gorge

- Changed paths: `openingHoursMetadata`.

### toyota-municipal-museum-of-art

- Changed paths: `openingHoursMetadata`.

### sanshu-asuke-yashiki

- Changed paths: `openingHoursMetadata`.

### toyota-stadium

- Changed paths: `openingHoursMetadata`.

### gifu-city-museum-of-history

- Changed paths: `openingHoursMetadata`.

### nagaragawa-ukai-museum

- Changed paths: `openingHoursMetadata`.

### gifu-great-buddha

- Changed paths: `openingHoursMetadata`.

### hamamatsu-castle

- Changed paths: `openingHoursMetadata`.

### hamamatsu-flower-park

- Changed paths: `openingHoursMetadata`.

### hamamatsu-city-zoo

- Changed paths: `openingHoursMetadata`.

### nakatajima-sand-dunes

- Changed paths: `openingHoursMetadata`.

### kanzanji-onsen

- Changed paths: `openingHoursMetadata`.

### ryotanji-temple

- Changed paths: `openingHoursMetadata`.

### daijuji-temple

- Changed paths: `openingHoursMetadata`.

### hatcho-miso-no-sato

- Changed paths: `openingHoursMetadata`.

### okazaki-city-museum-of-art

- Changed paths: `openingHoursMetadata`.

### kunozan-toshogu-shrine

- Changed paths: `openingHoursMetadata`.

### nihondaira

- Changed paths: `openingHoursMetadata`.

### shizuoka-sengen-shrine

- Changed paths: `openingHoursMetadata`.

### shizuoka-city-museum-of-art

- Changed paths: `openingHoursMetadata`.

### mariko-juku

- Changed paths: `openingHoursMetadata`.

### niigata-city-aquarium-marinepia

- Changed paths: `openingHoursMetadata`.

### niigata-furusato-village

- Changed paths: `openingHoursMetadata`.

### niigata-city-art-museum

- Changed paths: `openingHoursMetadata`.

### port-of-nagoya-public-aquarium

- Changed paths: `openingHoursMetadata`.

### shikemichi

- Changed paths: `openingHoursMetadata`.

### tsuruma-park

- Changed paths: `openingHoursMetadata`.

### meijo-park

- Changed paths: `openingHoursMetadata`.

### arimatsu-shibori-museum

- Changed paths: `openingHoursMetadata`.

### nagoya-city-archives

- Changed paths: `openingHoursMetadata`.

### daisen-park

- Changed paths: `(whole destination record)`.

### mozu-hachimangu-shrine

- Changed paths: `(whole destination record)`.

### nanshuji-temple

- Changed paths: `(whole destination record)`.

### myokokuji-temple

- Changed paths: `(whole destination record)`.

### old-sakai-lighthouse

- Changed paths: `(whole destination record)`.

### hamadera-park

- Changed paths: `(whole destination record)`.

### himeji-city-museum-of-art

- Changed paths: `(whole destination record)`.

### himeji-central-park

- Changed paths: `(whole destination record)`.

### tegarayama-central-park

- Changed paths: `(whole destination record)`.

### osaka-museum-of-history

- Changed paths: `(whole destination record)`.

### osaka-science-museum

- Changed paths: `(whole destination record)`.

### osaka-museum-of-natural-history

- Changed paths: `(whole destination record)`.

### kids-plaza-osaka

- Changed paths: `(whole destination record)`.

### america-mura

- Changed paths: `(whole destination record)`.

### hozenji-yokocho

- Changed paths: `(whole destination record)`.

### tsuruhashi-korea-town

- Changed paths: `(whole destination record)`.

### okayama-prefectural-museum

- Changed paths: `(whole destination record)`.

### ikeda-zoo

- Changed paths: `(whole destination record)`.

### kaikyokan

- Changed paths: `(whole destination record)`.

### kurashiki-ivy-square

- Changed paths: `(whole destination record)`.

### hiroshima-city-museum-of-contemporary-art

- Changed paths: `(whole destination record)`.

### kumamoto-city-museum

- Changed paths: `(whole destination record)`.

### kumamoto-city-zoo-botanical-gardens

- Changed paths: `(whole destination record)`.

### honmyoji-temple

- Changed paths: `(whole destination record)`.

### kato-shrine

- Changed paths: `(whole destination record)`.

### ezu-lake-park

- Changed paths: `(whole destination record)`.

### kokura-castle

- Changed paths: `(whole destination record)`.

### hiraodai-karst-plateau

- Changed paths: `(whole destination record)`.

### kitakyushu-city-museum-of-art

- Changed paths: `(whole destination record)`.

### terukuni-shrine

- Changed paths: `(whole destination record)`.

### ishin-furusato-museum

- Changed paths: `(whole destination record)`.

### miyazaki-city-phoenix-zoo

- Changed paths: `(whole destination record)`.

### otokoyama-sake-museum

- Changed paths: `(whole destination record)`.

### asahikawa-city-museum

- Changed paths: `(whole destination record)`.

### shiroi-koibito-park

- Changed paths: `(whole destination record)`.

### hitsujigaoka-observation-hill

- Changed paths: `(whole destination record)`.

### moerenuma-park

- Changed paths: `(whole destination record)`.

### takino-suzuran-hillside-national-park

- Changed paths: `(whole destination record)`.

### jozankei-onsen

- Changed paths: `(whole destination record)`.

### sapporo-maruyama-zoo

- Changed paths: `(whole destination record)`.

### okurayama-ski-jump-stadium-and-sapporo-winter-sports-museum

- Changed paths: `(whole destination record)`.

### koriyama-city-museum-of-art

- Changed paths: `(whole destination record)`.

### kaiseizan-park-and-kaiseizan-daijingu

- Changed paths: `(whole destination record)`.

### koriyama-fureai-science-museum-space-park

- Changed paths: `(whole destination record)`.

### nunobiki-windy-plateau

- Changed paths: `(whole destination record)`.

### akita-city-red-brick-museum

- Changed paths: `(whole destination record)`.

### hanamiyama-park

- Changed paths: `(whole destination record)`.

## 56. KAI-568 — Backfill verified facts for 44 Tokyo wards and Yokohama places (KAI-562)

- Date: 2026-12-20.
- Reason: Replace placeholder opening hours and parking, missing openingHoursMetadata, source_missing admissions, generic municipal root URLs, and broken URLs across all 44 Tokyo ward and Yokohama places added in KAI-562 using live HTTP-200 official pages checked on 2026-12-20. Mark ota-city-local-history-museum and omori-shell-mounds as temporarily_closed (recommendationEligible: false) during their documented Nov 2026–Mar 2027 renovations.
- Related PR: KAI-568 (Local work).
- Canonical SHA-256: `1751a9f0cbd7` → `fdc4af846745`.
- Revert: no.

- Source (2026-12-20): [https://80000.or.jp/](https://80000.or.jp/).
- Source (2026-12-20): [https://80000.or.jp/access.html](https://80000.or.jp/access.html).
- Source (2026-12-20): [https://osanbashi.jp/](https://osanbashi.jp/).
- Source (2026-12-20): [https://osanbashi.jp/faq](https://osanbashi.jp/faq).
- Source (2026-12-20): [https://rekihaku.yokohama-history.org/](https://rekihaku.yokohama-history.org/).
- Source (2026-12-20): [https://rekihaku.yokohama-history.org/visit/info/](https://rekihaku.yokohama-history.org/visit/info/).
- Source (2026-12-20): [https://sancho-yokohamaueki.com/](https://sancho-yokohamaueki.com/).
- Source (2026-12-20): [https://sancho-yokohamaueki.com/access/](https://sancho-yokohamaueki.com/access/).
- Source (2026-12-20): [https://shinagawa-kanko.or.jp/spot/oomorikaizuka/](https://shinagawa-kanko.or.jp/spot/oomorikaizuka/).
- Source (2026-12-20): [https://www.city.adachi.tokyo.jp/hakubutsukan/shisetsu/toshokan/019.html](https://www.city.adachi.tokyo.jp/hakubutsukan/shisetsu/toshokan/019.html).
- Source (2026-12-20): [https://www.city.adachi.tokyo.jp/k-iji/shisetsu/koen/010.html](https://www.city.adachi.tokyo.jp/k-iji/shisetsu/koen/010.html).
- Source (2026-12-20): [https://www.city.arakawa.tokyo.jp/a020/foreign/ja/240009.html](https://www.city.arakawa.tokyo.jp/a020/foreign/ja/240009.html).
- Source (2026-12-20): [https://www.city.edogawa.tokyo.jp/e066/kuseijoho/gaiyo/shisetsuguide/bunya/koendobutsuen/shinkawasenbonzakura/index.html](https://www.city.edogawa.tokyo.jp/e066/kuseijoho/gaiyo/shisetsuguide/bunya/koendobutsuen/shinkawasenbonzakura/index.html).
- Source (2026-12-20): [https://www.city.itabashi.tokyo.jp/kyodoshiryokan/annai/index.html](https://www.city.itabashi.tokyo.jp/kyodoshiryokan/annai/index.html).
- Source (2026-12-20): [https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/fukei/nerima_park/kunai/omonakoen/musashiseki.html](https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/fukei/nerima_park/kunai/omonakoen/musashiseki.html).
- Source (2026-12-20): [https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/bunkazai/b007.html](https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/bunkazai/b007.html).
- Source (2026-12-20): [https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/](https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/).
- Source (2026-12-20): [https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/R8_kyoudohakubutsukan_annai.html](https://www.city.ota.tokyo.jp/seikatsu/manabu/hakubutsukan/R8_kyoudohakubutsukan_annai.html).
- Source (2026-12-20): [https://www.city.ota.tokyo.jp/shisetsu/park/ikegamibaien.html](https://www.city.ota.tokyo.jp/shisetsu/park/ikegamibaien.html).
- Source (2026-12-20): [https://www.city.ota.tokyo.jp/shisetsu/park/tamagawadai.html](https://www.city.ota.tokyo.jp/shisetsu/park/tamagawadai.html).
- Source (2026-12-20): [https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html](https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html).
- Source (2026-12-20): [https://www.city.suginami.tokyo.jp/histmus/2123.html](https://www.city.suginami.tokyo.jp/histmus/2123.html).
- Source (2026-12-20): [https://www.city.yokohama.lg.jp/kanko-bunka/minato/taikan/kengaku/sw201905.html](https://www.city.yokohama.lg.jp/kanko-bunka/minato/taikan/kengaku/sw201905.html).
- Source (2026-12-20): [https://www.city.yokohama.lg.jp/kanko-bunka/minato/taikan/zentai/kisyamiti.html](https://www.city.yokohama.lg.jp/kanko-bunka/minato/taikan/zentai/kisyamiti.html).
- Source (2026-12-20): [https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen007.html](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen007.html).
- Source (2026-12-20): [https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen012.html](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/midori-koen/koen/koen/daihyoteki/kouen012.html).
- Source (2026-12-20): [https://www.customs.go.jp/yokohama/museum/tenjishitsu.htm](https://www.customs.go.jp/yokohama/museum/tenjishitsu.htm).
- Source (2026-12-20): [https://www.doll-museum.jp/](https://www.doll-museum.jp/).
- Source (2026-12-20): [https://www.doll-museum.jp/guide](https://www.doll-museum.jp/guide).
- Source (2026-12-20): [https://www.hama-midorinokyokai.or.jp/yamate-seiyoukan/Berrick-Hall/](https://www.hama-midorinokyokai.or.jp/yamate-seiyoukan/Berrick-Hall/).
- Source (2026-12-20): [https://www.hama-midorinokyokai.or.jp/yamate-seiyoukan/Berrick-Hall/about/outline.php](https://www.hama-midorinokyokai.or.jp/yamate-seiyoukan/Berrick-Hall/about/outline.php).
- Source (2026-12-20): [https://www.hama-midorinokyokai.or.jp/yamate-seiyoukan/faq.php](https://www.hama-midorinokyokai.or.jp/yamate-seiyoukan/faq.php).
- Source (2026-12-20): [https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/](https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/).
- Source (2026-12-20): [https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/welcome.php](https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/welcome.php).
- Source (2026-12-20): [https://www.iseyama.jp/](https://www.iseyama.jp/).
- Source (2026-12-20): [https://www.iseyama.jp/gokitou/](https://www.iseyama.jp/gokitou/).
- Source (2026-12-20): [https://www.kaikokinenkaikan.com/](https://www.kaikokinenkaikan.com/).
- Source (2026-12-20): [https://www.kaikokinenkaikan.com/guide/](https://www.kaikokinenkaikan.com/guide/).
- Source (2026-12-20): [https://www.mhi.com/jp/company/overview/museum/minatomirai](https://www.mhi.com/jp/company/overview/museum/minatomirai).
- Source (2026-12-20): [https://www.mhi.com/jp/company/overview/museum/minatomirai/about_museum/opening_day.html](https://www.mhi.com/jp/company/overview/museum/minatomirai/about_museum/opening_day.html).
- Source (2026-12-20): [https://www.motomachi.or.jp/](https://www.motomachi.or.jp/).
- Source (2026-12-20): [https://www.motomachi.or.jp/access/](https://www.motomachi.or.jp/access/).
- Source (2026-12-20): [https://www.neribun.or.jp/event/museum.cgi](https://www.neribun.or.jp/event/museum.cgi).
- Source (2026-12-20): [https://www.neribun.or.jp/museum.html](https://www.neribun.or.jp/museum.html).
- Source (2026-12-20): [https://www.nippon-maru.or.jp/](https://www.nippon-maru.or.jp/).
- Source (2026-12-20): [https://www.nippon-maru.or.jp/port-museum/](https://www.nippon-maru.or.jp/port-museum/).
- Source (2026-12-20): [https://www.nippon-maru.or.jp/userguide/](https://www.nippon-maru.or.jp/userguide/).
- Source (2026-12-20): [https://www.pacifico.co.jp/access/parking](https://www.pacifico.co.jp/access/parking).
- Source (2026-12-20): [https://www.pacifico.co.jp/outdoor/rinko-park](https://www.pacifico.co.jp/outdoor/rinko-park).
- Source (2026-12-20): [https://www.pen-kanagawa.ed.jp/kanazawabunko/](https://www.pen-kanagawa.ed.jp/kanazawabunko/).
- Source (2026-12-20): [https://www.pen-kanagawa.ed.jp/kanazawabunko/riyouannai/riyouannai.html](https://www.pen-kanagawa.ed.jp/kanazawabunko/riyouannai/riyouannai.html).
- Source (2026-12-20): [https://www.sankeien.or.jp/price-service/](https://www.sankeien.or.jp/price-service/).
- Source (2026-12-20): [https://www.setabun.or.jp/](https://www.setabun.or.jp/).
- Source (2026-12-20): [https://www.setabun.or.jp/outline/index.html](https://www.setabun.or.jp/outline/index.html).
- Source (2026-12-20): [https://www.shiden.yokohama/](https://www.shiden.yokohama/).
- Source (2026-12-20): [https://www.shiden.yokohama/access/](https://www.shiden.yokohama/access/).
- Source (2026-12-20): [https://www.tokyo-park.or.jp/park/akatsuka/index.html](https://www.tokyo-park.or.jp/park/akatsuka/index.html).
- Source (2026-12-20): [https://www.tokyo-park.or.jp/park/komazawa-olympic/index.html](https://www.tokyo-park.or.jp/park/komazawa-olympic/index.html).
- Source (2026-12-20): [https://www.tokyo-park.or.jp/park/ojima-komatsugawa/index.html](https://www.tokyo-park.or.jp/park/ojima-komatsugawa/index.html).
- Source (2026-12-20): [https://www.tokyo-park.or.jp/park/rokakoshun-en/](https://www.tokyo-park.or.jp/park/rokakoshun-en/).
- Source (2026-12-20): [https://www.tokyo-park.or.jp/park/shakujii/index.html](https://www.tokyo-park.or.jp/park/shakujii/index.html).
- Source (2026-12-20): [https://www.tokyo-park.or.jp/park/shinozaki/index.html](https://www.tokyo-park.or.jp/park/shinozaki/index.html).
- Source (2026-12-20): [https://www.ybmarina.com/](https://www.ybmarina.com/).
- Source (2026-12-20): [https://www.ybmarina.com/marina/](https://www.ybmarina.com/marina/).
- Source (2026-12-20): [https://www.ybmarina.com/marina/access/](https://www.ybmarina.com/marina/access/).
- Source (2026-12-20): [https://www.yokohama-anpanman.jp/](https://www.yokohama-anpanman.jp/).
- Source (2026-12-20): [https://www.yokohama-anpanman.jp/guide/](https://www.yokohama-anpanman.jp/guide/).
- Source (2026-12-20): [https://yokohama.art.museum/exhibition/202608_collection/](https://yokohama.art.museum/exhibition/202608_collection/).
- Source (2026-12-20): [https://yokohama.art.museum/visit/info/](https://yokohama.art.museum/visit/info/).

### komazawa-olympic-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### roka-koshun-en-garden

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### setagaya-literary-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### tamagawadai-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### setagaya-hachimangu-shrine

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### nerima-art-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### shakujii-castle

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### musashiseki-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### ota-city-local-history-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.reasonCode`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `recommendationEligible`.

### omori-shell-mounds

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.reasonCode`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `recommendationEligible`.

### ikegami-ume-garden

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### ojima-komatsugawa-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### shinozaki-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### shinkawa-senbonzakura

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### adachi-city-local-history-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### senju-ohashi-bridge

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### shobunuma-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### itabashi-city-historical-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### akatsuka-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### suginami-city-local-history-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### sankeien-garden

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### yokohama-museum-of-art

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### osanbashi-terminal

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### yokohama-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### harbor-view-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### motomachi-shopping-street

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### berrick-hall

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### yokohama-tram-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### yokohama-history-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### nippon-maru-memorial-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### yokohama-port-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### yokohama-anpanman-children-s-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### mitsubishi-minatomirai-industrial-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### nogeyama-zoo

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### iseyama-kotaijingu

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kanazawa-bunko

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### honmoku-sancho-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### yokohama-doll-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### yokohama-customs-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### yokohama-port-opening-memorial-hall

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kishamichi-promenade

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### rinko-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### yokohama-bay-bridge

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### yokohama-bay-side-marina

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

## 57. KAI-569 — Backfill verified facts for 42 Greater Kanto places (KAI-563)

- Date: 2026-12-20.
- Reason: Replace placeholder opening hours and parking, missing openingHoursMetadata, source_missing admissions, 15 generic municipal root URLs, 6 HTTP-only URLs, and 3 broken/maintenance/TLS-error URLs across all 42 Kanagawa, Saitama, Ibaraki, and Tochigi places added in KAI-563 using live HTTP-200 official pages checked on 2026-12-20. Mark chigasaki-city-museum-of-art (Nov 9, 2026–Mar 1, 2027) and tokorozawa-aviation-museum (closed until May 1, 2027) as temporarily_closed with recommendationEligible: false.
- Related PR: KAI-569 (Local work).
- Canonical SHA-256: `fdc4af846745` → `90600d94c705`.
- Revert: no.

- Source (2026-12-20): [https://chigamu.jp/](https://chigamu.jp/).
- Source (2026-12-20): [https://chigamu.jp/infoAccess/](https://chigamu.jp/infoAccess/).
- Source (2026-12-20): [https://dobuita-st.com/](https://dobuita-st.com/).
- Source (2026-12-20): [https://dobuita-st.com/access](https://dobuita-st.com/access).
- Source (2026-12-20): [https://greencenter.1110city.com/](https://greencenter.1110city.com/).
- Source (2026-12-20): [https://greencenter.1110city.com/info.html](https://greencenter.1110city.com/info.html).
- Source (2026-12-20): [https://hatimanyama.jp/](https://hatimanyama.jp/).
- Source (2026-12-20): [https://hatimanyama.jp/%e6%96%bd%e8%a8%ad%e8%a9%b3%e7%b4%b0/](https://hatimanyama.jp/%e6%96%bd%e8%a8%ad%e8%a9%b3%e7%b4%b0/).
- Source (2026-12-20): [https://kawagutijinja.sakura.ne.jp/](https://kawagutijinja.sakura.ne.jp/).
- Source (2026-12-20): [https://kawasaki-ac.jp/](https://kawasaki-ac.jp/).
- Source (2026-12-20): [https://kawasaki-todoroki-park.co.jp/guide/track-and-field/](https://kawasaki-todoroki-park.co.jp/guide/track-and-field/).
- Source (2026-12-20): [https://miyagasekankou.com/](https://miyagasekankou.com/).
- Source (2026-12-20): [https://nh.kanagawa-museum.jp/](https://nh.kanagawa-museum.jp/).
- Source (2026-12-20): [https://nh.kanagawa-museum.jp/visit/information.html](https://nh.kanagawa-museum.jp/visit/information.html).
- Source (2026-12-20): [https://sagamiharacitymuseum.jp/](https://sagamiharacitymuseum.jp/).
- Source (2026-12-20): [https://sagamiharacitymuseum.jp/information/guide/](https://sagamiharacitymuseum.jp/information/guide/).
- Source (2026-12-20): [https://saitama-rekimin.spec.ed.jp/](https://saitama-rekimin.spec.ed.jp/).
- Source (2026-12-20): [https://saitama-rekimin.spec.ed.jp/kyuukanbi_kaikanjikan_kanrannryou](https://saitama-rekimin.spec.ed.jp/kyuukanbi_kaikanjikan_kanrannryou).
- Source (2026-12-20): [https://southernbeachchigasaki.com/](https://southernbeachchigasaki.com/).
- Source (2026-12-20): [https://tokorozawa-sakuratown.com/](https://tokorozawa-sakuratown.com/).
- Source (2026-12-20): [https://tokorozawa-sakuratown.com/access.html](https://tokorozawa-sakuratown.com/access.html).
- Source (2026-12-20): [https://tokorozawa-sakuratown.com/guide/hours.html](https://tokorozawa-sakuratown.com/guide/hours.html).
- Source (2026-12-20): [https://visit-tsukuba.jaxa.jp/](https://visit-tsukuba.jaxa.jp/).
- Source (2026-12-20): [https://visit-tsukuba.jaxa.jp/access.html](https://visit-tsukuba.jaxa.jp/access.html).
- Source (2026-12-20): [https://visit-tsukuba.jaxa.jp/reservation.html](https://visit-tsukuba.jaxa.jp/reservation.html).
- Source (2026-12-20): [https://visitsaitamacity.jp/spots/34](https://visitsaitamacity.jp/spots/34).
- Source (2026-12-20): [https://visitsaitamacity.jp/spots/47](https://visitsaitamacity.jp/spots/47).
- Source (2026-12-20): [https://visitsaitamacity.jp/spots/54](https://visitsaitamacity.jp/spots/54).
- Source (2026-12-20): [https://www.chigasaki-museum.jp/](https://www.chigasaki-museum.jp/).
- Source (2026-12-20): [https://www.chigasaki-museum.jp/information/](https://www.chigasaki-museum.jp/information/).
- Source (2026-12-20): [https://www.city.kawaguchi.lg.jp/soshiki/01140/010/cupola/index.html](https://www.city.kawaguchi.lg.jp/soshiki/01140/010/cupola/index.html).
- Source (2026-12-20): [https://www.city.kawaguchi.lg.jp/soshiki/04010/040/42165.html](https://www.city.kawaguchi.lg.jp/soshiki/04010/040/42165.html).
- Source (2026-12-20): [https://www.city.saitama.lg.jp/004/006/003/003/p033549.html](https://www.city.saitama.lg.jp/004/006/003/003/p033549.html).
- Source (2026-12-20): [https://www.expocenter.or.jp/](https://www.expocenter.or.jp/).
- Source (2026-12-20): [https://www.expocenter.or.jp/information/opening/](https://www.expocenter.or.jp/information/opening/).
- Source (2026-12-20): [https://www.expocenter.or.jp/information/price_list/](https://www.expocenter.or.jp/information/price_list/).
- Source (2026-12-20): [https://www.hikawa-jinjya.com/](https://www.hikawa-jinjya.com/).
- Source (2026-12-20): [https://www.kanagawa-park.or.jp/sagamihara/](https://www.kanagawa-park.or.jp/sagamihara/).
- Source (2026-12-20): [https://www.kanagawa-park.or.jp/sagamihara/access.html](https://www.kanagawa-park.or.jp/sagamihara/access.html).
- Source (2026-12-20): [https://www.kanagawa-park.or.jp/tsukuikoshiroyama/](https://www.kanagawa-park.or.jp/tsukuikoshiroyama/).
- Source (2026-12-20): [https://www.kanagawaparks.com/asamizo/](https://www.kanagawaparks.com/asamizo/).
- Source (2026-12-20): [https://www.kanagawaparks.com/asamizo/access.html](https://www.kanagawaparks.com/asamizo/access.html).
- Source (2026-12-20): [https://www.kanagawaparks.com/mikasa/](https://www.kanagawaparks.com/mikasa/).
- Source (2026-12-20): [https://www.kanagawaparks.com/mikasa/news/202604071524526769.html](https://www.kanagawaparks.com/mikasa/news/202604071524526769.html).
- Source (2026-12-20): [https://www.kanagawaparks.com/verny/](https://www.kanagawaparks.com/verny/).
- Source (2026-12-20): [https://www.kawaguchi-bunkazai.jp/kyoudo/bunkazai/CulturalProps/bunkazai_002.html](https://www.kawaguchi-bunkazai.jp/kyoudo/bunkazai/CulturalProps/bunkazai_002.html).
- Source (2026-12-20): [https://www.kawaguchi.science.museum/](https://www.kawaguchi.science.museum/).
- Source (2026-12-20): [https://www.kawaguchi.science.museum/about/guide.html](https://www.kawaguchi.science.museum/about/guide.html).
- Source (2026-12-20): [https://www.kawaguchiauto.jp/](https://www.kawaguchiauto.jp/).
- Source (2026-12-20): [https://www.kawaguchiauto.jp/facilities/access/](https://www.kawaguchiauto.jp/facilities/access/).
- Source (2026-12-20): [https://www.kawaguchiauto.jp/info/faq/](https://www.kawaguchiauto.jp/info/faq/).
- Source (2026-12-20): [https://www.kawasaki-keiba.jp/](https://www.kawasaki-keiba.jp/).
- Source (2026-12-20): [https://www.kawasaki-keiba.jp/access/](https://www.kawasaki-keiba.jp/access/).
- Source (2026-12-20): [https://www.kawasaki-sym-hall.jp/](https://www.kawasaki-sym-hall.jp/).
- Source (2026-12-20): [https://www.kawasaki-sym-hall.jp/visit/access/](https://www.kawasaki-sym-hall.jp/visit/access/).
- Source (2026-12-20): [https://www.kawasakiport.or.jp/](https://www.kawasakiport.or.jp/).
- Source (2026-12-20): [https://www.kawasakiport.or.jp/about/index.html](https://www.kawasakiport.or.jp/about/index.html).
- Source (2026-12-20): [https://www.kawasakiport.or.jp/outdoor/parking.html](https://www.kawasakiport.or.jp/outdoor/parking.html).
- Source (2026-12-20): [https://www.maruetsu-kaihatsu.co.jp/mstown/kawaguchi.html](https://www.maruetsu-kaihatsu.co.jp/mstown/kawaguchi.html).
- Source (2026-12-20): [https://www.muse.pref.tochigi.lg.jp/](https://www.muse.pref.tochigi.lg.jp/).
- Source (2026-12-20): [https://www.muse.pref.tochigi.lg.jp/info/](https://www.muse.pref.tochigi.lg.jp/info/).
- Source (2026-12-20): [https://www.muse.pref.tochigi.lg.jp/info/open.html](https://www.muse.pref.tochigi.lg.jp/info/open.html).
- Source (2026-12-20): [https://www.nature-kawasaki.jp/](https://www.nature-kawasaki.jp/).
- Source (2026-12-20): [https://www.pref.saitama.lg.jp/a1105/news/page/news2026101601.html](https://www.pref.saitama.lg.jp/a1105/news/page/news2026101601.html).
- Source (2026-12-20): [https://www.sagamiko-resort.jp/](https://www.sagamiko-resort.jp/).
- Source (2026-12-20): [https://www.sagamiko-resort.jp/tickets/index.html](https://www.sagamiko-resort.jp/tickets/index.html).
- Source (2026-12-20): [https://www.seibuen-amusement-park.jp/](https://www.seibuen-amusement-park.jp/).
- Source (2026-12-20): [https://www.seibuen-amusement-park.jp/information/](https://www.seibuen-amusement-park.jp/information/).
- Source (2026-12-20): [https://www.seibuen-amusement-park.jp/ticket/](https://www.seibuen-amusement-park.jp/ticket/).
- Source (2026-12-20): [https://www.seseragikan.com/](https://www.seseragikan.com/).
- Source (2026-12-20): [https://www.shinmeisha.or.jp/](https://www.shinmeisha.or.jp/).
- Source (2026-12-20): [https://www.shinmeisha.or.jp/access/](https://www.shinmeisha.or.jp/access/).
- Source (2026-12-20): [https://www.utsunomiya-cvb.org/spot/detail_10010.html](https://www.utsunomiya-cvb.org/spot/detail_10010.html).
- Source (2026-12-20): [https://www.yokosuka-moa.jp/](https://www.yokosuka-moa.jp/).
- Source (2026-12-20): [https://www.yokosuka-moa.jp/outline/index.html](https://www.yokosuka-moa.jp/outline/index.html).
- Source (2026-12-20): [https://www.yumemizoo.com/](https://www.yumemizoo.com/).

### southern-beach-chigasaki

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### chigasaki-city-museum-of-art

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.reasonCode`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`, `recommendationEligible`.

### chigasaki-city-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### yokosuka-museum-of-art

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### mikasa-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### verny-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### dobuita-street

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kanagawa-prefectural-museum-of-natural-history

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### sagamihara-city-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### sagamihara-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### sagamihara-asamizo-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### lake-miyagase

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### tsukui-castle

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### sagamihara-hikawa-shrine

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### sagamiko-resort-mori-mori

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### yumemigasaki-zoological-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### kawasaki-science-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kawasaki-racecourse

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### muza-kawasaki-symphony-hall

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### kawasaki-art-center

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### todoroki-athletics-stadium

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### nikaryo-canal

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### kawaguchi-city-green-center

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### kawaguchi-science-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### cupola-kawaguchi

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### kawaguchi-shrine

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### akayama-castle

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### kawaguchi-auto-racecourse

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### tokorozawa-aviation-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.reasonCode`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `recommendationEligible`.

### tokorozawa-sakura-town

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### seibuen-yuenchi

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### tokorozawa-shinmei-shrine

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### saitama-prefectural-museum-of-history-and-folklore

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### iwatsuki-castle

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### minuma-tsusenbori

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### saitama-arts-theater

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### jaxa-tsukuba-space-center

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### tsukuba-expo-center

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### utsunomiya-castle-ruins-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### hachimanyama-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### tochigi-prefectural-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### kawasaki-marien

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

## 58. KAI-570 — Backfill verified facts for 42 Chiba and Chubu places (KAI-564)

- Date: 2026-12-20.
- Reason: Replace placeholder opening hours and parking, missing openingHoursMetadata, remaining 6 source_missing admissions, 8 generic municipal root URLs, 5 HTTP-only URLs, and hamamatsu-castle maintenance redirect across all 42 Chiba, Shizuoka, Aichi, Gifu, and Niigata places added in KAI-564 using live HTTP-200 official pages checked on 2026-12-20. Mark funabashi-city-museum (closed July 1, 2026–late March 2027 for interior renovation) as temporarily_closed with recommendationEligible: false.
- Related PR: KAI-570 (Local work).
- Canonical SHA-256: `90600d94c705` → `f824ec5c0ca1`.
- Revert: no.

- Source (2026-12-20): [https://asuke.info/korankei/](https://asuke.info/korankei/).
- Source (2026-12-20): [https://asukeyashiki.jp/](https://asukeyashiki.jp/).
- Source (2026-12-20): [https://daijuji.jp/](https://daijuji.jp/).
- Source (2026-12-20): [https://daijuji.jp/access/](https://daijuji.jp/access/).
- Source (2026-12-20): [https://daijuji.jp/parking/](https://daijuji.jp/parking/).
- Source (2026-12-20): [https://e-flowerpark.com/](https://e-flowerpark.com/).
- Source (2026-12-20): [https://e-flowerpark.com/price/](https://e-flowerpark.com/price/).
- Source (2026-12-20): [https://furusatomura.pref.niigata.jp/](https://furusatomura.pref.niigata.jp/).
- Source (2026-12-20): [https://furusatomura.pref.niigata.jp/access/](https://furusatomura.pref.niigata.jp/access/).
- Source (2026-12-20): [https://gifu-daibutsu.com/](https://gifu-daibutsu.com/).
- Source (2026-12-20): [https://hamamatsu-daisuki.net/ieyasu/place/spot/](https://hamamatsu-daisuki.net/ieyasu/place/spot/).
- Source (2026-12-20): [https://maruchiba.jp/spot/detail_10076.html](https://maruchiba.jp/spot/detail_10076.html).
- Source (2026-12-20): [https://mitsui-shopping-park.com/lalaport/tokyo-bay/](https://mitsui-shopping-park.com/lalaport/tokyo-bay/).
- Source (2026-12-20): [https://mitsui-shopping-park.com/lalaport/tokyo-bay/access/](https://mitsui-shopping-park.com/lalaport/tokyo-bay/access/).
- Source (2026-12-20): [https://mitsui-shopping-park.com/lalaport/tokyo-bay/info/](https://mitsui-shopping-park.com/lalaport/tokyo-bay/info/).
- Source (2026-12-20): [https://nagoyaaqua.jp/](https://nagoyaaqua.jp/).
- Source (2026-12-20): [https://nagoyaaqua.jp/access/](https://nagoyaaqua.jp/access/).
- Source (2026-12-20): [https://nagoyaaqua.jp/fee/](https://nagoyaaqua.jp/fee/).
- Source (2026-12-20): [https://nihondaira-yume-terrace.jp/](https://nihondaira-yume-terrace.jp/).
- Source (2026-12-20): [https://nihondaira-yume-terrace.jp/guide](https://nihondaira-yume-terrace.jp/guide).
- Source (2026-12-20): [https://ryotanji.com/](https://ryotanji.com/).
- Source (2026-12-20): [https://ryotanji.com/annai/access.html](https://ryotanji.com/annai/access.html).
- Source (2026-12-20): [https://ryotanji.com/pdf/Rhaikan.pdf](https://ryotanji.com/pdf/Rhaikan.pdf).
- Source (2026-12-20): [https://shibori-kaikan.com/](https://shibori-kaikan.com/).
- Source (2026-12-20): [https://shibori-kaikan.com/information](https://shibori-kaikan.com/information).
- Source (2026-12-20): [https://shibori-kaikan.com/information/access](https://shibori-kaikan.com/information/access).
- Source (2026-12-20): [https://shizubi.jp/](https://shizubi.jp/).
- Source (2026-12-20): [https://shizubi.jp/museum_guide/about/](https://shizubi.jp/museum_guide/about/).
- Source (2026-12-20): [https://shizubi.jp/museum_guide/parking/](https://shizubi.jp/museum_guide/parking/).
- Source (2026-12-20): [https://tsurumapark.info/](https://tsurumapark.info/).
- Source (2026-12-20): [https://tsurumapark.info/access/](https://tsurumapark.info/access/).
- Source (2026-12-20): [https://visit-suruga.com/en/spots/history-culture/shizuokasengenjinja/](https://visit-suruga.com/en/spots/history-culture/shizuokasengenjinja/).
- Source (2026-12-20): [https://visit-suruga.com/spots/history-culture/shizuokasengenjinja/](https://visit-suruga.com/spots/history-culture/shizuokasengenjinja/).
- Source (2026-12-20): [https://www.city.funabashi.lg.jp/shisetsu/bunka/0001/0005/0001/p011081.html](https://www.city.funabashi.lg.jp/shisetsu/bunka/0001/0005/0001/p011081.html).
- Source (2026-12-20): [https://www.city.kisarazu.lg.jp/soshiki/kyoikuiinkai/kyodohakubutsukankinnosuzu/1/2993.html](https://www.city.kisarazu.lg.jp/soshiki/kyoikuiinkai/kyodohakubutsukankinnosuzu/1/2993.html).
- Source (2026-12-20): [https://www.city.matsudo.chiba.jp/m_muse/index.html](https://www.city.matsudo.chiba.jp/m_muse/index.html).
- Source (2026-12-20): [https://www.city.matsudo.chiba.jp/shisetsu-guide/kouen_ryokuka/top/koutuu.html](https://www.city.matsudo.chiba.jp/shisetsu-guide/kouen_ryokuka/top/koutuu.html).
- Source (2026-12-20): [https://www.city.matsudo.chiba.jp/shisetsu-guide/kouen_ryokuka/top/riyouannnai/index.html](https://www.city.matsudo.chiba.jp/shisetsu-guide/kouen_ryokuka/top/riyouannnai/index.html).
- Source (2026-12-20): [https://www.city.nagoya.jp/kankou/rekishi/1004614/1004627/1016058.html](https://www.city.nagoya.jp/kankou/rekishi/1004614/1004627/1016058.html).
- Source (2026-12-20): [https://www.city.nagoya.jp/kankou/rekishi/1017254/1017255.html](https://www.city.nagoya.jp/kankou/rekishi/1017254/1017255.html).
- Source (2026-12-20): [https://www.city.okazaki.lg.jp/museum/](https://www.city.okazaki.lg.jp/museum/).
- Source (2026-12-20): [https://www.city.okazaki.lg.jp/museum/raikan/1010135.html](https://www.city.okazaki.lg.jp/museum/raikan/1010135.html).
- Source (2026-12-20): [https://www.f-keiba.com/](https://www.f-keiba.com/).
- Source (2026-12-20): [https://www.hamazoo.net/](https://www.hamazoo.net/).
- Source (2026-12-20): [https://www.hamazoo.net/information.php](https://www.hamazoo.net/information.php).
- Source (2026-12-20): [https://www.jra.go.jp/facilities/race/nakayama/](https://www.jra.go.jp/facilities/race/nakayama/).
- Source (2026-12-20): [https://www.jra.go.jp/facilities/race/nakayama/access/](https://www.jra.go.jp/facilities/race/nakayama/access/).
- Source (2026-12-20): [https://www.kakukyu.jp/facilities_tours.asp](https://www.kakukyu.jp/facilities_tours.asp).
- Source (2026-12-20): [https://www.kanzanji.gr.jp/](https://www.kanzanji.gr.jp/).
- Source (2026-12-20): [https://www.marinepia.or.jp/](https://www.marinepia.or.jp/).
- Source (2026-12-20): [https://www.marinepia.or.jp/access/](https://www.marinepia.or.jp/access/).
- Source (2026-12-20): [https://www.marinepia.or.jp/info/](https://www.marinepia.or.jp/info/).
- Source (2026-12-20): [https://www.matsudojinja.com/](https://www.matsudojinja.com/).
- Source (2026-12-20): [https://www.meijyo-fp.com/](https://www.meijyo-fp.com/).
- Source (2026-12-20): [https://www.meijyo-fp.com/access/index.html](https://www.meijyo-fp.com/access/index.html).
- Source (2026-12-20): [https://www.museum.toyota.aichi.jp/](https://www.museum.toyota.aichi.jp/).
- Source (2026-12-20): [https://www.museum.toyota.aichi.jp/visit/](https://www.museum.toyota.aichi.jp/visit/).
- Source (2026-12-20): [https://www.museum.toyota.aichi.jp/visit/admission.html](https://www.museum.toyota.aichi.jp/visit/admission.html).
- Source (2026-12-20): [https://www.nakatajima-sakyu.org/](https://www.nakatajima-sakyu.org/).
- Source (2026-12-20): [https://www.ncam.jp/](https://www.ncam.jp/).
- Source (2026-12-20): [https://www.ncam.jp/access/](https://www.ncam.jp/access/).
- Source (2026-12-20): [https://www.ncam.jp/usage/](https://www.ncam.jp/usage/).
- Source (2026-12-20): [https://www.premiumoutlets.co.jp/gotemba/](https://www.premiumoutlets.co.jp/gotemba/).
- Source (2026-12-20): [https://www.premiumoutlets.co.jp/gotemba/information/](https://www.premiumoutlets.co.jp/gotemba/information/).
- Source (2026-12-20): [https://www.rekihaku.gifu.gifu.jp/](https://www.rekihaku.gifu.gifu.jp/).
- Source (2026-12-20): [https://www.rekihaku.gifu.gifu.jp/guide/](https://www.rekihaku.gifu.gifu.jp/guide/).
- Source (2026-12-20): [https://www.sambanze.jp/](https://www.sambanze.jp/).
- Source (2026-12-20): [https://www.toshogu.or.jp/access/](https://www.toshogu.or.jp/access/).
- Source (2026-12-20): [https://www.toshogu.or.jp/english/](https://www.toshogu.or.jp/english/).
- Source (2026-12-20): [https://www.toshogu.or.jp/worship/fees.php](https://www.toshogu.or.jp/worship/fees.php).
- Source (2026-12-20): [https://www.toyota-stadium.co.jp/](https://www.toyota-stadium.co.jp/).
- Source (2026-12-20): [https://www.toyota-stadium.co.jp/access/](https://www.toyota-stadium.co.jp/access/).
- Source (2026-12-20): [https://www.ukaimuseum.jp/](https://www.ukaimuseum.jp/).
- Source (2026-12-20): [https://www.ukaimuseum.jp/guide](https://www.ukaimuseum.jp/guide).
- Source (2026-12-20): [https://www.umihotaru.com/](https://www.umihotaru.com/).
- Source (2026-12-20): [https://www.visit-shizuoka.com/feature/detail_19.html](https://www.visit-shizuoka.com/feature/detail_19.html).
- Source (2026-12-20): [https://www.umihotaru.com/guide/](https://www.umihotaru.com/guide/).
- Source (2026-12-20): [https://www.sambanze.jp/information/info_park.html](https://www.sambanze.jp/information/info_park.html).
- Source (2026-12-20): [https://www.toyota-stadium.co.jp/visit/](https://www.toyota-stadium.co.jp/visit/).
- Source (2026-12-20): [https://www.nakatajima-sakyu.org/nakatajima-sakyu/](https://www.nakatajima-sakyu.org/nakatajima-sakyu/).
- Source (2026-12-20): [https://www.kanzanji.gr.jp/onsen](https://www.kanzanji.gr.jp/onsen).

### umihotaru

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kisarazu-city-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### funabashi-city-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.reasonCode`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`, `recommendationEligible`.

### funabashi-sanbanze-seaside-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.reasonCode`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### funabashi-daijingu

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### funabashi-racecourse

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.cost.min`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### lalaport-tokyo-bay

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.reasonCode`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### nakayama-racecourse

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### matsudo-city-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### matsudo-21st-century-forest-and-square

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### matsudo-shrine

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### gotemba-premium-outlets

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### korankei-gorge

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### toyota-municipal-museum-of-art

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.checkedAt`, `admission.reasonCode`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### sanshu-asuke-yashiki

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### toyota-stadium

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### gifu-city-museum-of-history

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### nagaragawa-ukai-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### gifu-great-buddha

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### hamamatsu-castle

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### hamamatsu-flower-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### hamamatsu-city-zoo

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### nakatajima-sand-dunes

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.reasonCode`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kanzanji-onsen

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### ryotanji-temple

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### daijuji-temple

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### hatcho-miso-no-sato

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### okazaki-city-museum-of-art

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kunozan-toshogu-shrine

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### nihondaira

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### shizuoka-sengen-shrine

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### shizuoka-city-museum-of-art

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### mariko-juku

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### niigata-city-aquarium-marinepia

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### niigata-furusato-village

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### niigata-city-art-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### port-of-nagoya-public-aquarium

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### shikemichi

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### tsuruma-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### meijo-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### arimatsu-shibori-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### nagoya-city-archives

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

## 59. KAI-571 — Backfill verified facts for 47 Western and Northern Japan places (KAI-565)

- Date: 2026-12-20.
- Reason: Replace placeholder opening hours and parking, missing openingHoursMetadata, remaining 13 source_missing admissions, 9 generic municipal root URLs, 10 HTTP-only URLs, and dead/503 URLs (osaka-museum-of-history, hanamiyama-park) across all 47 Kansai, Chugoku, Kyushu, Hokkaido, and Tohoku places added in KAI-565 using live HTTP-200 official pages checked on 2026-12-20. Mark himeji-city-museum-of-art (Apr 1, 2026–late Dec 2027) and ishin-furusato-museum (Nov 24, 2026–Jan 22, 2027) as temporarily_closed with recommendationEligible: false.
- Related PR: KAI-571 (Local work).
- Canonical SHA-256: `f824ec5c0ca1` → `6890f0b56907`.
- Revert: no.

- Source (2026-12-20): [https://americamura.jp/](https://americamura.jp/).
- Source (2026-12-20): [https://hamadera.osaka-park.or.jp/](https://hamadera.osaka-park.or.jp/).
- Source (2026-12-20): [https://hamadera.osaka-park.or.jp/access/](https://hamadera.osaka-park.or.jp/access/).
- Source (2026-12-20): [https://hiraodai.net/](https://hiraodai.net/).
- Source (2026-12-20): [https://ikedazoo.jp/](https://ikedazoo.jp/).
- Source (2026-12-20): [https://ishinfurusatokan.info/](https://ishinfurusatokan.info/).
- Source (2026-12-20): [https://ishinfurusatokan.info/2026kyukan/](https://ishinfurusatokan.info/2026kyukan/).
- Source (2026-12-20): [https://jozankei.jp/](https://jozankei.jp/).
- Source (2026-12-20): [https://kmma.jp/](https://kmma.jp/).
- Source (2026-12-20): [https://kokura-castle.jp/](https://kokura-castle.jp/).
- Source (2026-12-20): [https://kumamoto-city-museum.jp/](https://kumamoto-city-museum.jp/).
- Source (2026-12-20): [https://moerenumapark.jp/](https://moerenumapark.jp/).
- Source (2026-12-20): [https://moerenumapark.jp/access/](https://moerenumapark.jp/access/).
- Source (2026-12-20): [https://okurayama-jump.jp/](https://okurayama-jump.jp/).
- Source (2026-12-20): [https://okurayama-jump.jp/guide/](https://okurayama-jump.jp/guide/).
- Source (2026-12-20): [https://omnh.jp/](https://omnh.jp/).
- Source (2026-12-20): [https://omnh.jp/guide_top/guide](https://omnh.jp/guide_top/guide).
- Source (2026-12-20): [https://osaka-info.jp/spot/hozenji-yokocho/](https://osaka-info.jp/spot/hozenji-yokocho/).
- Source (2026-12-20): [https://osaka-koreatown.com/](https://osaka-koreatown.com/).
- Source (2026-12-20): [https://sapporo-olympicmuseum.jp/](https://sapporo-olympicmuseum.jp/).
- Source (2026-12-20): [https://space-park.jp/](https://space-park.jp/).
- Source (2026-12-20): [https://space-park.jp/guide/](https://space-park.jp/guide/).
- Source (2026-12-20): [https://takinopark.com/](https://takinopark.com/).
- Source (2026-12-20): [https://takinopark.com/guide/fee/](https://takinopark.com/guide/fee/).
- Source (2026-12-20): [https://temple.nichiren.or.jp/5041001-myokokuji/](https://temple.nichiren.or.jp/5041001-myokokuji/).
- Source (2026-12-20): [https://terukunijinja.jp/](https://terukunijinja.jp/).
- Source (2026-12-20): [https://www.central-park.co.jp/](https://www.central-park.co.jp/).
- Source (2026-12-20): [https://www.central-park.co.jp/ticket/](https://www.central-park.co.jp/ticket/).
- Source (2026-12-20): [https://www.city.akita.lg.jp/kanko/kanrenshisetsu/1003617/1002325.html](https://www.city.akita.lg.jp/kanko/kanrenshisetsu/1003617/1002325.html).
- Source (2026-12-20): [https://www.city.akita.lg.jp/kanko/kanrenshisetsu/1003617/index.html](https://www.city.akita.lg.jp/kanko/kanrenshisetsu/1003617/index.html).
- Source (2026-12-20): [https://www.city.asahikawa.hokkaido.jp/hakubutukan/index.html](https://www.city.asahikawa.hokkaido.jp/hakubutukan/index.html).
- Source (2026-12-20): [https://www.city.himeji.lg.jp/art/](https://www.city.himeji.lg.jp/art/).
- Source (2026-12-20): [https://www.city.himeji.lg.jp/art/0000007568.html](https://www.city.himeji.lg.jp/art/0000007568.html).
- Source (2026-12-20): [https://www.city.himeji.lg.jp/art/0000032163.html](https://www.city.himeji.lg.jp/art/0000032163.html).
- Source (2026-12-20): [https://www.city.himeji.lg.jp/kanko/0000002775.html](https://www.city.himeji.lg.jp/kanko/0000002775.html).
- Source (2026-12-20): [https://www.city.koriyama.lg.jp/site/artmuseum/](https://www.city.koriyama.lg.jp/site/artmuseum/).
- Source (2026-12-20): [https://www.city.koriyama.lg.jp/soshiki/132/3252.html](https://www.city.koriyama.lg.jp/soshiki/132/3252.html).
- Source (2026-12-20): [https://www.city.koriyama.lg.jp/soshiki/144/3089.html](https://www.city.koriyama.lg.jp/soshiki/144/3089.html).
- Source (2026-12-20): [https://www.city.sakai.lg.jp/kurashi/koen/shokai/daisenkouen.html](https://www.city.sakai.lg.jp/kurashi/koen/shokai/daisenkouen.html).
- Source (2026-12-20): [https://www.city.sapporo.jp/zoo/](https://www.city.sapporo.jp/zoo/).
- Source (2026-12-20): [https://www.city.sapporo.jp/zoo/info/index.html](https://www.city.sapporo.jp/zoo/info/index.html).
- Source (2026-12-20): [https://www.daisenteien.jp/](https://www.daisenteien.jp/).
- Source (2026-12-20): [https://www.ezooko.jp/](https://www.ezooko.jp/).
- Source (2026-12-20): [https://www.ezuko-park.com/](https://www.ezuko-park.com/).
- Source (2026-12-20): [https://www.hanamiyama.jp/](https://www.hanamiyama.jp/).
- Source (2026-12-20): [https://www.hanamiyama.jp/access/](https://www.hanamiyama.jp/access/).
- Source (2026-12-20): [https://www.hiroshima-moca.jp/](https://www.hiroshima-moca.jp/).
- Source (2026-12-20): [https://www.hiroshima-moca.jp/moca/guide](https://www.hiroshima-moca.jp/moca/guide).
- Source (2026-12-20): [https://www.hitsujigaoka.jp/](https://www.hitsujigaoka.jp/).
- Source (2026-12-20): [https://www.hitsujigaoka.jp/business_information/](https://www.hitsujigaoka.jp/business_information/).
- Source (2026-12-20): [https://www.honmyouji.jp/](https://www.honmyouji.jp/).
- Source (2026-12-20): [https://www.ivysquare.co.jp/](https://www.ivysquare.co.jp/).
- Source (2026-12-20): [https://www.ivysquare.co.jp/access/](https://www.ivysquare.co.jp/access/).
- Source (2026-12-20): [https://www.kaikyokan.com/](https://www.kaikyokan.com/).
- Source (2026-12-20): [https://www.kaiseizan-park.com/](https://www.kaiseizan-park.com/).
- Source (2026-12-20): [https://www.kato-jinja.or.jp/](https://www.kato-jinja.or.jp/).
- Source (2026-12-20): [https://www.kato-jinja.or.jp/visit/](https://www.kato-jinja.or.jp/visit/).
- Source (2026-12-20): [https://www.kidsplaza.or.jp/](https://www.kidsplaza.or.jp/).
- Source (2026-12-20): [https://www.kidsplaza.or.jp/info/](https://www.kidsplaza.or.jp/info/).
- Source (2026-12-20): [https://www.miyazaki-city-zoo.jp/](https://www.miyazaki-city-zoo.jp/).
- Source (2026-12-20): [https://www.mozu8.com/](https://www.mozu8.com/).
- Source (2026-12-20): [https://www.mozu8.com/kakusyu-kigan](https://www.mozu8.com/kakusyu-kigan).
- Source (2026-12-20): [https://www.mozu8.com/koutuu](https://www.mozu8.com/koutuu).
- Source (2026-12-20): [https://www.osakamushis.jp/](https://www.osakamushis.jp/).
- Source (2026-12-20): [https://www.osakamushis.jp/visit/access.html](https://www.osakamushis.jp/visit/access.html).
- Source (2026-12-20): [https://www.osakamushis.jp/visit/fee.html](https://www.osakamushis.jp/visit/fee.html).
- Source (2026-12-20): [https://www.otokoyama.com/](https://www.otokoyama.com/).
- Source (2026-12-20): [https://www.pref.okayama.lg.jp/site/kenhaku/](https://www.pref.okayama.lg.jp/site/kenhaku/).
- Source (2026-12-20): [https://www.sakai-tcb.or.jp/spot/detail/121](https://www.sakai-tcb.or.jp/spot/detail/121).
- Source (2026-12-20): [https://www.sakai-tcb.or.jp/spot/detail/153](https://www.sakai-tcb.or.jp/spot/detail/153).
- Source (2026-12-20): [https://www.sakai-tcb.or.jp/spot/detail/51](https://www.sakai-tcb.or.jp/spot/detail/51).
- Source (2026-12-20): [https://www.sci-museum.jp/](https://www.sci-museum.jp/).
- Source (2026-12-20): [https://www.sci-museum.jp/info/access/](https://www.sci-museum.jp/info/access/).
- Source (2026-12-20): [https://www.sci-museum.jp/info/guide/](https://www.sci-museum.jp/info/guide/).
- Source (2026-12-20): [https://www.shiroikoibitopark.jp/](https://www.shiroikoibitopark.jp/).
- Source (2026-12-20): [https://www.shiroikoibitopark.jp/facility/counter.html](https://www.shiroikoibitopark.jp/facility/counter.html).

### daisen-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### mozu-hachimangu-shrine

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### nanshuji-temple

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### myokokuji-temple

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### old-sakai-lighthouse

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### hamadera-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### himeji-city-museum-of-art

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.cost.reason`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `admission.reasonCode`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`, `recommendationEligible`.

### himeji-central-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### tegarayama-central-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### osaka-museum-of-history

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### osaka-science-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### osaka-museum-of-natural-history

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kids-plaza-osaka

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### america-mura

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### hozenji-yokocho

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### tsuruhashi-korea-town

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### okayama-prefectural-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### ikeda-zoo

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kaikyokan

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kurashiki-ivy-square

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### hiroshima-city-museum-of-contemporary-art

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kumamoto-city-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kumamoto-city-zoo-botanical-gardens

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### honmyoji-temple

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kato-shrine

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### ezu-lake-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kokura-castle

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### hiraodai-karst-plateau

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### kitakyushu-city-museum-of-art

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### terukuni-shrine

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### ishin-furusato-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.reasonCode`, `admission.cost.reason`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`, `recommendationEligible`.

### miyazaki-city-phoenix-zoo

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.provenance`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.sourceUrls`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### otokoyama-sake-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### asahikawa-city-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### shiroi-koibito-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### hitsujigaoka-observation-hill

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

### moerenuma-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### takino-suzuran-hillside-national-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### jozankei-onsen

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### sapporo-maruyama-zoo

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### okurayama-ski-jump-stadium-and-sapporo-winter-sports-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### koriyama-city-museum-of-art

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### kaiseizan-park-and-kaiseizan-daijingu

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### koriyama-fureai-science-museum-space-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### nunobiki-windy-plateau

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `admission.basis`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### akita-city-red-brick-museum

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`.

### hanamiyama-park

- Changed paths: `parking`, `parkingJa`, `openingHours`, `openingHoursJa`, `content.en.reservation`, `content.en.parking`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.parking`, `content.ja.openingHours`, `officialWebsite`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.checkedAt`, `editorial.changeSummary`, `editorial.sources`, `editorial.fieldSources.openingHours`, `editorial.fieldSources.admission`, `openingHoursMetadata`, `reservation`, `reservationJa`.

## 60. KAI-572 (1/2) — Replace 80 DNS-missing, refused, 500/503, and wrong official/source URLs

- Date: 2026-12-20.
- Reason: Correct broken and misdirected links, align admission and hours with replacement evidence, and distinguish optional activities from required entry.
- Related PR: KAI-572 (1/2) (Local work).
- Canonical SHA-256: `6890f0b56907` → `9746238cdfb7`.
- Revert: no.

- Source (2026-12-20): [https://akita-fun.jp/spots/14](https://akita-fun.jp/spots/14).
- Source (2026-12-20): [https://akita-fun.jp/spots/4](https://akita-fun.jp/spots/4).
- Source (2026-12-20): [https://akiyoshidai-park.com/spot/akiyoshi-do.html](https://akiyoshidai-park.com/spot/akiyoshi-do.html).
- Source (2026-12-20): [https://ashigara-local.jp/](https://ashigara-local.jp/).
- Source (2026-12-20): [https://asomuse.jp/](https://asomuse.jp/).
- Source (2026-12-20): [https://bepputower.co.jp/](https://bepputower.co.jp/).
- Source (2026-12-20): [https://chokaitobishima.com/](https://chokaitobishima.com/).
- Source (2026-12-20): [https://daytrip-izushi.jp/](https://daytrip-izushi.jp/).
- Source (2026-12-20): [https://feel-the-zao.jp/tour/tour-660/](https://feel-the-zao.jp/tour/tour-660/).
- Source (2026-12-20): [https://fuefukigawafp.co.jp/](https://fuefukigawafp.co.jp/).
- Source (2026-12-20): [https://fuku-iro.jp/](https://fuku-iro.jp/).
- Source (2026-12-20): [https://hamamatsu-daisuki.net/](https://hamamatsu-daisuki.net/).
- Source (2026-12-20): [https://hpmmuseum.jp/?lang=eng](https://hpmmuseum.jp/?lang=eng).
- Source (2026-12-20): [https://ichijo-dani.com/](https://ichijo-dani.com/).
- Source (2026-12-20): [https://inasayama.info/](https://inasayama.info/).
- Source (2026-12-20): [https://inasayama.info/observatory/](https://inasayama.info/observatory/).
- Source (2026-12-20): [https://kaminoyama-castle.info/](https://kaminoyama-castle.info/).
- Source (2026-12-20): [https://kyoukaigun.jp/](https://kyoukaigun.jp/).
- Source (2026-12-20): [https://kyoukaigun.jp/en/](https://kyoukaigun.jp/en/).
- Source (2026-12-20): [https://kyusendo.jp/](https://kyusendo.jp/).
- Source (2026-12-20): [https://misasaonsen.jp/](https://misasaonsen.jp/).
- Source (2026-12-20): [https://mt-myogi.net/](https://mt-myogi.net/).
- Source (2026-12-20): [https://myougi.or.jp/](https://myougi.or.jp/).
- Source (2026-12-20): [https://nagoyaaqua.jp/garden-pier/port-building/](https://nagoyaaqua.jp/garden-pier/port-building/).
- Source (2026-12-20): [https://naramachiinfo.jp/](https://naramachiinfo.jp/).
- Source (2026-12-20): [https://ninnaji.jp/](https://ninnaji.jp/).
- Source (2026-12-20): [https://okageyokocho.com/](https://okageyokocho.com/).
- Source (2026-12-20): [https://oya-stone-city.jp/](https://oya-stone-city.jp/).
- Source (2026-12-20): [https://saikoku33.gr.jp/](https://saikoku33.gr.jp/).
- Source (2026-12-20): [https://sankan.kunaicho.go.jp/english/index.html](https://sankan.kunaicho.go.jp/english/index.html).
- Source (2026-12-20): [https://sapporo-bier-garten.jp/other/museum/](https://sapporo-bier-garten.jp/other/museum/).
- Source (2026-12-20): [https://shinsekaiofficial.com/](https://shinsekaiofficial.com/).
- Source (2026-12-20): [https://shodoshima.or.jp/](https://shodoshima.or.jp/).
- Source (2026-12-20): [https://spa-u.net/](https://spa-u.net/).
- Source (2026-12-20): [https://sumpu-castlepark.com/](https://sumpu-castlepark.com/).
- Source (2026-12-20): [https://t-navi.city.taito.lg.jp/](https://t-navi.city.taito.lg.jp/).
- Source (2026-12-20): [https://taketomijima.jp/](https://taketomijima.jp/).
- Source (2026-12-20): [https://tazawako-kakunodate.com/spots/6225/](https://tazawako-kakunodate.com/spots/6225/).
- Source (2026-12-20): [https://towadako.or.jp/](https://towadako.or.jp/).
- Source (2026-12-20): [https://travel-matsumae.jp/spot/%E6%9D%BE%E5%89%8D%E5%9F%8E/](https://travel-matsumae.jp/spot/%E6%9D%BE%E5%89%8D%E5%9F%8E/).
- Source (2026-12-20): [https://visit-chiyoda.tokyo/en/](https://visit-chiyoda.tokyo/en/).
- Source (2026-12-20): [https://visit-minato-city.tokyo/en/](https://visit-minato-city.tokyo/en/).
- Source (2026-12-20): [https://visitshirakami.com/](https://visitshirakami.com/).
- Source (2026-12-20): [https://www.akiuonsenkumiai.com/](https://www.akiuonsenkumiai.com/).
- Source (2026-12-20): [https://www.aso-volcano.jp/](https://www.aso-volcano.jp/).
- Source (2026-12-20): [https://www.beppu-jigoku.com/](https://www.beppu-jigoku.com/).
- Source (2026-12-20): [https://www.city.sakai.lg.jp/kanko/rekishi/sei/index.html](https://www.city.sakai.lg.jp/kanko/rekishi/sei/index.html).
- Source (2026-12-20): [https://www.city.ueda.nagano.jp/site/uedajo/](https://www.city.ueda.nagano.jp/site/uedajo/).
- Source (2026-12-20): [https://www.eco-oirase.com/ja](https://www.eco-oirase.com/ja).
- Source (2026-12-20): [https://www.feel-kobe.jp/facilities/0000000093/](https://www.feel-kobe.jp/facilities/0000000093/).
- Source (2026-12-20): [https://www.hirosakipark.jp/](https://www.hirosakipark.jp/).
- Source (2026-12-20): [https://www.ikaho-kankou.com/](https://www.ikaho-kankou.com/).
- Source (2026-12-20): [https://www.inacity.jp/kankojoho/sakura_meisho/takatojoshi_sakura/index.html](https://www.inacity.jp/kankojoho/sakura_meisho/takatojoshi_sakura/index.html).
- Source (2026-12-20): [https://www.kanagawa-kankou.or.jp/spot/1234](https://www.kanagawa-kankou.or.jp/spot/1234).
- Source (2026-12-20): [https://www.kanko-toshima.jp/](https://www.kanko-toshima.jp/).
- Source (2026-12-20): [https://www.kensetsu.metro.tokyo.lg.jp/jimusho/toubuk/ueno](https://www.kensetsu.metro.tokyo.lg.jp/jimusho/toubuk/ueno).
- Source (2026-12-20): [https://www.kitokitohimi.com/](https://www.kitokitohimi.com/).
- Source (2026-12-20): [https://www.kunaicho.go.jp/visit/higashigyoen/index.html](https://www.kunaicho.go.jp/visit/higashigyoen/index.html).
- Source (2026-12-20): [https://www.miho.jp/en/](https://www.miho.jp/en/).
- Source (2026-12-20): [https://www.mojiko.info/](https://www.mojiko.info/).
- Source (2026-12-20): [https://www.my-kagawa.jp/feature/yashima/top](https://www.my-kagawa.jp/feature/yashima/top).
- Source (2026-12-20): [https://www.my-kagawa.jp/ritsuringarden/](https://www.my-kagawa.jp/ritsuringarden/).
- Source (2026-12-20): [https://www.nagoya-info.jp/en/spot/detail/11/](https://www.nagoya-info.jp/en/spot/detail/11/).
- Source (2026-12-20): [https://www.nagoyajo.city.nagoya.jp/](https://www.nagoyajo.city.nagoya.jp/).
- Source (2026-12-20): [https://www.nakijinson.jp/spot.php?id=13&ct=1](https://www.nakijinson.jp/spot.php?id=13&ct=1).
- Source (2026-12-20): [https://www.naraijuku.com/](https://www.naraijuku.com/).
- Source (2026-12-20): [https://www.nasukogen.org/](https://www.nasukogen.org/).
- Source (2026-12-20): [https://www.notohantou.com/](https://www.notohantou.com/).
- Source (2026-12-20): [https://www.oki-geopark.jp/](https://www.oki-geopark.jp/).
- Source (2026-12-20): [https://www.pref.kumamoto.jp/site/museum/](https://www.pref.kumamoto.jp/site/museum/).
- Source (2026-12-20): [https://www.princehotels.co.jp/amuse/onioshidashi/](https://www.princehotels.co.jp/amuse/onioshidashi/).
- Source (2026-12-20): [https://www.sapporo.travel/en/night-view-guide/spot/susukino/](https://www.sapporo.travel/en/night-view-guide/spot/susukino/).
- Source (2026-12-20): [https://www.sasebo99.com/tour/100011](https://www.sasebo99.com/tour/100011).
- Source (2026-12-20): [https://www.shosenkyo-kankoukyokai.com/](https://www.shosenkyo-kankoukyokai.com/).
- Source (2026-12-20): [https://www.syonyudo.com/](https://www.syonyudo.com/).
- Source (2026-12-20): [https://www.takedajinja.or.jp/](https://www.takedajinja.or.jp/).
- Source (2026-12-20): [https://www.takeo-kk.net/](https://www.takeo-kk.net/).
- Source (2026-12-20): [https://www.ujikamijinja.jp/](https://www.ujikamijinja.jp/).
- Source (2026-12-20): [https://www.visitogasawara.com/](https://www.visitogasawara.com/).
- Source (2026-12-20): [https://www.zushitrip.com/](https://www.zushitrip.com/).
- Source (2026-12-20): [https://www.syonyudo.com/%E5%85%A5%E5%A0%B4%E6%96%99%E9%87%91/](https://www.syonyudo.com/%E5%85%A5%E5%A0%B4%E6%96%99%E9%87%91/).
- Source (2026-12-20): [https://www.pref.kumamoto.jp/site/museum/177223.html](https://www.pref.kumamoto.jp/site/museum/177223.html).
- Source (2026-12-20): [https://kyusendo.jp/play/course](https://kyusendo.jp/play/course).
- Source (2026-12-20): [https://inasayama.info/ropeway/](https://inasayama.info/ropeway/).
- Source (2026-12-20): [https://www.princehotels.co.jp/nippon/article/103.html](https://www.princehotels.co.jp/nippon/article/103.html).
- Source (2026-12-20): [https://oura-church.jp/guide/](https://oura-church.jp/guide/).
- Source (2026-12-20): [https://www.my-kagawa.jp/ritsuringarden/feature/ritsuringarden/guide/](https://www.my-kagawa.jp/ritsuringarden/feature/ritsuringarden/guide/).
- Source (2026-12-20): [https://www.takeo-kk.net/spa/001331.php](https://www.takeo-kk.net/spa/001331.php).
- Source (2026-12-20): [https://spa-u.net/facility/2017/05/kisenkan.php](https://spa-u.net/facility/2017/05/kisenkan.php).

### akasaka-minato

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### akihabara-chiyoda

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### akiu-onsen-miyagi

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### akiyoshido-cave-yamaguchi

- Changed paths: `officialWebsite`.

### asakusa-taito

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### ashigara

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### aso-volcanic-museum

- Changed paths: `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.openingHours`, `openingHoursMetadata.verifiedAt`, `openingHoursMetadata.sourceUrl`.

### atsuta-shrine-nagoya

- Changed paths: `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `localTransport.sourceUrls`, `localTransport.basis`, `editorial`.

### beppu-hells-oita

- Changed paths: `officialWebsite`, `editorial.checkedAt`.

### beppu-tower

- Changed paths: `editorial.sources`, `editorial.checkedAt`, `officialWebsite`.

### chokai-san

- Changed paths: `officialWebsite`.

### dakigaeri-valley-akita

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### edo-castle-tokyo

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### fuefukigawa-fruit-park

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### fukui

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial`.

### hida-cave

- Changed paths: `notes`, `officialWebsite`, `content.en.notes`, `content.ja.notes`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### himi

- Changed paths: `officialWebsite`.

### hirosaki-castle

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.transportOptions`.

### hiroshima-peace-memorial

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### ichijodani-castle

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### ikaho-stone-steps

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.sources`, `editorial.fieldSources.name`, `editorial.fieldSources.description`, `editorial.fieldSources.highlights`, `editorial.fieldSources.relationships`, `editorial.fieldSources.admission`, `editorial.checkedAt`.

### ikebukuro-toshima

- Changed paths: `reservation`, `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`, `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `admission.reviewIntervalMonths`.

### imperial-palace-chiyoda

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### izushi-castle-town

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### kakunodate-samurai-district-akita

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### kaminoyama-castle-town

- Changed paths: `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### kanayama-shrine

- Changed paths: `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.officialWebsite`, `editorial.fieldSources.admission`, `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`.

### kouri-island-okinawa

- Changed paths: `officialWebsite`, `editorial.checkedAt`, `editorial.sources`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### kumamoto-prefectural-art-museum

- Changed paths: `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.openingHours`, `openingHoursMetadata.verifiedAt`, `openingHoursMetadata.sourceUrl`.

### kyusendo-cave

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### lake-hamanako

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial`.

### lake-towada-aomori

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### matsumae-castle

- Changed paths: `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### miho-museum-koka

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`.

### misasa-onsen

- Changed paths: `officialWebsite`, `businessHours`, `openingHoursMetadata.sourceUrl`, `openingHoursMetadata.verifiedAt`, `editorial`, `openingHoursJa`.

### mojiko-retro-district

- Changed paths: `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `editorial.fieldSources.openingHours`, `officialWebsite`, `openingHoursMetadata.verifiedAt`, `openingHoursMetadata.sourceUrl`, `admission.sourceUrls`, `admission.checkedAt`.

### mount-aso-kumamoto

- Changed paths: `officialWebsite`, `editorial.checkedAt`, `editorial.sources`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### mount-inasa-nagasaki

- Changed paths: `officialWebsite`, `editorial.checkedAt`, `editorial.sources`, `editorial.fieldSources.admission`, `editorial.fieldSources.openingHours`, `openingHoursMetadata.verifiedAt`, `openingHoursMetadata.sourceUrl`, `admission.sourceUrls`, `admission.checkedAt`.

### mozufuruichi-kofun-osaka

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### mt-myogi

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.sources`, `editorial.fieldSources.name`, `editorial.fieldSources.description`, `editorial.fieldSources.highlights`, `editorial.fieldSources.relationships`, `editorial.fieldSources.admission`, `editorial.checkedAt`.

### myogi-shrine

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.sources`, `editorial.fieldSources.name`, `editorial.fieldSources.description`, `editorial.fieldSources.highlights`, `editorial.fieldSources.relationships`, `editorial.fieldSources.admission`, `editorial.checkedAt`.

### nagano-narai-juku

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial`.

### nagoya-castle-aichi

- Changed paths: `officialWebsite`.

### nagoya-port-tower

- Changed paths: `officialWebsite`.

### naramachi-historic-district

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`.

### nasu

- Changed paths: `officialWebsite`.

### ninna-ji

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.description`, `editorial.fieldSources.content.en.description`, `editorial.fieldSources.content.ja.description`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### noto

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`.

### nunobiki-falls

- Changed paths: `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.description`, `editorial.fieldSources.content.en.description`, `editorial.fieldSources.content.ja.description`, `editorial.fieldSources.admission`, `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`.

### nyuto-onsen-akita

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### ogasawara-islands-tokyo

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### oirase-gorge-aomori

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### okage-yokocho-oharai-machi

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### okama-crater-yamagata

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### oki-islands

- Changed paths: `officialWebsite`.

### onioshidashi-park

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial.sources`, `editorial.fieldSources.officialWebsite`, `editorial.fieldSources.description`, `editorial.fieldSources.highlights`, `editorial.fieldSources.content`, `editorial.fieldSources.admission`, `editorial.fieldSources.localTransport`, `editorial.fieldSources.relationships`, `editorial.checkedAt`.

### oura-church-nagasaki

- Changed paths: `officialWebsite`, `editorial.checkedAt`, `editorial.sources`, `editorial.fieldSources.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`, `openingHoursMetadata.sourceUrl`.

### ritsurin-garden

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### saigoku-33

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### sapporo-beer-museum

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`.

### sasebo-naval-port-cruise

- Changed paths: `content.en.description`, `content.en.highlights`, `content.en.openingHours`, `content.ja.description`, `content.ja.highlights`, `content.ja.openingHours`, `description`, `highlights`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`, `openingHoursMetadata.sourceUrl`, `reservation`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.openingHours`, `officialWebsite`, `admission.checkedAt`, `reservationJa`.

### shinsekai

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### shirakami-sanchi

- Changed paths: `officialWebsite`.

### shodoshima

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### sunpu-castle

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### susukino

- Changed paths: `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.officialWebsite`, `editorial.fieldSources.admission`, `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`.

### takato-castle-nagano

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial`.

### takeda-castle-yamanashi

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial`.

### takeo-onsen

- Changed paths: `officialWebsite`, `businessHours`, `openingHoursMetadata.sourceUrl`, `openingHoursMetadata.verifiedAt`, `editorial`, `openingHoursJa`.

### taketomi-island

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### ueda-castle-nagano

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial`.

### ueno-park

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`.

### uji-tea-culture-center

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### ureshino-onsen

- Changed paths: `officialWebsite`, `businessHours`, `openingHoursMetadata.sourceUrl`, `openingHoursMetadata.verifiedAt`, `editorial`, `openingHoursJa`.

### utsunomiya-oya

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### yamanashi-shosenkyo-gorge

- Changed paths: `officialWebsite`, `admission.sourceUrls`, `admission.checkedAt`, `editorial`.

### yashima-takamatsu

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### zushi

- Changed paths: `officialWebsite`, `editorial.sources`, `editorial.checkedAt`, `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

## 61. KAI-572 (2/2) — Replace 85 HTTP 404/410 and TLS-broken official/source URLs

- Date: 2026-12-20.
- Reason: Replace all 70 HTTP 404/410 dead URLs (including 15 dead japan.travel Kyushu pages, ibusuki.or.jp, oidehita.com, kankou-nichinan.jp, hkc.or.jp/eng/, gotokyo.org/.../ikebukuro/) and 15 expired/altname/self-signed/alert TLS URLs. Each dead URL is replaced as officialWebsite and as a general source. A fact (admission, hours, transport, field source) moves to the replacement page only where the page content shows the recorded price, free statement or opening times; otherwise the fact keeps its previous source and date.
- Related PR: KAI-572 (2/2) (Local work).
- Canonical SHA-256: `9746238cdfb7` → `36e2853e7156`.
- Revert: no.

- Source (2026-12-20): [https://beppu-tourism.com/en/](https://beppu-tourism.com/en/).
- Source (2026-12-20): [https://castle.kumamoto-guide.jp/en/info/](https://castle.kumamoto-guide.jp/en/info/).
- Source (2026-12-20): [https://dazaifu.org/english/](https://dazaifu.org/english/).
- Source (2026-12-20): [https://e-zofukuoka.com/](https://e-zofukuoka.com/).
- Source (2026-12-20): [https://futamiokitamajinja.or.jp/](https://futamiokitamajinja.or.jp/).
- Source (2026-12-20): [https://gofukuoka.jp/](https://gofukuoka.jp/).
- Source (2026-12-20): [https://gokayama-info.jp/en/archives/1270](https://gokayama-info.jp/en/archives/1270).
- Source (2026-12-20): [https://hakatamachiya.com/en/](https://hakatamachiya.com/en/).
- Source (2026-12-20): [https://harborland.co.jp/](https://harborland.co.jp/).
- Source (2026-12-20): [https://hieizan-way.com/](https://hieizan-way.com/).
- Source (2026-12-20): [https://kannawaonsen.com/](https://kannawaonsen.com/).
- Source (2026-12-20): [https://kawasaki-todoroki-park.co.jp/](https://kawasaki-todoroki-park.co.jp/).
- Source (2026-12-20): [https://kitakyushucity.guide/](https://kitakyushucity.guide/).
- Source (2026-12-20): [https://kumamoto-guide.jp/en/](https://kumamoto-guide.jp/en/).
- Source (2026-12-20): [https://kumanohayatama.jp/](https://kumanohayatama.jp/).
- Source (2026-12-20): [https://kyoto-gosho.kunaicho.go.jp/en/visit](https://kyoto-gosho.kunaicho.go.jp/en/visit).
- Source (2026-12-20): [https://nanavi.jp/sightseeing/motonosumiinarijinja/](https://nanavi.jp/sightseeing/motonosumiinarijinja/).
- Source (2026-12-20): [https://oidehita.com/](https://oidehita.com/).
- Source (2026-12-20): [https://oidehita.com/archives/29493](https://oidehita.com/archives/29493).
- Source (2026-12-20): [https://oidehita.com/archives/304](https://oidehita.com/archives/304).
- Source (2026-12-20): [https://oidehita.com/archives/365](https://oidehita.com/archives/365).
- Source (2026-12-20): [https://okazaki-kanko.jp/okazaki-park/feature/okazakijo/top](https://okazaki-kanko.jp/okazaki-park/feature/okazakijo/top).
- Source (2026-12-20): [https://osaka-chuokokaido.com/en](https://osaka-chuokokaido.com/en).
- Source (2026-12-20): [https://osaka-info.jp/en/spot/tempozan-ferris-wheel/](https://osaka-info.jp/en/spot/tempozan-ferris-wheel/).
- Source (2026-12-20): [https://shiro-niwa.pref.ishikawa.lg.jp/kanazawa-castle/](https://shiro-niwa.pref.ishikawa.lg.jp/kanazawa-castle/).
- Source (2026-12-20): [https://shukkeien.jp/](https://shukkeien.jp/).
- Source (2026-12-20): [https://sightseeing2.takatori.info/takatorijyou-d/](https://sightseeing2.takatori.info/takatorijyou-d/).
- Source (2026-12-20): [https://sugamo.or.jp/](https://sugamo.or.jp/).
- Source (2026-12-20): [https://takachiho-kanko.info/?stt_lang=en](https://takachiho-kanko.info/?stt_lang=en).
- Source (2026-12-20): [https://tazawako-kakunodate.com/spots/6000/](https://tazawako-kakunodate.com/spots/6000/).
- Source (2026-12-20): [https://travel.sasebo99.com/en/](https://travel.sasebo99.com/en/).
- Source (2026-12-20): [https://visitmatsumoto.com/spot/detail_1034.html](https://visitmatsumoto.com/spot/detail_1034.html).
- Source (2026-12-20): [https://visitwakayama.jp/en/attractions/detail_577.html](https://visitwakayama.jp/en/attractions/detail_577.html).
- Source (2026-12-20): [https://www.ashikaga-kankou.jp/spot/bannaji](https://www.ashikaga-kankou.jp/spot/bannaji).
- Source (2026-12-20): [https://www.asocity-kanko.jp/en/](https://www.asocity-kanko.jp/en/).
- Source (2026-12-20): [https://www.at-nagasaki.jp/](https://www.at-nagasaki.jp/).
- Source (2026-12-20): [https://www.biwako-visitors.jp/spot/detail/91/](https://www.biwako-visitors.jp/spot/detail/91/).
- Source (2026-12-20): [https://www.city.asago.hyogo.jp/site/takeda/](https://www.city.asago.hyogo.jp/site/takeda/).
- Source (2026-12-20): [https://www.city.fujinomiya.lg.jp/1025200000/p001794.html](https://www.city.fujinomiya.lg.jp/1025200000/p001794.html).
- Source (2026-12-20): [https://www.city.hachioji.tokyo.jp/kurashi/kyoiku/005/bunkazaikanrenshisetsu/p005201.html](https://www.city.hachioji.tokyo.jp/kurashi/kyoiku/005/bunkazaikanrenshisetsu/p005201.html).
- Source (2026-12-20): [https://www.city.hita.oita.jp/site/kangien/](https://www.city.hita.oita.jp/site/kangien/).
- Source (2026-12-20): [https://www.city.imabari.ehime.jp/museum/imabarijo/](https://www.city.imabari.ehime.jp/museum/imabarijo/).
- Source (2026-12-20): [https://www.city.itabashi.tokyo.jp/bunka/kanko/jyukei/1006827.html](https://www.city.itabashi.tokyo.jp/bunka/kanko/jyukei/1006827.html).
- Source (2026-12-20): [https://www.city.kita.lg.jp/parks/asukayamapark/index.html](https://www.city.kita.lg.jp/parks/asukayamapark/index.html).
- Source (2026-12-20): [https://www.city.motosu.lg.jp/0000000256.html](https://www.city.motosu.lg.jp/0000000256.html).
- Source (2026-12-20): [https://www.city.sakura.lg.jp/soshiki/koenryokuchika/3/13/4609.html](https://www.city.sakura.lg.jp/soshiki/koenryokuchika/3/13/4609.html).
- Source (2026-12-20): [https://www.env.go.jp/nature/isan/worldheritage/english/shirakami.html](https://www.env.go.jp/nature/isan/worldheritage/english/shirakami.html).
- Source (2026-12-20): [https://www.env.go.jp/park/nikko/](https://www.env.go.jp/park/nikko/).
- Source (2026-12-20): [https://www.env.go.jp/park/saikai/](https://www.env.go.jp/park/saikai/).
- Source (2026-12-20): [https://www.env.go.jp/park/sanin/](https://www.env.go.jp/park/sanin/).
- Source (2026-12-20): [https://www.env.go.jp/park/shikotsu/](https://www.env.go.jp/park/shikotsu/).
- Source (2026-12-20): [https://www.ffpri.go.jp/tmk/en/](https://www.ffpri.go.jp/tmk/en/).
- Source (2026-12-20): [https://www.gifucvb.or.jp/sightseeing/gifu-castle.php](https://www.gifucvb.or.jp/sightseeing/gifu-castle.php).
- Source (2026-12-20): [https://www.hieizan.or.jp/](https://www.hieizan.or.jp/).
- Source (2026-12-20): [https://www.himeji-machishin.jp/ryokka/kokoen/en/](https://www.himeji-machishin.jp/ryokka/kokoen/en/).
- Source (2026-12-20): [https://www.hkc.or.jp/en/](https://www.hkc.or.jp/en/).
- Source (2026-12-20): [https://www.hokkaido-redbrick.jp/en/](https://www.hokkaido-redbrick.jp/en/).
- Source (2026-12-20): [https://www.homyoji.or.jp/kishimojin/](https://www.homyoji.or.jp/kishimojin/).
- Source (2026-12-20): [https://www.ibusuki-saraku.jp/ja](https://www.ibusuki-saraku.jp/ja).
- Source (2026-12-20): [https://www.ibusuki.or.jp/](https://www.ibusuki.or.jp/).
- Source (2026-12-20): [https://www.ibusuki.or.jp/tourism/view/chiringashima/](https://www.ibusuki.or.jp/tourism/view/chiringashima/).
- Source (2026-12-20): [https://www.ibusuki.or.jp/tourism/view/ikedalake/](https://www.ibusuki.or.jp/tourism/view/ikedalake/).
- Source (2026-12-20): [https://www.ibusuki.or.jp/tourism/view/kaimondake/](https://www.ibusuki.or.jp/tourism/view/kaimondake/).
- Source (2026-12-20): [https://www.ibusuki.or.jp/tourism/view/nagasakibana/](https://www.ibusuki.or.jp/tourism/view/nagasakibana/).
- Source (2026-12-20): [https://www.jrhakatacity.com/](https://www.jrhakatacity.com/).
- Source (2026-12-20): [https://www.kagoshima-yokanavi.jp/en](https://www.kagoshima-yokanavi.jp/en).
- Source (2026-12-20): [https://www.kankomie.or.jp/special/nationalpark/murou/](https://www.kankomie.or.jp/special/nationalpark/murou/).
- Source (2026-12-20): [https://www.kankomie.or.jp/special/nationalpark/suzuka/](https://www.kankomie.or.jp/special/nationalpark/suzuka/).
- Source (2026-12-20): [https://www.kankomie.or.jp/spot/3156](https://www.kankomie.or.jp/spot/3156).
- Source (2026-12-20): [https://www.kankou-nichinan.jp/](https://www.kankou-nichinan.jp/).
- Source (2026-12-20): [https://www.kankou-nichinan.jp/tourisms/209/](https://www.kankou-nichinan.jp/tourisms/209/).
- Source (2026-12-20): [https://www.kankou-nichinan.jp/tourisms/375/](https://www.kankou-nichinan.jp/tourisms/375/).
- Source (2026-12-20): [https://www.kankyo1.metro.tokyo.lg.jp/naturepark/know/park/introduction/toritu/meiji/index.html](https://www.kankyo1.metro.tokyo.lg.jp/naturepark/know/park/introduction/toritu/meiji/index.html).
- Source (2026-12-20): [https://www.kyushuandtokyo.org/spot_95/](https://www.kyushuandtokyo.org/spot_95/).
- Source (2026-12-20): [https://www.maebashi-cvb.com/spot/1053](https://www.maebashi-cvb.com/spot/1053).
- Source (2026-12-20): [https://www.miyazaki-city.tourism.or.jp/en](https://www.miyazaki-city.tourism.or.jp/en).
- Source (2026-12-20): [https://www.nasuonsen.com/](https://www.nasuonsen.com/).
- Source (2026-12-20): [https://www.oarai-info.jp/spot/postid_3127/](https://www.oarai-info.jp/spot/postid_3127/).
- Source (2026-12-20): [https://www.pref.miyagi.jp/soshiki/sizenhogo/kouen-top.html](https://www.pref.miyagi.jp/soshiki/sizenhogo/kouen-top.html).
- Source (2026-12-20): [https://www.pref.wakayama.lg.jp/prefg/032600/nature/park/koyaryujin.html](https://www.pref.wakayama.lg.jp/prefg/032600/nature/park/koyaryujin.html).
- Source (2026-12-20): [https://www.sasebo99.com/spot/273](https://www.sasebo99.com/spot/273).
- Source (2026-12-20): [https://www.senganen.jp/](https://www.senganen.jp/).
- Source (2026-12-20): [https://www.takao599museum.jp/](https://www.takao599museum.jp/).
- Source (2026-12-20): [https://www.takaosan.or.jp/](https://www.takaosan.or.jp/).
- Source (2026-12-20): [https://www.tennoji-park.jp/](https://www.tennoji-park.jp/).
- Source (2026-12-20): [https://www.toyosu-market.or.jp/en/](https://www.toyosu-market.or.jp/en/).
- Source (2026-12-20): [https://www.umikirara.jp/en/](https://www.umikirara.jp/en/).
- Source (2026-12-20): [https://www.wakayama-kanko.or.jp/spots/detail_53.html](https://www.wakayama-kanko.or.jp/spots/detail_53.html).
- Source (2026-12-20): [https://yakukan.jp/](https://yakukan.jp/).
- Source (2026-12-20): [https://yokohama-landmark.jp/skygarden/](https://yokohama-landmark.jp/skygarden/).
- Source (2026-12-20): [https://yufuin.gr.jp/](https://yufuin.gr.jp/).

### akagi-shrine

- Changed paths: `officialWebsite`, `editorial.sources`.

### ashikaga-shi-yakata

- Changed paths: `officialWebsite`, `editorial.sources`.

### asukayama-park

- Changed paths: `officialWebsite`, `editorial.sources`.

### cape-nagasakibana

- Changed paths: `editorial.sources`, `officialWebsite`.

### chiringashima-island

- Changed paths: `editorial.sources`, `officialWebsite`.

### enryaku-ji-mount-hiei

- Changed paths: `officialWebsite`, `editorial.sources`.

### former-hokkaido-government-office

- Changed paths: `officialWebsite`, `editorial.sources`.

### fukuoka-paypay-dome

- Changed paths: `editorial.sources`, `officialWebsite`.

### gifu-castle-gifu

- Changed paths: `officialWebsite`.

### hachioji-castle-tokyo

- Changed paths: `editorial.sources`.

### hiei-zan-driveway-observatory

- Changed paths: `officialWebsite`, `editorial.sources`.

### hita-city

- Changed paths: `editorial.sources`.

### hita-gion-yamahoko-museum

- Changed paths: `editorial.sources`, `officialWebsite`.

### ibusuki-city

- Changed paths: `editorial.sources`.

### iga-ueno-castle

- Changed paths: `officialWebsite`, `editorial.sources`.

### imabari-castle

- Changed paths: `officialWebsite`, `editorial.sources`.

### kanazawa-castle-ishikawa

- Changed paths: `officialWebsite`.

### kangien-academy

- Changed paths: `editorial.sources`, `officialWebsite`.

### kataonami-beach-wakanoura

- Changed paths: `officialWebsite`, `editorial.sources`.

### kobe-harborland

- Changed paths: `officialWebsite`.

### koko-en-garden

- Changed paths: `officialWebsite`, `editorial.sources`.

### koya-ryujin

- Changed paths: `officialWebsite`, `editorial.sources`.

### kumamoto-castle

- Changed paths: `editorial.fieldSources.admission`, `admission.sourceUrls`, `admission.checkedAt`.

### kumano-hayatama-taisha-shingu

- Changed paths: `officialWebsite`, `editorial.sources`.

### kyoto-imperial-palace

- Changed paths: `officialWebsite`, `editorial.sources`.

### lake-ikeda

- Changed paths: `editorial.sources`, `officialWebsite`.

### lake-tazawa-akita

- Changed paths: `officialWebsite`.

### mameda-historic-district

- Changed paths: `editorial.sources`, `officialWebsite`.

### meiji-no-mori-takao

- Changed paths: `officialWebsite`, `editorial.sources`.

### meoto-iwa-wedded-rocks

- Changed paths: `officialWebsite`, `editorial.sources`.

### motonosumi-shrine-yamaguchi

- Changed paths: `officialWebsite`.

### mount-kaimon

- Changed paths: `editorial.sources`, `officialWebsite`.

### mount-takao

- Changed paths: `editorial.sources`, `officialWebsite`.

### muro-akame-aoyama

- Changed paths: `officialWebsite`, `editorial.sources`.

### nichinan-city

- Changed paths: `editorial.sources`.

### oarai-marine-tower

- Changed paths: `officialWebsite`, `editorial.sources`.

### obi-castle

- Changed paths: `editorial.sources`, `officialWebsite`.

### okazaki-castle

- Changed paths: `officialWebsite`, `editorial.sources`.

### onta-pottery-village

- Changed paths: `editorial.sources`, `officialWebsite`.

### osaka-central-public-hall

- Changed paths: `officialWebsite`.

### sakura-castle-chiba

- Changed paths: `officialWebsite`, `editorial.sources`.

### sasebo-city

- Changed paths: `editorial.sources`.

### sengan-en-garden-kagoshima

- Changed paths: `editorial.fieldSources.openingHours`, `openingHoursMetadata.verifiedAt`, `openingHoursMetadata.sourceUrl`.

### shiraito-falls

- Changed paths: `officialWebsite`, `editorial.sources`.

### shirakami-sanchi-aomori

- Changed paths: `officialWebsite`.

### shukkeien

- Changed paths: `officialWebsite`.

### sugamo-jizo-dori

- Changed paths: `editorial.sources`, `officialWebsite`.

### suganuma-gassho-village

- Changed paths: `admission.sourceUrls`.

### sunamushi-onsen-saraku

- Changed paths: `editorial.sources`, `officialWebsite`.

### suzuka

- Changed paths: `officialWebsite`, `editorial.sources`.

### takao-599-museum

- Changed paths: `editorial.sources`, `officialWebsite`.

### takaosan-yakuoin

- Changed paths: `editorial.sources`, `officialWebsite`.

### takatori-castle

- Changed paths: `officialWebsite`, `editorial.sources`.

### takeda-castle-ruins-hyogo

- Changed paths: `officialWebsite`, `editorial.sources`.

### tama-forest-science-garden

- Changed paths: `editorial.sources`, `officialWebsite`.

### tempozan-ferris-wheel

- Changed paths: `officialWebsite`, `editorial.sources`.

### tennoji-park

- Changed paths: `officialWebsite`, `editorial.sources`.

### todoroki-ryokuchi

- Changed paths: `officialWebsite`, `editorial.sources`.

### tokyo-daibutsu-jorenji

- Changed paths: `officialWebsite`, `editorial.sources`.

### tomogashima-islands

- Changed paths: `officialWebsite`, `editorial.sources`.

### toyosu-market

- Changed paths: `officialWebsite`, `editorial.sources`.

### udo-jingu

- Changed paths: `editorial.sources`, `officialWebsite`.

### ukimido-mangetsu-ji

- Changed paths: `officialWebsite`, `editorial.sources`.

### umi-kirara-aquarium

- Changed paths: `editorial.sources`, `officialWebsite`.

### usuzumi-zakura

- Changed paths: `officialWebsite`, `editorial.sources`.

### utsukushigahara-highlands

- Changed paths: `officialWebsite`, `editorial.sources`.

### yokohama-landmark-tower-sky-garden

- Changed paths: `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### zao

- Changed paths: `officialWebsite`, `editorial.sources`.

### zoshigaya-kishimojindo

- Changed paths: `editorial.sources`, `officialWebsite`.

## 62. KAI-573 — Resolve EN/JA opening-hours and reservation contradictions

- Date: 2026-12-20.
- Reason: Reconcile all 92 EN/JA and cross-field opening-hours contradictions against live official sources (preserving frozen KAI-306 reviewed wording/metadata for sample records) and resolve all 56 EN/JA reservation contradictions (LOCALE_HOURS_CONFLICT 28->0, HOURS_CROSS_FIELD_CONFLICT 15->0, LOCALE_RESERVATION_CONFLICT 56->0, AREA_VENUE_CLAIM 138->103).
- Related PR: KAI-573 (Local work).
- Canonical SHA-256: `36e2853e7156` → `887f5527050a`.
- Revert: no.

- Source (2026-12-20): [https://88shikokuhenro.jp/](https://88shikokuhenro.jp/).
- Source (2026-12-20): [https://artpark.or.jp/](https://artpark.or.jp/).
- Source (2026-12-20): [https://benesse-artsite.jp/](https://benesse-artsite.jp/).
- Source (2026-12-20): [https://chiba-porttower.com/](https://chiba-porttower.com/).
- Source (2026-12-20): [https://churaumi.okinawa/guide/hour/](https://churaumi.okinawa/guide/hour/).
- Source (2026-12-20): [https://enoshima-seacandle.com/](https://enoshima-seacandle.com/).
- Source (2026-12-20): [https://enoshima-seacandle.com/opening-hours/](https://enoshima-seacandle.com/opening-hours/).
- Source (2026-12-20): [https://fuefukigawafp.co.jp/](https://fuefukigawafp.co.jp/).
- Source (2026-12-20): [https://hitachikaihin.jp/](https://hitachikaihin.jp/).
- Source (2026-12-20): [https://hyogo-maikopark.jp/](https://hyogo-maikopark.jp/).
- Source (2026-12-20): [https://kashimajingu.jp/](https://kashimajingu.jp/).
- Source (2026-12-20): [https://katori-jingu.or.jp/](https://katori-jingu.or.jp/).
- Source (2026-12-20): [https://keio-mogusaen.jp/](https://keio-mogusaen.jp/).
- Source (2026-12-20): [https://kyotomm.jp/](https://kyotomm.jp/).
- Source (2026-12-20): [https://kyusendo.jp/](https://kyusendo.jp/).
- Source (2026-12-20): [https://marinetower.yokohama/](https://marinetower.yokohama/).
- Source (2026-12-20): [https://minatomirai21.com/](https://minatomirai21.com/).
- Source (2026-12-20): [https://musashiichinomiya-hikawa.or.jp/](https://musashiichinomiya-hikawa.or.jp/).
- Source (2026-12-20): [https://ohtamakanko.jp/](https://ohtamakanko.jp/).
- Source (2026-12-20): [https://policies.env.go.jp/national-garden/shinjukugyoen/index.html](https://policies.env.go.jp/national-garden/shinjukugyoen/index.html).
- Source (2026-12-20): [https://saikoku33.gr.jp/](https://saikoku33.gr.jp/).
- Source (2026-12-20): [https://sasukeinari.jp/](https://sasukeinari.jp/).
- Source (2026-12-20): [https://setouchi-artfest.jp/](https://setouchi-artfest.jp/).
- Source (2026-12-20): [https://shodoshima.or.jp/](https://shodoshima.or.jp/).
- Source (2026-12-20): [https://sunshinecity.jp/aquarium/](https://sunshinecity.jp/aquarium/).
- Source (2026-12-20): [https://sunshinecity.jp/observatory/](https://sunshinecity.jp/observatory/).
- Source (2026-12-20): [https://taketomijima.jp/](https://taketomijima.jp/).
- Source (2026-12-20): [https://toshogu.jp/](https://toshogu.jp/).
- Source (2026-12-20): [https://www.ameyoko.net/](https://www.ameyoko.net/).
- Source (2026-12-20): [https://www.busena-marinepark.com/](https://www.busena-marinepark.com/).
- Source (2026-12-20): [https://www.chibajinja.com/](https://www.chibajinja.com/).
- Source (2026-12-20): [https://www.city.chiba.jp/zoo/](https://www.city.chiba.jp/zoo/).
- Source (2026-12-20): [https://www.city.fujinomiya.lg.jp/1025200000/p001794.html](https://www.city.fujinomiya.lg.jp/1025200000/p001794.html).
- Source (2026-12-20): [https://www.city.kyoto.lg.jp/](https://www.city.kyoto.lg.jp/).
- Source (2026-12-20): [https://www.city.motosu.lg.jp/0000000256.html](https://www.city.motosu.lg.jp/0000000256.html).
- Source (2026-12-20): [https://www.city.nara.lg.jp/](https://www.city.nara.lg.jp/).
- Source (2026-12-20): [https://www.city.otsuki.yamanashi.jp/](https://www.city.otsuki.yamanashi.jp/).
- Source (2026-12-20): [https://www.city.saikai.nagasaki.jp/](https://www.city.saikai.nagasaki.jp/).
- Source (2026-12-20): [https://www.city.sakura.lg.jp/soshiki/koenryokuchika/3/13/4609.html](https://www.city.sakura.lg.jp/soshiki/koenryokuchika/3/13/4609.html).
- Source (2026-12-20): [https://www.farm-tomita.co.jp/](https://www.farm-tomita.co.jp/).
- Source (2026-12-20): [https://www.ffpri.go.jp/tmk/visit/index.html](https://www.ffpri.go.jp/tmk/visit/index.html).
- Source (2026-12-20): [https://www.fksn-okinawa.jp/](https://www.fksn-okinawa.jp/).
- Source (2026-12-20): [https://www.fujisawa-kanko.jp/spot/enoshima/05.html](https://www.fujisawa-kanko.jp/spot/enoshima/05.html).
- Source (2026-12-20): [https://www.fujisawa-kanko.jp/spot/enoshima/17.html](https://www.fujisawa-kanko.jp/spot/enoshima/17.html).
- Source (2026-12-20): [https://www.ghibli-museum.jp/](https://www.ghibli-museum.jp/).
- Source (2026-12-20): [https://www.hachimangu.or.jp/sightseeing/](https://www.hachimangu.or.jp/sightseeing/).
- Source (2026-12-20): [https://www.hama-midorinokyokai.or.jp/zoo/zoorasia/fee.php](https://www.hama-midorinokyokai.or.jp/zoo/zoorasia/fee.php).
- Source (2026-12-20): [https://www.heianjingu.or.jp/](https://www.heianjingu.or.jp/).
- Source (2026-12-20): [https://www.info-toyama.com/](https://www.info-toyama.com/).
- Source (2026-12-20): [https://www.info-toyama.com/attractions/21108](https://www.info-toyama.com/attractions/21108).
- Source (2026-12-20): [https://www.jb-honshi.co.jp/customer_index/](https://www.jb-honshi.co.jp/customer_index/).
- Source (2026-12-20): [https://www.jindaizakura.com/](https://www.jindaizakura.com/).
- Source (2026-12-20): [https://www.k-kankou.jp/](https://www.k-kankou.jp/).
- Source (2026-12-20): [https://www.kanazawa21.jp/en/](https://www.kanazawa21.jp/en/).
- Source (2026-12-20): [https://www.kanko-toshima.jp/](https://www.kanko-toshima.jp/).
- Source (2026-12-20): [https://www.kawagoehikawa.jp/](https://www.kawagoehikawa.jp/).
- Source (2026-12-20): [https://www.kibitujinja.com/](https://www.kibitujinja.com/).
- Source (2026-12-20): [https://www.kouwan.metro.tokyo.lg.jp/](https://www.kouwan.metro.tokyo.lg.jp/).
- Source (2026-12-20): [https://www.kyotorailwaymuseum.jp/en/](https://www.kyotorailwaymuseum.jp/en/).
- Source (2026-12-20): [https://www.miraikan.jst.go.jp/](https://www.miraikan.jst.go.jp/).
- Source (2026-12-20): [https://www.mlit.go.jp/road/sisaku/fukeikaidou/contents/route.html?route=9_1](https://www.mlit.go.jp/road/sisaku/fukeikaidou/contents/route.html?route=9_1).
- Source (2026-12-20): [https://www.motherfarm.co.jp/](https://www.motherfarm.co.jp/).
- Source (2026-12-20): [https://www.nagashima-onsen.co.jp/nabana/](https://www.nagashima-onsen.co.jp/nabana/).
- Source (2026-12-20): [https://www.nagopine.com/](https://www.nagopine.com/).
- Source (2026-12-20): [https://www.nakijinjoseki-osi.jp/](https://www.nakijinjoseki-osi.jp/).
- Source (2026-12-20): [https://www.oarai-info.jp/spot/postid_3127/](https://www.oarai-info.jp/spot/postid_3127/).
- Source (2026-12-20): [https://www.omekanko.gr.jp/](https://www.omekanko.gr.jp/).
- Source (2026-12-20): [https://www.osaka-angenet.jp/konjyakukan/](https://www.osaka-angenet.jp/konjyakukan/).
- Source (2026-12-20): [https://www.pref.ishikawa.jp/siro-niwa/kenrokuen/info.html](https://www.pref.ishikawa.jp/siro-niwa/kenrokuen/info.html).
- Source (2026-12-20): [https://www.raumen.co.jp/](https://www.raumen.co.jp/).
- Source (2026-12-20): [https://www.sarakurayama-cablecar.co.jp/](https://www.sarakurayama-cablecar.co.jp/).
- Source (2026-12-20): [https://www.shikisainooka.jp/](https://www.shikisainooka.jp/).
- Source (2026-12-20): [https://www.showakinen-koen.jp/](https://www.showakinen-koen.jp/).
- Source (2026-12-20): [https://www.syonyudo.com/](https://www.syonyudo.com/).
- Source (2026-12-20): [https://www.takao599museum.jp/](https://www.takao599museum.jp/).
- Source (2026-12-20): [https://www.tankai.jp/trip/cable/](https://www.tankai.jp/trip/cable/).
- Source (2026-12-20): [https://www.tokyo-park.or.jp/park/hama-rikyu/](https://www.tokyo-park.or.jp/park/hama-rikyu/).
- Source (2026-12-20): [https://www.tokyo-park.or.jp/park/jindai/](https://www.tokyo-park.or.jp/park/jindai/).
- Source (2026-12-20): [https://www.tokyo-park.or.jp/park/kiyosumi/](https://www.tokyo-park.or.jp/park/kiyosumi/).
- Source (2026-12-20): [https://www.tokyo-park.or.jp/park/mukojima-hyakkaen/](https://www.tokyo-park.or.jp/park/mukojima-hyakkaen/).
- Source (2026-12-20): [https://www.tokyo-zoo.net/tama/index.html](https://www.tokyo-zoo.net/tama/index.html).
- Source (2026-12-20): [https://www.tokyo-zoo.net/ueno/visitor-info/tickets/index.html](https://www.tokyo-zoo.net/ueno/visitor-info/tickets/index.html).
- Source (2026-12-20): [https://www.town.china.lg.jp/](https://www.town.china.lg.jp/).
- Source (2026-12-20): [https://www.town.miharu.fukushima.jp/soshiki/7/02-0101setumei1.html](https://www.town.miharu.fukushima.jp/soshiki/7/02-0101setumei1.html).
- Source (2026-12-20): [https://www.tsutenkaku.co.jp/](https://www.tsutenkaku.co.jp/).
- Source (2026-12-20): [https://www.yasaka-jinja.or.jp/](https://www.yasaka-jinja.or.jp/).
- Source (2026-12-20): [https://www.yokoso.metro.tokyo.lg.jp/](https://www.yokoso.metro.tokyo.lg.jp/).

### akashi-kaikyo-bridge

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### ameya-yokocho

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### ashigara

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### boso-peninsula

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### busena-marine-park-nago

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### chiba-nokogiriyama

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### chiba-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### chiba-port-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### chiba-port-tower

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### chiba-shrine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### chiba-yoro-valley

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### chiba-zoological-park

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`.

### chofu-tokyo

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### churaumi-aquarium-motobu

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`.

### enoshima-island

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### enoshima-iwaya-caves

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### enoshima-sea-candle

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`, `openingHours`.

### enoshima-shrine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### farm-tomita

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### fuefukigawa-fruit-park

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### fukushuen-garden-naha

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### ghibli-museum

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### gunma-kusatsu-onsen

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### gunma-shima-onsen

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### gyokudo-art-museum

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### hachioji-tokyo

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### hamarikyu-gardens

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`.

### heian-jingu

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHoursJa`, `openingHours`, `openingHoursMetadata`.

### hida-cave

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### ibaraki-fukuroda-falls

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### ibaraki-hitachi-seaside-park

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### ibaraki-mount-tsukuba

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### ikebukuro-toshima

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### imperial-palace-chiyoda

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### inage-seaside-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### inujima

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### jindai-botanical-gardens

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`.

### jindai-zakura

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### jogashima

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### kanayama-shrine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### kanazawa-21

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### kasamatsu-park-view

- Changed paths: `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHoursMetadata.sourceUrl`, `openingHoursMetadata.verifiedAt`, `openingHours`.

### kashima-jingu

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### katase-higashihama-beach

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### katori-jingu

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### kawagoe-hikawa-shrine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### keio-mogusaen

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`, `openingHours`.

### kenroku-en

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHoursMetadata.verifiedAt`, `openingHours`.

### kibitsu-shrine

- Changed paths: `openingHoursJa`, `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### kiyosumi-gardens

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`.

### kyoto-city

- Changed paths: `content.en.openingHours`.

### kyoto-international-manga-museum

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHoursJa`, `openingHours`, `openingHoursMetadata`.

### kyoto-railway-museum

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHoursJa`, `openingHours`, `openingHoursMetadata`.

### kyusendo-cave

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### lake-sagami

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### machida-tokyo

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`.

### makuhari-seaside-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### miharu-takizakura

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### minato-mirai-yokohama

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### miraikan

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### mother-farm-chiba

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### mount-takao

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### mukojima-hyakkaen

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`.

### musashi-ichinomiya-hikawa-shrine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### musashi-mitake-shrine

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### nabana-no-sato

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### nago-pineapple-park

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### nakijin-castle-ruins-motobu

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHoursJa`, `businessHours`, `openingHoursMetadata.sourceUrl`, `openingHoursMetadata.verifiedAt`, `openingHours`.

### nanatsugama-cave

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### naritasan-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### nichinan-kaigan-drive

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### nikko-toshogu-shrine-tochigi

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### nippara-cave

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### nozuta-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### oarai-marine-tower

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### ogijima

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### ome-tokyo

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### omishima-bridge

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### omiya-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### osaka-city

- Changed paths: `content.en.openingHours`.

### osaka-museum-of-housing-and-living

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHoursJa`, `openingHours`, `openingHoursMetadata`.

### oze-national-park

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### rainbow-bridge

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### ryoan-ji

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHoursJa`, `openingHours`, `openingHoursMetadata`.

### saigoku-33

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### saitama-nagatoro

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### sakura-castle-chiba

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### samuel-cocking-garden

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### sapporo-art-park

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### sarakurayama

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### saru-hashi

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### sasuke-inari-shrine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### serigaya-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### seto-ohashi-bridge

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### shikisai-no-oka

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### shikoku-henro

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### shin-yokohama-ramen-museum

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### shinjuku-city

- Changed paths: `content.en.openingHours`.

### shinjuku-gyo-en

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.sourceUrl`, `openingHoursMetadata.verifiedAt`.

### shiraito-falls

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### shodoshima

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### shomyo-falls

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### shonan-kaigan-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### shoryu-cave

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### showa-kinen-park

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`.

### sunshine-60-observatory-ikebukuro

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### sunshine-aquarium

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`.

### tachikawa-tokyo

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### takao-599-museum

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### takaoka-daibutsu

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### takaosan-yakuoin

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### taketomi-island

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### tama-forest-science-garden

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `businessHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`.

### tama-zoological-park

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.sourceUrl`, `openingHoursMetadata.verifiedAt`.

### tokyo-hinohara

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### tokyo-metropolitan-government-building-shinjuku

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### tokyo-mt-mitake

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### tokyo-okutama

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`.

### tsujido-seaside-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### tsurugaoka-hachimangu

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`, `openingHours`.

### tsutenkaku

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`, `openingHours`.

### ueno-park

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `reservation`, `reservationJa`.

### ueno-zoo

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.ja.reservation`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.sourceUrl`, `openingHoursMetadata.verifiedAt`.

### usuzumi-zakura

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### wakakusayama

- Changed paths: `businessHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursMetadata`.

### yakushi-ike-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### yasaka-shrine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `businessHours`, `openingHoursJa`, `openingHours`, `openingHoursMetadata`.

### yokohama-marine-tower

- Changed paths: `businessHours`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### yokohama-zoorasia

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`, `openingHoursMetadata.verifiedAt`.

### yoyogi-park

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

### yuigahama-beach

- Changed paths: `content.en.reservation`, `content.ja.reservation`, `reservation`, `reservationJa`.

## 63. KAI-574 — Fill missing admissions, opening hours, websites, and municipal roots on legacy & 2026-08-31 non-hubs

- Date: 2026-12-20.
- Reason: Resolve 14 2026-08-31 source_missing admissions against official fee/access sources (preserving frozen KAI-323 pilot baseline for zenkoji-temple), add verified EN/JA opening hours + openingHoursMetadata for 49 non-hubs missing hours (preserving KAI-338 open-access natural landmarks fukiware-falls/lake-haruna/lake-okushima), add live HTTPS officialWebsite for all 36 non-hubs missing a website, and replace 49 generic municipal root URLs with dedicated live HTTPS facility/tourism pages across 130 places.
- Related PR: KAI-574 (Local work).
- Canonical SHA-256: `887f5527050a` → `e24957b63b87`.
- Revert: no.

- Source (2026-12-20): [https://amanoiwato-jinja.jp/](https://amanoiwato-jinja.jp/).
- Source (2026-12-20): [https://anrakuji.com/](https://anrakuji.com/).
- Source (2026-12-20): [https://center.shiretoko.or.jp/about/](https://center.shiretoko.or.jp/about/).
- Source (2026-12-20): [https://chokaitobishima.com/](https://chokaitobishima.com/).
- Source (2026-12-20): [https://churaumi.okinawa/](https://churaumi.okinawa/).
- Source (2026-12-20): [https://dazaifu.org/](https://dazaifu.org/).
- Source (2026-12-20): [https://dive-hiroshima.com/explore/3320/](https://dive-hiroshima.com/explore/3320/).
- Source (2026-12-20): [https://e-asakusa.jp/](https://e-asakusa.jp/).
- Source (2026-12-20): [https://fukugi-namiki.com/find/fukugi/](https://fukugi-namiki.com/find/fukugi/).
- Source (2026-12-20): [https://fukuokajyo.com/](https://fukuokajyo.com/).
- Source (2026-12-20): [https://ganshoin.com/](https://ganshoin.com/).
- Source (2026-12-20): [https://gotokuji.jp/](https://gotokuji.jp/).
- Source (2026-12-20): [https://h.park-miyazaki.jp/](https://h.park-miyazaki.jp/).
- Source (2026-12-20): [https://higashiyamaskytower.jp/](https://higashiyamaskytower.jp/).
- Source (2026-12-20): [https://higashiyamaskytower.jp/price](https://higashiyamaskytower.jp/price).
- Source (2026-12-20): [https://himi-banya.jp/](https://himi-banya.jp/).
- Source (2026-12-20): [https://hirugamionsen.jp/](https://hirugamionsen.jp/).
- Source (2026-12-20): [https://hokusai-kan.com/](https://hokusai-kan.com/).
- Source (2026-12-20): [https://ja.kyoto.travel/tourism/single01.php?category_id=7&tourism_id=482](https://ja.kyoto.travel/tourism/single01.php?category_id=7&tourism_id=482).
- Source (2026-12-20): [https://jochiji.com/](https://jochiji.com/).
- Source (2026-12-20): [https://joetsukankonavi.jp/spot/detail.php?id=133](https://joetsukankonavi.jp/spot/detail.php?id=133).
- Source (2026-12-20): [https://kanko-sakai.com/spot/k001/](https://kanko-sakai.com/spot/k001/).
- Source (2026-12-20): [https://kannawaonsen.com/](https://kannawaonsen.com/).
- Source (2026-12-20): [https://kirigamine.suwakanko.jp/](https://kirigamine.suwakanko.jp/).
- Source (2026-12-20): [https://kofu-tourism.com/spot/](https://kofu-tourism.com/spot/).
- Source (2026-12-20): [https://kumano-kankou.com/](https://kumano-kankou.com/).
- Source (2026-12-20): [https://kyu-mikasa-hotel.jp/guide/](https://kyu-mikasa-hotel.jp/guide/).
- Source (2026-12-20): [https://meguro-kanko.com/](https://meguro-kanko.com/).
- Source (2026-12-20): [https://miyako-guide.net/](https://miyako-guide.net/).
- Source (2026-12-20): [https://miyako-island.net/beach_and_spot/beach_spot_019/](https://miyako-island.net/beach_and_spot/beach_spot_019/).
- Source (2026-12-20): [https://mt-myogi.net/](https://mt-myogi.net/).
- Source (2026-12-20): [https://myougi.jp/](https://myougi.jp/).
- Source (2026-12-20): [https://naha-kokusaidori.okinawa/](https://naha-kokusaidori.okinawa/).
- Source (2026-12-20): [https://nakamachi.org/](https://nakamachi.org/).
- Source (2026-12-20): [https://naminouegu.jp/](https://naminouegu.jp/).
- Source (2026-12-20): [https://narashikanko.or.jp/spot/detail_10108.html](https://narashikanko.or.jp/spot/detail_10108.html).
- Source (2026-12-20): [https://ooritoori-ishigaki.com/](https://ooritoori-ishigaki.com/).
- Source (2026-12-20): [https://osu.nagoya/ja/](https://osu.nagoya/ja/).
- Source (2026-12-20): [https://owasekankou.com/](https://owasekankou.com/).
- Source (2026-12-20): [https://policies.env.go.jp/national-garden/shinjukugyoen/](https://policies.env.go.jp/national-garden/shinjukugyoen/).
- Source (2026-12-20): [https://saikaicity.jp/cave/](https://saikaicity.jp/cave/).
- Source (2026-12-20): [https://senzoku-fuuchi.com/](https://senzoku-fuuchi.com/).
- Source (2026-12-20): [https://shimosuwaonsen.jp/yashima/visitor-center/](https://shimosuwaonsen.jp/yashima/visitor-center/).
- Source (2026-12-20): [https://shinshirokankou.com/](https://shinshirokankou.com/).
- Source (2026-12-20): [https://soja-kankou.com/2023/06/21/%E9%AC%BC%E3%83%8E%E5%9F%8E/](https://soja-kankou.com/2023/06/21/%E9%AC%BC%E3%83%8E%E5%9F%8E/).
- Source (2026-12-20): [https://stib.jp/saitama-aruki/area-omiya.php](https://stib.jp/saitama-aruki/area-omiya.php).
- Source (2026-12-20): [https://tanigawadake-joch.com/en/](https://tanigawadake-joch.com/en/).
- Source (2026-12-20): [https://togakushi-21.jp/](https://togakushi-21.jp/).
- Source (2026-12-20): [https://travel-matsumae.jp/spot/%E6%9D%BE%E5%89%8D%E5%9F%8E/](https://travel-matsumae.jp/spot/%E6%9D%BE%E5%89%8D%E5%9F%8E/).
- Source (2026-12-20): [https://visitshirakami.com/](https://visitshirakami.com/).
- Source (2026-12-20): [https://www.1bangai.org/](https://www.1bangai.org/).
- Source (2026-12-20): [https://www.akatsukabotanicalgarden.jp/](https://www.akatsukabotanicalgarden.jp/).
- Source (2026-12-20): [https://www.akita-yulala.jp/](https://www.akita-yulala.jp/).
- Source (2026-12-20): [https://www.arita.jp/](https://www.arita.jp/).
- Source (2026-12-20): [https://www.asocity-kanko.jp/](https://www.asocity-kanko.jp/).
- Source (2026-12-20): [https://www.asocity-kanko.jp/spot/daikanbou/](https://www.asocity-kanko.jp/spot/daikanbou/).
- Source (2026-12-20): [https://www.at-nagasaki.jp/spot/105](https://www.at-nagasaki.jp/spot/105).
- Source (2026-12-20): [https://www.bessho-spa.jp/sight/temple.html](https://www.bessho-spa.jp/sight/temple.html).
- Source (2026-12-20): [https://www.busena-marinepark.com/](https://www.busena-marinepark.com/).
- Source (2026-12-20): [https://www.chinatyo-syoryudo.com/](https://www.chinatyo-syoryudo.com/).
- Source (2026-12-20): [https://www.city.annaka.lg.jp/page/2018.html](https://www.city.annaka.lg.jp/page/2018.html).
- Source (2026-12-20): [https://www.city.hitoyoshi.lg.jp/kanko/](https://www.city.hitoyoshi.lg.jp/kanko/).
- Source (2026-12-20): [https://www.city.nanao.lg.jp/syougai/nanaojoushi.html](https://www.city.nanao.lg.jp/syougai/nanaojoushi.html).
- Source (2026-12-20): [https://www.city.otsuki.yamanashi.jp/kanko/highlight/saruhashi.html](https://www.city.otsuki.yamanashi.jp/kanko/highlight/saruhashi.html).
- Source (2026-12-20): [https://www.city.tokushima.tokushima.jp/johaku/riyoannai.html](https://www.city.tokushima.tokushima.jp/johaku/riyoannai.html).
- Source (2026-12-20): [https://www.daiowasabi.co.jp/](https://www.daiowasabi.co.jp/).
- Source (2026-12-20): [https://www.daruma.or.jp/](https://www.daruma.or.jp/).
- Source (2026-12-20): [https://www.enjoy-minakami.jp/](https://www.enjoy-minakami.jp/).
- Source (2026-12-20): [https://www.fksn-okinawa.jp/](https://www.fksn-okinawa.jp/).
- Source (2026-12-20): [https://www.haruna.or.jp/](https://www.haruna.or.jp/).
- Source (2026-12-20): [https://www.hidatakayama.or.jp/](https://www.hidatakayama.or.jp/).
- Source (2026-12-20): [https://www.hijikata-toshizo.jp/](https://www.hijikata-toshizo.jp/).
- Source (2026-12-20): [https://www.ikaho-kankou.com/aboutikaho/ishidan/](https://www.ikaho-kankou.com/aboutikaho/ishidan/).
- Source (2026-12-20): [https://www.keio-rail-land.jp/](https://www.keio-rail-land.jp/).
- Source (2026-12-20): [https://www.kitamuki-kannon.com/](https://www.kitamuki-kannon.com/).
- Source (2026-12-20): [https://www.kobeijinkan.com/](https://www.kobeijinkan.com/).
- Source (2026-12-20): [https://www.komoro-tour.jp/spot/castle/](https://www.komoro-tour.jp/spot/castle/).
- Source (2026-12-20): [https://www.kurayoshi-kankou.jp/](https://www.kurayoshi-kankou.jp/).
- Source (2026-12-20): [https://www.kusatsu-onsen.ne.jp/portal/](https://www.kusatsu-onsen.ne.jp/portal/).
- Source (2026-12-20): [https://www.maebashi-cvb.com/](https://www.maebashi-cvb.com/).
- Source (2026-12-20): [https://www.maebashi-cvb.com/spot/1053](https://www.maebashi-cvb.com/spot/1053).
- Source (2026-12-20): [https://www.manzaonsen.gr.jp/](https://www.manzaonsen.gr.jp/).
- Source (2026-12-20): [https://www.marinepal-yobuko.co.jp/](https://www.marinepal-yobuko.co.jp/).
- Source (2026-12-20): [https://www.matsusaka-kanko.com/information/information/matsusakajyousek/](https://www.matsusaka-kanko.com/information/information/matsusakajyousek/).
- Source (2026-12-20): [https://www.mikunikaisyo.org/](https://www.mikunikaisyo.org/).
- Source (2026-12-20): [https://www.mishima-kankou.com/](https://www.mishima-kankou.com/).
- Source (2026-12-20): [https://www.miyazaki-city.tourism.or.jp/spot/10137](https://www.miyazaki-city.tourism.or.jp/spot/10137).
- Source (2026-12-20): [https://www.nagopine.com/](https://www.nagopine.com/).
- Source (2026-12-20): [https://www.nakano-kanko.com/](https://www.nakano-kanko.com/).
- Source (2026-12-20): [https://www.nakano-shikinomoripark.jp/](https://www.nakano-shikinomoripark.jp/).
- Source (2026-12-20): [https://www.nasukogen.org/](https://www.nasukogen.org/).
- Source (2026-12-20): [https://www.oigami.net/](https://www.oigami.net/).
- Source (2026-12-20): [https://www.oishiimati-oita.jp/spot/2846](https://www.oishiimati-oita.jp/spot/2846).
- Source (2026-12-20): [https://www.oki-geopark.jp/](https://www.oki-geopark.jp/).
- Source (2026-12-20): [https://www.okinawastory.jp/spot/1089](https://www.okinawastory.jp/spot/1089).
- Source (2026-12-20): [https://www.omi8.com/](https://www.omi8.com/).
- Source (2026-12-20): [https://www.onojo-occm.jp/](https://www.onojo-occm.jp/).
- Source (2026-12-20): [https://www.ota-kanko.jp/](https://www.ota-kanko.jp/).
- Source (2026-12-20): [https://www.princehotels.co.jp/amuse/onioshidashi/](https://www.princehotels.co.jp/amuse/onioshidashi/).
- Source (2026-12-20): [https://www.sasebo99.com/spot/273](https://www.sasebo99.com/spot/273).
- Source (2026-12-20): [https://www.sentabi.jp/spots/83](https://www.sentabi.jp/spots/83).
- Source (2026-12-20): [https://www.shibuonsen.net/](https://www.shibuonsen.net/).
- Source (2026-12-20): [https://www.shigakogen.gr.jp/](https://www.shigakogen.gr.jp/).
- Source (2026-12-20): [https://www.shirakabako.com/](https://www.shirakabako.com/).
- Source (2026-12-20): [https://www.suigo-sawara.ne.jp/](https://www.suigo-sawara.ne.jp/).
- Source (2026-12-20): [https://www.tagakan.jp/course/](https://www.tagakan.jp/course/).
- Source (2026-12-20): [https://www.takahatafudoson.or.jp/](https://www.takahatafudoson.or.jp/).
- Source (2026-12-20): [https://www.takaragawa.com/](https://www.takaragawa.com/).
- Source (2026-12-20): [https://www.takasaki-kankoukyoukai.or.jp/](https://www.takasaki-kankoukyoukai.or.jp/).
- Source (2026-12-20): [https://www.takegawara-onsen.com/](https://www.takegawara-onsen.com/).
- Source (2026-12-20): [https://www.tb-kumano.jp/](https://www.tb-kumano.jp/).
- Source (2026-12-20): [https://www.togakushi-jinja.jp/](https://www.togakushi-jinja.jp/).
- Source (2026-12-20): [https://www.tokyostationcity.com/](https://www.tokyostationcity.com/).
- Source (2026-12-20): [https://www.town.yorii.saitama.jp/site/rekishikan/](https://www.town.yorii.saitama.jp/site/rekishikan/).
- Source (2026-12-20): [https://www.usuitouge.com/bunkamura/](https://www.usuitouge.com/bunkamura/).
- Source (2026-12-20): [https://www.utsukushi-oam.jp/](https://www.utsukushi-oam.jp/).
- Source (2026-12-20): [https://www.watetsu.com/](https://www.watetsu.com/).
- Source (2026-12-20): [https://www.yamanashishi-kankou.com/nature/nishizawa_keikoku/](https://www.yamanashishi-kankou.com/nature/nishizawa_keikoku/).
- Source (2026-12-20): [https://www.yokoso.metro.tokyo.lg.jp/en/tenbou/](https://www.yokoso.metro.tokyo.lg.jp/en/tenbou/).
- Source (2026-12-20): [https://www.yonago-navi.jp/](https://www.yonago-navi.jp/).
- Source (2026-12-20): [https://www.youroukeikoku.com/](https://www.youroukeikoku.com/).
- Source (2026-12-20): [https://y-rekumori.com/shiratani_text/](https://y-rekumori.com/shiratani_text/).
- Source (2026-12-20): [https://yaeyama.or.jp/](https://yaeyama.or.jp/).
- Source (2026-12-20): [https://yamagatakanko.com/attractions/detail_2304.html](https://yamagatakanko.com/attractions/detail_2304.html).
- Source (2026-12-20): [https://yanagimachi-ueda.jp/](https://yanagimachi-ueda.jp/).
- Source (2026-12-20): [https://yufuin.gr.jp/](https://yufuin.gr.jp/).

### akabane-ichibangai

- Changed paths: `officialWebsite`.

### akagi-shrine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.basis`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### akatsuka-botanical-garden

- Changed paths: `officialWebsite`.

### amanoiwato-shrine

- Changed paths: `officialWebsite`.

### anrakuji-temple-ueda

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### aoshima-island-miyazaki

- Changed paths: `officialWebsite`.

### arita-porcelain-town

- Changed paths: `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### asakusa-taito

- Changed paths: `officialWebsite`.

### bise-fukugi-tree-road-motobu

- Changed paths: `officialWebsite`.

### busena-marine-park-nago

- Changed paths: `officialWebsite`.

### chiba-sawara

- Changed paths: `officialWebsite`.

### chiba-yoro-valley

- Changed paths: `officialWebsite`.

### chokai-san

- Changed paths: `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### churaumi-aquarium-motobu

- Changed paths: `officialWebsite`.

### daikanbo-viewpoint-aso

- Changed paths: `officialWebsite`.

### daio-wasabi-farm

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `admission.currency`.

### doai-station

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.basis`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### former-mikasa-hotel

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### fukuoka-castle-ruins

- Changed paths: `officialWebsite`.

### fukushuen-garden-naha

- Changed paths: `officialWebsite`.

### funai-castle

- Changed paths: `officialWebsite`.

### gansho-in-temple

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### gotoku-ji

- Changed paths: `officialWebsite`.

### hachigata-castle

- Changed paths: `officialWebsite`.

### haruna-shrine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `admission.currency`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### heiwadai-park-miyazaki

- Changed paths: `officialWebsite`.

### higashi-hennazaki-cape-miyako

- Changed paths: `officialWebsite`.

### higashiyama-sky-tower-nagoya

- Changed paths: `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### hijikata-toshizo-museum

- Changed paths: `officialWebsite`.

### himi

- Changed paths: `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### hirugami-onsen

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.basis`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### hitoyoshi-castle

- Changed paths: `officialWebsite`.

### hokusai-museum-obuse

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### ikaho-stone-steps

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### irabu-bridge-irabujima-miyako

- Changed paths: `officialWebsite`.

### ishidake-observatory

- Changed paths: `officialWebsite`.

### jochi-ji

- Changed paths: `officialWebsite`.

### jozenji-dori

- Changed paths: `officialWebsite`.

### kabira-bay-ishigaki

- Changed paths: `officialWebsite`.

### kagami-pond

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### kanayama-castle

- Changed paths: `officialWebsite`.

### kannawa-onsen-district

- Changed paths: `officialWebsite`.

### kannonji-castle

- Changed paths: `officialWebsite`.

### kasugayama-castle

- Changed paths: `officialWebsite`.

### keio-rail-land

- Changed paths: `officialWebsite`.

### kinojo

- Changed paths: `officialWebsite`.

### kinrin-lake-yufuin

- Changed paths: `officialWebsite`.

### kirigamine-highlands

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### kitamuki-kannon

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `admission.currency`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### kitano-ijinkan

- Changed paths: `officialWebsite`.

### kofu-castle

- Changed paths: `officialWebsite`.

### kokusai-dori-naha

- Changed paths: `officialWebsite`.

### komoro-castle

- Changed paths: `officialWebsite`.

### komyozenji-temple-dazaifu

- Changed paths: `officialWebsite`.

### kubota-castle

- Changed paths: `officialWebsite`.

### kumano-city

- Changed paths: `officialWebsite`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### kumano-kodo

- Changed paths: `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### kurayoshi

- Changed paths: `officialWebsite`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### kusasenri-meadow-aso

- Changed paths: `officialWebsite`.

### kusatsu-yubatake

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### lake-onuma-akagi

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### lake-shirakaba

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### manza-onsen

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.basis`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### matsumae-castle

- Changed paths: `officialWebsite`.

### matsumoto-nakamachi-nawate

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### matsusaka-castle

- Changed paths: `officialWebsite`.

### meganebashi-bridge-nagasaki

- Changed paths: `officialWebsite`.

### mikuni-port-fukui

- Changed paths: `officialWebsite`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### minowa-castle

- Changed paths: `officialWebsite`.

### mitaki-dera

- Changed paths: `officialWebsite`.

### mt-akagi

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### mt-myogi

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### mt-tanigawa

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### myogi-shrine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.reviewIntervalMonths`, `admission.currency`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### nagashino-castle

- Changed paths: `officialWebsite`.

### nago-pineapple-park

- Changed paths: `officialWebsite`.

### nakameguro-riverside-walk

- Changed paths: `officialWebsite`.

### nakano-shiki-no-mori-park

- Changed paths: `officialWebsite`.

### nakano-sun-mall

- Changed paths: `officialWebsite`.

### naminoue-shrine-naha

- Changed paths: `officialWebsite`.

### nanao-castle

- Changed paths: `officialWebsite`.

### nanatsugama-cave

- Changed paths: `officialWebsite`.

### nanatsugama-sea-caves

- Changed paths: `officialWebsite`.

### nasu

- Changed paths: `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### nasu-kogen-highlands

- Changed paths: `officialWebsite`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### nasu-steam-onsen

- Changed paths: `officialWebsite`.

### oigami-onsen

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### oki-islands

- Changed paths: `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### onioshidashi-park

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### ono-castle-dazaifu

- Changed paths: `officialWebsite`.

### osu-shopping-district

- Changed paths: `officialWebsite`.

### owase

- Changed paths: `officialWebsite`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### ryoan-ji

- Changed paths: `officialWebsite`.

### sainokawara-park

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### saitama-shintoshin

- Changed paths: `officialWebsite`.

### saru-hashi

- Changed paths: `officialWebsite`.

### senzokuike-park

- Changed paths: `officialWebsite`.

### shibu-onsen

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.basis`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### shiga-kogen

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### shinjuku-gyo-en

- Changed paths: `officialWebsite`.

### shirakami-sanchi

- Changed paths: `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### shiratani-unsuikyo-ravine

- Changed paths: `officialWebsite`.

### shiretoko-national-park-hokkaido

- Changed paths: `notes`, `openingHours`, `openingHoursJa`.

### shorinzan-darumaji

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `admission.state`, `admission.reasonCode`, `admission.scope`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `admission.currency`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### shoryu-cave

- Changed paths: `officialWebsite`.

### taga-castle

- Changed paths: `officialWebsite`.

### takahata-fudoson

- Changed paths: `officialWebsite`.

### takaragawa-onsen

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### takayama-sanmachi

- Changed paths: `officialWebsite`.

### takegawara-onsen-beppu

- Changed paths: `officialWebsite`.

### tamatorizaki-viewpoint-ishigaki

- Changed paths: `officialWebsite`.

### togakushi-shrine

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.reason`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.reviewIntervalMonths`, `admission.currency`.

### tokushima-castle

- Changed paths: `officialWebsite`.

### tokyo-metropolitan-government-building-shinjuku

- Changed paths: `officialWebsite`.

### tokyo-station-chiyoda

- Changed paths: `officialWebsite`.

### usui-pass-railway-heritage-park

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### usui-third-bridge

- Changed paths: `officialWebsite`, `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### utsukushigahara-highlands

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### wakakusayama

- Changed paths: `officialWebsite`.

### watarase-keikoku-railway

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### yamagata-castle

- Changed paths: `officialWebsite`.

### yamanaka-castle

- Changed paths: `officialWebsite`.

### yamanashi-nishizawa-valley

- Changed paths: `officialWebsite`.

### yanagimachi-street-ueda

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### yashimagahara-wetland

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### yonago

- Changed paths: `officialWebsite`, `openingHours`, `openingHoursJa`, `openingHoursMetadata`.

### yonaha-maehama-beach-miyako

- Changed paths: `officialWebsite`.

### yonehara-beach-coral-ishigaki

- Changed paths: `officialWebsite`.

### yufuin-onsen-ryokan-district

- Changed paths: `officialWebsite`.

## 64. KAI-575 — Clear remaining EN/JA localization, area-claim, and placeholder highlight debt

- Date: 2026-12-20.
- Reason: Clear all remaining 103 AREA_VENUE_CLAIM hub/area ticket & bare-hours templates, replace all 198 LOCALE_HIGHLIGHTS_GENERIC placeholders with concrete Japanese highlights, add Japanese descriptions/highlights for all 188 legacy records missing JA descriptions (preserving karuizawa-town content=undefined test invariant), remove 29 empty EN highlight overrides, and localize 17 JA notes containing English canonical destination names (locale-consistency-baseline.json 301 -> 0).
- Related PR: KAI-575 (Local work).
- Canonical SHA-256: `e24957b63b87` → `61ee1de10134`.
- Revert: no.

- Source (2026-12-20): [https://www.japan.travel/en/us/](https://www.japan.travel/en/us/).

### abashiri-city

- Changed paths: `descriptionJa`, `content`.

### abeno-harukas-300-osaka

- Changed paths: `notesJa`, `content.en.highlights`.

### abukuma-cave-fukushima

- Changed paths: `descriptionJa`, `content`.

### adachi-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### adachi-museum-of-art

- Changed paths: `descriptionJa`, `content`.

### aizuwakamatsu-city

- Changed paths: `descriptionJa`, `content`.

### akasaka-minato

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### akebonoyama-agricultural-park-kashiwa

- Changed paths: `content.ja.highlights`.

### akihabara-chiyoda

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### akita-city

- Changed paths: `descriptionJa`, `content`.

### akiu-onsen-miyagi

- Changed paths: `descriptionJa`, `content`.

### akiyoshido-cave-yamaguchi

- Changed paths: `descriptionJa`, `content`.

### amanohashidate-kyoto

- Changed paths: `content.en.highlights`.

### aomori-city

- Changed paths: `descriptionJa`, `content`.

### arakawa-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### arakurayama-sengen-park-yamanashi

- Changed paths: `descriptionJa`, `content`.

### arima-onsen

- Changed paths: `content.en.highlights`.

### arita-porcelain-town

- Changed paths: `descriptionJa`, `content`.

### art-tower-mito

- Changed paths: `content.ja.highlights`.

### asago-city

- Changed paths: `openingHoursJa`, `content.en.highlights`.

### asahikawa-city

- Changed paths: `descriptionJa`, `content`.

### asakusa-taito

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### ashigara

- Changed paths: `content.ja.highlights`.

### ashikaga-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### ashikaga-flower-park-tochigi

- Changed paths: `content.ja.highlights`.

### aso-city

- Changed paths: `descriptionJa`, `content`.

### asuka-fujiwara-nara

- Changed paths: `content.en.highlights`.

### atami-city

- Changed paths: `descriptionJa`, `content`.

### atsuta-shrine-nagoya

- Changed paths: `descriptionJa`, `content`.

### beppu-city

- Changed paths: `descriptionJa`, `content`.

### biei-town

- Changed paths: `descriptionJa`, `content`.

### bitchu-matsuyama-castle

- Changed paths: `descriptionJa`, `content`.

### boso-no-mura

- Changed paths: `content.ja.highlights`.

### boso-peninsula

- Changed paths: `content.ja.highlights`.

### buaiso

- Changed paths: `content.ja.highlights`.

### bunkyo-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### chiba-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### chiba-city-folk-museum

- Changed paths: `content.ja.highlights`.

### chiba-city-museum-of-art

- Changed paths: `content.ja.highlights`.

### chiba-park

- Changed paths: `content.ja.highlights`.

### chiba-port-park

- Changed paths: `content.ja.highlights`.

### chiba-port-tower

- Changed paths: `content.ja.highlights`.

### chiba-sawara

- Changed paths: `content.ja.highlights`.

### chiba-shrine

- Changed paths: `content.ja.highlights`.

### chiba-zoological-park

- Changed paths: `content.ja.highlights`.

### chichibu-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### chigasaki-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### chiyoda-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### chofu-historic-jindaiji-district

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### chofu-tokyo

- Changed paths: `content.ja.highlights`.

### chokai-san

- Changed paths: `descriptionJa`, `content`.

### choshi-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### chuo-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### cup-noodles-museum-yokohama

- Changed paths: `content.ja.highlights`.

### dakigaeri-valley-akita

- Changed paths: `descriptionJa`, `content`.

### dazaifu-city

- Changed paths: `descriptionJa`, `content`.

### dewa-sanzan-yamagata

- Changed paths: `descriptionJa`, `content`.

### disneyland

- Changed paths: `content.ja.highlights`.

### disneysea

- Changed paths: `content.ja.highlights`.

### dogo-onsen-ehime

- Changed paths: `descriptionJa`, `content`.

### edogawa-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### eiheiji-temple

- Changed paths: `descriptionJa`, `content`.

### engakuji

- Changed paths: `content.ja.highlights`.

### enoshima-aquarium

- Changed paths: `content.ja.highlights`.

### enoshima-island

- Changed paths: `content.ja.highlights`.

### enoshima-iwaya-caves

- Changed paths: `content.ja.highlights`.

### enoshima-sea-candle

- Changed paths: `content.ja.highlights`.

### enoshima-shrine

- Changed paths: `content.ja.highlights`.

### fudaten-shrine

- Changed paths: `content.ja.highlights`.

### fuji-5-lake

- Changed paths: `descriptionJa`, `content`.

### fujikawaguchiko-town

- Changed paths: `descriptionJa`, `content`.

### fujiko-f-fujio-museum

- Changed paths: `content.ja.highlights`.

### fujinomiya-city

- Changed paths: `descriptionJa`, `content`.

### fujisawa-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### fujiyoshida-city

- Changed paths: `descriptionJa`, `content`.

### fukagawa-edo-museum

- Changed paths: `content.ja.highlights`.

### fukiware-falls

- Changed paths: `content.ja.highlights`.

### fukui

- Changed paths: `businessHours`, `descriptionJa`, `content`.

### fukuoka-city

- Changed paths: `descriptionJa`, `content`.

### fukushima-city

- Changed paths: `descriptionJa`, `content`.

### funabashi-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### furano-city

- Changed paths: `descriptionJa`, `content`.

### gala-yuzawa

- Changed paths: `descriptionJa`, `content`.

### geibikei-gorge-iwate

- Changed paths: `descriptionJa`, `content`.

### genbudo-cave-park

- Changed paths: `openingHours`, `openingHoursJa`.

### gero-city

- Changed paths: `descriptionJa`, `content`.

### gero-onsen

- Changed paths: `descriptionJa`, `content`.

### ghibli-museum

- Changed paths: `content.ja.highlights`.

### gifu-castle-gifu

- Changed paths: `descriptionJa`, `content`.

### gifu-city

- Changed paths: `descriptionJa`, `content`.

### gifu-gujo-hachiman

- Changed paths: `descriptionJa`, `content`.

### gifu-magome-juku

- Changed paths: `descriptionJa`, `content`.

### ginzan-onsen-yamagata

- Changed paths: `descriptionJa`, `content`.

### golden-gai

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### goshikinuma-ponds-fukushima

- Changed paths: `descriptionJa`, `content`.

### gotemba-city

- Changed paths: `descriptionJa`, `content`.

### gotoku-ji

- Changed paths: `content.ja.highlights`.

### gunma-ikaho-onsen

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### gunma-kusatsu-onsen

- Changed paths: `content.ja.highlights`.

### gunma-shima-onsen

- Changed paths: `content.ja.highlights`.

### gyokudo-art-museum

- Changed paths: `content.ja.highlights`.

### hachinohe-city

- Changed paths: `descriptionJa`, `content`.

### hakkeijima

- Changed paths: `content.ja.highlights`.

### hakodate-city

- Changed paths: `descriptionJa`, `content`.

### hakodate-night-view

- Changed paths: `descriptionJa`, `content`.

### hakuba-village

- Changed paths: `descriptionJa`, `content`.

### hamamatsu-city

- Changed paths: `descriptionJa`, `content`.

### hamarikyu-gardens

- Changed paths: `content.ja.highlights`.

### harajuku-takeshita-street

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### hasedera

- Changed paths: `content.ja.highlights`.

### hatsukaichi-city

- Changed paths: `descriptionJa`, `content`.

### higashiyama-sky-tower-nagoya

- Changed paths: `descriptionJa`, `content`.

### hijikata-toshizo-museum

- Changed paths: `content.ja.highlights`.

### hikone-castle-shiga

- Changed paths: `notesJa`, `descriptionJa`, `content`.

### hikone-city

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### himeji-castle

- Changed paths: `content.en.highlights`.

### himeji-city

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### himi

- Changed paths: `descriptionJa`, `content`.

### hino-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### hiraizumi-chusonji-iwate

- Changed paths: `descriptionJa`, `content`.

### hirosaki-castle

- Changed paths: `descriptionJa`, `content`.

### hirosaki-city

- Changed paths: `descriptionJa`, `content`.

### hiroshima-city

- Changed paths: `descriptionJa`, `content`.

### hokokuji

- Changed paths: `content.ja.highlights`.

### ibaraki-fukuroda-falls

- Changed paths: `content.ja.highlights`.

### ibaraki-hitachi-seaside-park

- Changed paths: `content.ja.highlights`.

### ibaraki-mount-tsukuba

- Changed paths: `content.ja.highlights`.

### ikaruga-town

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### ikebukuro-toshima

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.highlights`, `content.ja.reservation`, `reservationJa`.

### ikuta-ryokuchi

- Changed paths: `content.ja.highlights`.

### inage-seaside-park

- Changed paths: `content.ja.highlights`.

### inamuragasaki

- Changed paths: `content.ja.highlights`.

### inuyama-castle-aichi

- Changed paths: `descriptionJa`, `content`.

### inuyama-city

- Changed paths: `descriptionJa`, `content`.

### ise-city

- Changed paths: `openingHoursJa`, `content.en.highlights`.

### ise-grand-shrine

- Changed paths: `content.en.highlights`.

### itabashi-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### ito-city

- Changed paths: `descriptionJa`, `content`.

### iwakuni-city

- Changed paths: `descriptionJa`, `content`.

### iwami-ginzan-shimane

- Changed paths: `descriptionJa`, `content`.

### iwatsuki-ningyo-museum

- Changed paths: `content.ja.highlights`.

### iya-valley-tokushima

- Changed paths: `descriptionJa`, `content`.

### izu

- Changed paths: `descriptionJa`, `content`.

### izumo-city

- Changed paths: `descriptionJa`, `content`.

### izumo-taisha

- Changed paths: `descriptionJa`, `content`.

### jindai-botanical-gardens

- Changed paths: `content.ja.highlights`.

### jindaiji

- Changed paths: `content.ja.highlights`.

### jochi-ji

- Changed paths: `content.ja.highlights`.

### jodogahama-beach-iwate

- Changed paths: `descriptionJa`, `content`.

### kabukicho

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kabukiza

- Changed paths: `content.ja.highlights`.

### kagoshima-city

- Changed paths: `descriptionJa`, `content`.

### kagurazaka

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kairakuen-mito

- Changed paths: `content.ja.highlights`.

### kakegawa-castle-shizuoka

- Changed paths: `descriptionJa`, `content`.

### kakunodate-samurai-district-akita

- Changed paths: `descriptionJa`, `content`.

### kamakura-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kamakurakokomae-station

- Changed paths: `content.ja.highlights`.

### kanayama-shrine

- Changed paths: `content.ja.highlights`.

### kanazawa

- Changed paths: `businessHours`, `descriptionJa`, `content`.

### kanazawa-castle-ishikawa

- Changed paths: `descriptionJa`, `content`.

### kannai-yokohama

- Changed paths: `content.ja.highlights`.

### karuizawa-town

- Changed paths: `descriptionJa`.

### kashiya-yokocho

- Changed paths: `content.ja.highlights`.

### kasori-shell-mounds

- Changed paths: `content.ja.highlights`.

### katase-higashihama-beach

- Changed paths: `content.ja.highlights`.

### katayamazu-onsen

- Changed paths: `descriptionJa`, `content`.

### katori-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### katori-jingu

- Changed paths: `content.ja.highlights`.

### katsushika-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kawagoe-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kawagoe-festival-museum

- Changed paths: `content.ja.highlights`.

### kawagoe-hikawa-shrine

- Changed paths: `content.ja.highlights`.

### kawaguchi-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kawasaki-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kawasaki-daishi

- Changed paths: `content.ja.highlights`.

### kegon-falls-nikko

- Changed paths: `content.ja.highlights`.

### keio-mogusaen

- Changed paths: `content.ja.highlights`.

### keio-rail-land

- Changed paths: `content.ja.highlights`.

### kinosaki-onsen

- Changed paths: `content.en.highlights`.

### kintai-bridge-yamaguchi

- Changed paths: `descriptionJa`, `content`.

### kinugawa-onsen

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kirin-beer-yokohama-factory

- Changed paths: `content.ja.highlights`.

### kisarazu-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kiso

- Changed paths: `descriptionJa`, `content`.

### kita-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kita-in

- Changed paths: `content.ja.highlights`.

### kitakyushu-city

- Changed paths: `descriptionJa`, `content`.

### kitaro-chaya

- Changed paths: `content.ja.highlights`.

### kiyosumi-gardens

- Changed paths: `content.ja.highlights`.

### kiyotsu-gorge-niigata

- Changed paths: `descriptionJa`, `content`.

### kobe-city

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### kobe-maya-night-view

- Changed paths: `content.en.highlights`.

### kochi-castle

- Changed paths: `descriptionJa`, `content`.

### kochi-city

- Changed paths: `descriptionJa`, `content`.

### kofu-city

- Changed paths: `descriptionJa`, `content`.

### koiwai-farm

- Changed paths: `openingHoursJa`, `businessHours`.

### komachi-street

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### korakuen-okayama

- Changed paths: `descriptionJa`, `content`.

### koriyama-city

- Changed paths: `descriptionJa`, `content`.

### koto-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kotoku-in-great-buddha

- Changed paths: `content.ja.highlights`.

### koya-town

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### kumamoto-castle

- Changed paths: `content.ja.highlights`.

### kumamoto-city

- Changed paths: `descriptionJa`, `content`.

### kumano-city

- Changed paths: `descriptionJa`, `content`.

### kumano-kodo

- Changed paths: `descriptionJa`, `content`.

### kumano-kodo-koya-wakayama

- Changed paths: `content.en.highlights`.

### kurashiki-city

- Changed paths: `descriptionJa`, `content`.

### kurayoshi

- Changed paths: `descriptionJa`, `content`.

### kurobe-gorge

- Changed paths: `descriptionJa`, `content`.

### kusatsu-town

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### kusatsu-yubatake

- Changed paths: `content.ja.highlights`.

### kushiro-city

- Changed paths: `descriptionJa`, `content`.

### kyoto-city

- Changed paths: `notesJa`.

### lake-hamanako

- Changed paths: `descriptionJa`, `content`.

### lake-tazawa-akita

- Changed paths: `descriptionJa`, `content`.

### lake-towada-aomori

- Changed paths: `descriptionJa`, `content`.

### lazona-kawasaki-plaza

- Changed paths: `content.ja.highlights`.

### machida-graphic-arts-museum

- Changed paths: `content.ja.highlights`.

### machida-tokyo

- Changed paths: `reservation`, `content.en.reservation`, `content.ja.highlights`, `content.ja.reservation`, `reservationJa`.

### makuhari-seaside-park

- Changed paths: `content.ja.highlights`.

### marugame-castle

- Changed paths: `descriptionJa`, `content`.

### marugame-city

- Changed paths: `descriptionJa`, `content`.

### maruoka-castle-fukui

- Changed paths: `descriptionJa`, `content`.

### matsudo-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### matsue-castle

- Changed paths: `descriptionJa`, `content`.

### matsue-city

- Changed paths: `descriptionJa`, `content`.

### matsue-vogel-park

- Changed paths: `openingHoursJa`, `businessHours`.

### matsumae-castle

- Changed paths: `content.ja.highlights`.

### matsumoto-castle-nagano

- Changed paths: `descriptionJa`, `content`.

### matsumoto-city

- Changed paths: `descriptionJa`, `content`.

### matsushima-bay

- Changed paths: `descriptionJa`, `content`.

### matsuyama-castle-ehime

- Changed paths: `descriptionJa`, `content`.

### matsuyama-city

- Changed paths: `descriptionJa`, `content`.

### meguro-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### meriken-park

- Changed paths: `openingHoursJa`.

### mikuni-port-fukui

- Changed paths: `descriptionJa`, `content`.

### minakami-town

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### minato-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### minato-mirai-yokohama

- Changed paths: `content.ja.highlights`.

### mine-city

- Changed paths: `descriptionJa`, `content`.

### mirai-tower-nagoya

- Changed paths: `descriptionJa`, `content`.

### misasa-onsen

- Changed paths: `descriptionJa`, `content`.

### mito-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### miyajima-itsukushima

- Changed paths: `descriptionJa`, `content`.

### miyazaki-city

- Changed paths: `descriptionJa`, `content`.

### miyazu-city

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### morioka-city

- Changed paths: `descriptionJa`, `content`.

### mother-farm-chiba

- Changed paths: `content.ja.highlights`.

### motonosumi-shrine-yamaguchi

- Changed paths: `descriptionJa`, `content`.

### mount-bandai-fukushima

- Changed paths: `descriptionJa`, `content`.

### mount-fuji

- Changed paths: `descriptionJa`, `content`.

### mount-takao

- Changed paths: `content.ja.highlights`.

### mount-yoshino-nara

- Changed paths: `content.en.highlights`.

### mount-zao-yamagata

- Changed paths: `descriptionJa`, `content`.

### mukojima-hyakkaen

- Changed paths: `content.ja.highlights`.

### musashi-ichinomiya-hikawa-shrine

- Changed paths: `content.ja.highlights`.

### musashi-mitake-shrine

- Changed paths: `content.ja.highlights`.

### museum-contemporary-art-tokyo

- Changed paths: `content.ja.highlights`.

### museum-of-aeronautical-sciences

- Changed paths: `content.ja.highlights`.

### nachi-falls-wakayama

- Changed paths: `content.en.highlights`.

### nagano-bessho-onsen

- Changed paths: `descriptionJa`, `content`.

### nagano-city

- Changed paths: `descriptionJa`, `content`.

### nagano-kamikochi

- Changed paths: `descriptionJa`, `content`.

### nagano-narai-juku

- Changed paths: `descriptionJa`, `content`.

### nagano-suwa

- Changed paths: `descriptionJa`, `content`.

### nagano-tsumago-juku

- Changed paths: `descriptionJa`, `content`.

### nagasaki-city

- Changed paths: `descriptionJa`, `content`.

### nagoya-castle-aichi

- Changed paths: `descriptionJa`, `content`.

### nagoya-city

- Changed paths: `descriptionJa`, `content`.

### nagoya-port-tower

- Changed paths: `descriptionJa`, `content`.

### nakadake-crater-aso

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHoursJa`.

### nakano-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### nakijin-castle-ruins-motobu

- Changed paths: `content.ja.highlights`.

### nankinmachi-chinatown

- Changed paths: `openingHoursJa`.

### naoshima-art-island-kagawa

- Changed paths: `descriptionJa`, `content`.

### nara-city

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### nara-historic

- Changed paths: `content.en.highlights`.

### nara-park-todaiji

- Changed paths: `content.en.highlights`.

### narita-airport-observation-decks

- Changed paths: `content.ja.highlights`.

### narita-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### naritasan-park

- Changed paths: `content.ja.highlights`.

### naruto-city

- Changed paths: `descriptionJa`, `content`.

### nasu

- Changed paths: `descriptionJa`, `content`.

### nasu-kogen-highlands

- Changed paths: `descriptionJa`, `content`.

### nasu-steam-onsen

- Changed paths: `descriptionJa`, `content`.

### national-museum-of-nature-and-science

- Changed paths: `content.ja.highlights`.

### national-museum-western-art-tokyo

- Changed paths: `content.ja.highlights`.

### nebuta-museum-wa-rasse-aomori

- Changed paths: `descriptionJa`, `content`.

### nerima-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### nihon-minka-en

- Changed paths: `content.ja.highlights`.

### nihonbashi

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### niigata-city

- Changed paths: `descriptionJa`, `content`.

### nikko-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### nikko-toshogu-shrine-tochigi

- Changed paths: `content.ja.highlights`.

### niseko-town

- Changed paths: `descriptionJa`, `content`.

### noritake-garden

- Changed paths: `content.ja.highlights`, `content.ja.notes`, `notesJa`.

### noto

- Changed paths: `descriptionJa`, `content`.

### nozuta-park

- Changed paths: `content.ja.highlights`.

### numazu-city

- Changed paths: `descriptionJa`, `content`.

### nyuto-onsen-akita

- Changed paths: `descriptionJa`, `content`.

### odaiba-minato

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### odawara-castle

- Changed paths: `content.ja.highlights`.

### odawara-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### ogasawara-islands-tokyo

- Changed paths: `content.ja.highlights`.

### oirase-gorge-aomori

- Changed paths: `descriptionJa`, `content`.

### oka-castle-oita

- Changed paths: `content.ja.highlights`.

### okama-crater-yamagata

- Changed paths: `descriptionJa`, `content`.

### okayama-city

- Changed paths: `descriptionJa`, `content`.

### okazaki-castle

- Changed paths: `content.ja.highlights`.

### okazaki-city

- Changed paths: `descriptionJa`, `content`.

### oki-islands

- Changed paths: `descriptionJa`, `content`.

### okuhida

- Changed paths: `descriptionJa`, `content`.

### ome-railway-park

- Changed paths: `content.ja.highlights`.

### ome-retro-town

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### ome-tokyo

- Changed paths: `content.ja.highlights`.

### omiya-bonsai-art-museum

- Changed paths: `content.ja.highlights`.

### omiya-bonsai-village

- Changed paths: `content.ja.highlights`.

### omiya-park

- Changed paths: `content.ja.highlights`.

### omoide-yokocho

- Changed paths: `content.ja.highlights`.

### onomichi-city

- Changed paths: `descriptionJa`, `content`.

### osaka-castle-park

- Changed paths: `openingHoursJa`.

### osaka-city

- Changed paths: `notesJa`.

### ota-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### otaru-city

- Changed paths: `descriptionJa`, `content`.

### otsu-city

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### ouchi-juku-fukushima

- Changed paths: `descriptionJa`, `content`.

### owase

- Changed paths: `descriptionJa`, `content`.

### polar-science-museum

- Changed paths: `content.ja.highlights`.

### renkeiji

- Changed paths: `content.ja.highlights`.

### ryogoku-kokugikan-sumo-museum

- Changed paths: `content.ja.highlights`.

### ryugado-cave-kochi

- Changed paths: `descriptionJa`, `content`.

### ryusendo-cave-iwate

- Changed paths: `descriptionJa`, `content`.

### sado-island

- Changed paths: `descriptionJa`, `content`.

### sado-toki-forest-park

- Changed paths: `openingHours`, `openingHoursJa`, `content.en.openingHours`, `content.ja.openingHours`.

### sagamihara-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### saitama-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### saitama-nagatoro

- Changed paths: `content.ja.highlights`.

### saitama-shintoshin

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### saitama-stadium-2002

- Changed paths: `content.ja.highlights`.

### saitama-super-arena

- Changed paths: `content.ja.highlights`.

### sakai-city

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### samuel-cocking-garden

- Changed paths: `content.ja.highlights`.

### sannai-maruyama-jomon-aomori

- Changed paths: `descriptionJa`, `content`.

### sapporo-city

- Changed paths: `descriptionJa`, `content`.

### sasuke-inari-shrine

- Changed paths: `content.ja.highlights`.

### seiko-museum-ginza

- Changed paths: `content.ja.highlights`.

### semboku-city

- Changed paths: `descriptionJa`, `content`.

### sendai-castle-ruins-miyagi

- Changed paths: `descriptionJa`, `content`.

### sendai-city

- Changed paths: `descriptionJa`, `content`.

### sendai-yagiyama-zoo

- Changed paths: `content.ja.highlights`.

### serigaya-park

- Changed paths: `content.ja.highlights`.

### setagaya-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### shibuya-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### shimonoseki-city

- Changed paths: `descriptionJa`, `content`.

### shin-yokohama-ramen-museum

- Changed paths: `content.ja.highlights`.

### shinagawa-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### shingashi-river

- Changed paths: `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### shinjuku-city

- Changed paths: `reservation`, `reservationJa`.

### shinjuku-gyo-en

- Changed paths: `content.ja.highlights`.

### shinsho-ji

- Changed paths: `content.ja.highlights`.

### shirahama-town

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### shirakami-sanchi

- Changed paths: `descriptionJa`, `content`.

### shirakami-sanchi-aomori

- Changed paths: `descriptionJa`, `content`.

### shirakawa-village

- Changed paths: `descriptionJa`, `content`.

### shiratani-unsuikyo-ravine

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHoursJa`.

### shiretoko-national-park-hokkaido

- Changed paths: `openingHoursMetadata`, `descriptionJa`, `content`.

### shizuoka-city

- Changed paths: `descriptionJa`, `content`.

### shonan-kaigan-park

- Changed paths: `content.ja.highlights`.

### showa-kinen-park

- Changed paths: `content.ja.highlights`.

### soji-ji-yokohama

- Changed paths: `content.ja.highlights`.

### sugamo-jizo-dori

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### suginami-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### sumida-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### sumida-hokusai-museum

- Changed paths: `content.ja.highlights`.

### sumida-river-walk

- Changed paths: `content.ja.highlights`.

### sunamushi-onsen-saraku

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHoursJa`.

### sunshine-aquarium

- Changed paths: `content.ja.highlights`.

### sunshine-city

- Changed paths: `content.ja.highlights`.

### suwa-shrine-tachikawa

- Changed paths: `content.ja.highlights`.

### tachikawa-manga-park

- Changed paths: `content.ja.highlights`.

### taisho-roman-street

- Changed paths: `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservation`, `reservationJa`, `openingHours`, `openingHoursJa`.

### taito-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### takachiho-gorge

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHoursJa`.

### takachiho-town

- Changed paths: `descriptionJa`, `content`.

### takahashi-city

- Changed paths: `descriptionJa`, `content`.

### takahata-fudoson

- Changed paths: `content.ja.highlights`.

### takamatsu-city

- Changed paths: `descriptionJa`, `content`.

### takanawa-gateway-minato

- Changed paths: `reservation`, `businessHours`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### takaoka

- Changed paths: `descriptionJa`, `content`.

### takaosan-yakuoin

- Changed paths: `content.ja.highlights`.

### takato-castle-nagano

- Changed paths: `descriptionJa`, `content`.

### takayama-city

- Changed paths: `descriptionJa`, `content`.

### takeda-castle-ruins-hyogo

- Changed paths: `content.en.highlights`.

### takeda-castle-yamanashi

- Changed paths: `descriptionJa`, `content`.

### takegawara-onsen-beppu

- Changed paths: `content.en.openingHours`, `content.ja.openingHours`, `openingHoursJa`.

### takeo-onsen

- Changed paths: `descriptionJa`, `content`.

### tama-forest-science-garden

- Changed paths: `content.ja.highlights`.

### taro-okamoto-museum-of-art

- Changed paths: `content.ja.highlights`.

### teshima-island-kagawa

- Changed paths: `descriptionJa`, `content`.

### the-museum-of-modern-art-saitama

- Changed paths: `content.ja.highlights`.

### todoroki-ryokuchi

- Changed paths: `content.ja.highlights`.

### toki-messe-tower-niigata

- Changed paths: `descriptionJa`, `content`.

### toki-no-kane

- Changed paths: `content.ja.highlights`.

### tokiwaso-manga-museum

- Changed paths: `content.ja.highlights`.

### tokorozawa-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### tokushima-city

- Changed paths: `descriptionJa`, `content`.

### tokyo-hinohara

- Changed paths: `content.ja.highlights`.

### tokyo-national-museum

- Changed paths: `content.ja.highlights`.

### tokyo-okutama

- Changed paths: `content.ja.highlights`.

### toshima-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### tottori-city

- Changed paths: `descriptionJa`, `content`.

### tottori-sand-dunes

- Changed paths: `descriptionJa`, `content`.

### toyama-alpine

- Changed paths: `descriptionJa`, `content`.

### toyama-city

- Changed paths: `descriptionJa`, `content`.

### toyooka-city

- Changed paths: `openingHoursJa`, `content.en.highlights`.

### toyosu-market

- Changed paths: `content.ja.highlights`.

### toyota-city

- Changed paths: `descriptionJa`, `content`.

### tsujido-seaside-park

- Changed paths: `content.ja.highlights`.

### tsukiji-outer-market

- Changed paths: `content.ja.highlights`.

### tsukuba-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### tsunoshima-bridge-yamaguchi

- Changed paths: `descriptionJa`, `content`.

### tsuruga-castle-fukushima

- Changed paths: `descriptionJa`, `content`.

### tsurugaoka-hachimangu

- Changed paths: `content.ja.highlights`.

### ueda-castle-nagano

- Changed paths: `descriptionJa`, `content`.

### uji-city

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### urayasu-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### ureshino-onsen

- Changed paths: `descriptionJa`, `content`.

### ushiku-daibutsu

- Changed paths: `content.ja.highlights`.

### utsunomiya-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### uwajima-castle

- Changed paths: `descriptionJa`, `content`.

### wajima-morning-market

- Changed paths: `descriptionJa`, `content`.

### wakayama-city

- Changed paths: `notesJa`, `openingHoursJa`, `content.en.highlights`.

### yakushi-ike-park

- Changed paths: `content.ja.highlights`.

### yakushima-town

- Changed paths: `descriptionJa`, `content`.

### yamadera-yamagata

- Changed paths: `descriptionJa`, `content`.

### yamagata-city

- Changed paths: `descriptionJa`, `content`.

### yamanaka-onsen

- Changed paths: `descriptionJa`, `content`.

### yamanashi-nishizawa-valley

- Changed paths: `descriptionJa`, `content`.

### yamanashi-shosenkyo-gorge

- Changed paths: `descriptionJa`, `content`.

### yamashita-park-yokohama

- Changed paths: `content.ja.highlights`.

### yanaka

- Changed paths: `content.ja.highlights`.

### yokohama-chinatown

- Changed paths: `content.ja.highlights`.

### yokohama-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.highlights`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### yokohama-cosmo-world

- Changed paths: `content.ja.highlights`.

### yokohama-landmark-tower-sky-garden

- Changed paths: `content.ja.highlights`.

### yokohama-red-brick-warehouse

- Changed paths: `content.ja.highlights`.

### yokosuka-city

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

### yomiuriland

- Changed paths: `content.ja.highlights`.

### yonago

- Changed paths: `descriptionJa`, `content`.

### yoyogi-park

- Changed paths: `content.ja.highlights`.

### yufu-city

- Changed paths: `descriptionJa`, `content`.

### yugyo-ji

- Changed paths: `content.ja.highlights`.

### yuigahama-beach

- Changed paths: `content.ja.highlights`.

### zao-fox-village-miyagi

- Changed paths: `descriptionJa`, `content`.

### zeniarai-benten

- Changed paths: `content.ja.highlights`.

### zoshigaya-kishimojindo

- Changed paths: `content.ja.highlights`.

### zushi

- Changed paths: `reservation`, `content.en.reservation`, `content.en.openingHours`, `content.ja.reservation`, `content.ja.openingHours`, `reservationJa`, `openingHours`, `openingHoursJa`.

## 65. KAI-576 (1/N) — Upgrade live HTTPS URLs and lock shrunk warning baseline

- Date: 2026-12-20.
- Reason: Upgrade live-verified http:// URL occurrences to https:// and shrink catalog-warnings-baseline.json from 1,599 to 436 warning instances (the 41 provisional not_applicable provenance fills were reverted after review because copied officialWebsite/tourism-portal pages did not establish a no-admission claim).
- Related PR: KAI-576 (1/N) (Local work).
- Canonical SHA-256: `61ee1de10134` → `7479623ba543`.
- Revert: no.

- Source (2026-12-20): [https://amanoiwato-jinja.jp/](https://amanoiwato-jinja.jp/).
- Source (2026-12-20): [https://anamori.jp/](https://anamori.jp/).
- Source (2026-12-20): [https://arakawasizen-koen.com/](https://arakawasizen-koen.com/).
- Source (2026-12-20): [https://asaichi.info/](https://asaichi.info/).
- Source (2026-12-20): [https://chokaitobishima.com/](https://chokaitobishima.com/).
- Source (2026-12-20): [https://dazaifu.org/](https://dazaifu.org/).
- Source (2026-12-20): [https://dive-hiroshima.com/explore/3320/](https://dive-hiroshima.com/explore/3320/).
- Source (2026-12-20): [https://fujiko-museum.com](https://fujiko-museum.com).
- Source (2026-12-20): [https://fukugi-namiki.com/find/fukugi/](https://fukugi-namiki.com/find/fukugi/).
- Source (2026-12-20): [https://goldengai.jp/](https://goldengai.jp/).
- Source (2026-12-20): [https://h.park-miyazaki.jp/](https://h.park-miyazaki.jp/).
- Source (2026-12-20): [https://himeji-machishin.jp/ryokka/kokoen/guidance/index.html](https://himeji-machishin.jp/ryokka/kokoen/guidance/index.html).
- Source (2026-12-20): [https://hpmmuseum.jp/](https://hpmmuseum.jp/).
- Source (2026-12-20): [https://jeans-street.com/](https://jeans-street.com/).
- Source (2026-12-20): [https://kanko-sakai.com/spot/k001/](https://kanko-sakai.com/spot/k001/).
- Source (2026-12-20): [https://kawasakidaishi.com/](https://kawasakidaishi.com/).
- Source (2026-12-20): [https://kumano-kankou.com/](https://kumano-kankou.com/).
- Source (2026-12-20): [https://misasaonsen.jp/](https://misasaonsen.jp/).
- Source (2026-12-20): [https://miyako-guide.net/](https://miyako-guide.net/).
- Source (2026-12-20): [https://miyako-island.net/beach_and_spot/beach_spot_019/](https://miyako-island.net/beach_and_spot/beach_spot_019/).
- Source (2026-12-20): [https://naha-kokusaidori.okinawa/](https://naha-kokusaidori.okinawa/).
- Source (2026-12-20): [https://naminouegu.jp/](https://naminouegu.jp/).
- Source (2026-12-20): [https://ooritoori-ishigaki.com/](https://ooritoori-ishigaki.com/).
- Source (2026-12-20): [https://owasekankou.com/](https://owasekankou.com/).
- Source (2026-12-20): [https://sapporoshi-tokeidai.jp](https://sapporoshi-tokeidai.jp).
- Source (2026-12-20): [https://sapporoshi-tokeidai.jp/inspect/guide.php](https://sapporoshi-tokeidai.jp/inspect/guide.php).
- Source (2026-12-20): [https://shinjuku-omoide.com/](https://shinjuku-omoide.com/).
- Source (2026-12-20): [https://shirahigejinja.com/](https://shirahigejinja.com/).
- Source (2026-12-20): [https://sobokatamuki-br-council.org/](https://sobokatamuki-br-council.org/).
- Source (2026-12-20): [https://spa-u.net/](https://spa-u.net/).
- Source (2026-12-20): [https://visitshirakami.com/](https://visitshirakami.com/).
- Source (2026-12-20): [https://wakayamajo.jp/](https://wakayamajo.jp/).
- Source (2026-12-20): [https://www.arita.jp/](https://www.arita.jp/).
- Source (2026-12-20): [https://www.art-museum.city.nagoya.jp/](https://www.art-museum.city.nagoya.jp/).
- Source (2026-12-20): [https://www.asocity-kanko.jp/](https://www.asocity-kanko.jp/).
- Source (2026-12-20): [https://www.asocity-kanko.jp/spot/daikanbou/](https://www.asocity-kanko.jp/spot/daikanbou/).
- Source (2026-12-20): [https://www.chiba-muse.or.jp/MURA/](https://www.chiba-muse.or.jp/MURA/).
- Source (2026-12-20): [https://www.city.chiba.jp/kyodo/annai/riyo.html](https://www.city.chiba.jp/kyodo/annai/riyo.html).
- Source (2026-12-20): [https://www.city.chiba.jp/kyoiku/shogaigakushu/bunkazai/kyodo/kyodo_top.html](https://www.city.chiba.jp/kyoiku/shogaigakushu/bunkazai/kyodo/kyodo_top.html).
- Source (2026-12-20): [https://www.city.kobe.lg.jp/](https://www.city.kobe.lg.jp/).
- Source (2026-12-20): [https://www.city.sendai.jp/museum/index.html](https://www.city.sendai.jp/museum/index.html).
- Source (2026-12-20): [https://www.dokyoi.pref.hokkaido.lg.jp/hk/knb/](https://www.dokyoi.pref.hokkaido.lg.jp/hk/knb/).
- Source (2026-12-20): [https://www.engakuji.or.jp](https://www.engakuji.or.jp).
- Source (2026-12-20): [https://www.furusatosinkou.co.jp/sato/](https://www.furusatosinkou.co.jp/sato/).
- Source (2026-12-20): [https://www.hakatamachiya.com/](https://www.hakatamachiya.com/).
- Source (2026-12-20): [https://www.iwayabetto.com/](https://www.iwayabetto.com/).
- Source (2026-12-20): [https://www.kagahakusan.jp/](https://www.kagahakusan.jp/).
- Source (2026-12-20): [https://www.kahaku.go.jp/](https://www.kahaku.go.jp/).
- Source (2026-12-20): [https://www.kamakura-komachi.com/](https://www.kamakura-komachi.com/).
- Source (2026-12-20): [https://www.kanagawa-park.or.jp/tujidou/](https://www.kanagawa-park.or.jp/tujidou/).
- Source (2026-12-20): [https://www.katori-jingu.or.jp/](https://www.katori-jingu.or.jp/).
- Source (2026-12-20): [https://www.kitokitohimi.com/](https://www.kitokitohimi.com/).
- Source (2026-12-20): [https://www.kunio-kobayashi.com/](https://www.kunio-kobayashi.com/).
- Source (2026-12-20): [https://www.kurayoshi-kankou.jp/](https://www.kurayoshi-kankou.jp/).
- Source (2026-12-20): [https://www.kyohaku.go.jp/](https://www.kyohaku.go.jp/).
- Source (2026-12-20): [https://www.kyoto-nishiki.or.jp/](https://www.kyoto-nishiki.or.jp/).
- Source (2026-12-20): [https://www.kyotomm.com/](https://www.kyotomm.com/).
- Source (2026-12-20): [https://www.lazona-kawasaki.com](https://www.lazona-kawasaki.com).
- Source (2026-12-20): [https://www.marinepal-yobuko.co.jp/](https://www.marinepal-yobuko.co.jp/).
- Source (2026-12-20): [https://www.miraikan.jst.go.jp/index.html](https://www.miraikan.jst.go.jp/index.html).
- Source (2026-12-20): [https://www.miyazaki-city.tourism.or.jp/spot/10137](https://www.miyazaki-city.tourism.or.jp/spot/10137).
- Source (2026-12-20): [https://www.nakasukankou.com/](https://www.nakasukankou.com/).
- Source (2026-12-20): [https://www.nanzen.net/keidai_nanzenin.html](https://www.nanzen.net/keidai_nanzenin.html).
- Source (2026-12-20): [https://www.nasukogen.org/](https://www.nasukogen.org/).
- Source (2026-12-20): [https://www.ncsm.city.nagoya.jp/](https://www.ncsm.city.nagoya.jp/).
- Source (2026-12-20): [https://www.nemuro-kankou.com/](https://www.nemuro-kankou.com/).
- Source (2026-12-20): [https://www.nmao.go.jp](https://www.nmao.go.jp).
- Source (2026-12-20): [https://www.oki-geopark.jp/](https://www.oki-geopark.jp/).
- Source (2026-12-20): [https://www.okinawastory.jp/spot/1089](https://www.okinawastory.jp/spot/1089).
- Source (2026-12-20): [https://www.pref.chiba.lg.jp/kouen/toshikouen/guidemap/makuhari.html](https://www.pref.chiba.lg.jp/kouen/toshikouen/guidemap/makuhari.html).
- Source (2026-12-20): [https://www.pref.kanagawa.jp/docs/f4y/02yama/about_tanzawa.html](https://www.pref.kanagawa.jp/docs/f4y/02yama/about_tanzawa.html).
- Source (2026-12-20): [https://www.sasebo99.com/spot/273](https://www.sasebo99.com/spot/273).
- Source (2026-12-20): [https://www.shirakami-visitor.jp/aomoris-nature-parks/park/shimokita/index.html](https://www.shirakami-visitor.jp/aomoris-nature-parks/park/shimokita/index.html).
- Source (2026-12-20): [https://www.shirakami-visitor.jp/aomoris-nature-parks/park/tsugaru/index.html](https://www.shirakami-visitor.jp/aomoris-nature-parks/park/tsugaru/index.html).
- Source (2026-12-20): [https://www.shosha.or.jp/](https://www.shosha.or.jp/).
- Source (2026-12-20): [https://www.shosha.or.jp/press.cgi?press_id=260218_1771922553](https://www.shosha.or.jp/press.cgi?press_id=260218_1771922553).
- Source (2026-12-20): [https://www.takaragawa.com/](https://www.takaragawa.com/).
- Source (2026-12-20): [https://www.takeo-kk.net/](https://www.takeo-kk.net/).
- Source (2026-12-20): [https://www.tb-kumano.jp/](https://www.tb-kumano.jp/).
- Source (2026-12-20): [https://www.todaiji.or.jp/](https://www.todaiji.or.jp/).
- Source (2026-12-20): [https://www.tokyostationcity.com/](https://www.tokyostationcity.com/).
- Source (2026-12-20): [https://www.yonago-navi.jp/](https://www.yonago-navi.jp/).
- Source (2026-12-20): [https://yaeyama.or.jp/](https://yaeyama.or.jp/).
- Source (2026-12-20): [https://yufuin.gr.jp/](https://yufuin.gr.jp/).
- Source (2026-12-20): [https://zao-fox-village.com/](https://zao-fox-village.com/).

### anamori-inari-shrine

- Changed paths: `openingHoursMetadata.sourceUrl`, `officialWebsite`, `admission.sourceUrls`.

### arakawa-nature-park

- Changed paths: `openingHoursMetadata.sourceUrl`, `officialWebsite`, `admission.sourceUrls`.

### boso-no-mura

- Changed paths: `officialWebsite`.

### chiba-city-folk-museum

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### engakuji

- Changed paths: `officialWebsite`, `openingHoursMetadata.sourceUrl`.

### engyo-ji-mount-shosha

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### fujiko-f-fujio-museum

- Changed paths: `officialWebsite`.

### golden-gai

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### hakata-machiya-folk-museum

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### hiroshima-peace-memorial-park

- Changed paths: `admission.sourceUrls`.

### hokkaido-museum-of-modern-art

- Changed paths: `officialWebsite`.

### katori-jingu

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### kawasaki-daishi

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### kitakata-kura-district

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### kitano-ijinkan

- Changed paths: `admission.sourceUrls`.

### kojima-denim-street

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### koko-en-garden

- Changed paths: `openingHoursMetadata.sourceUrl`.

### komachi-street

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### kyoto-international-manga-museum

- Changed paths: `officialWebsite`.

### kyoto-national-museum

- Changed paths: `officialWebsite`.

### lazona-kawasaki-plaza

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### makuhari-seaside-park

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### miraikan

- Changed paths: `officialWebsite`.

### nagoya-city-art-museum

- Changed paths: `officialWebsite`.

### nagoya-city-science-museum

- Changed paths: `officialWebsite`.

### nakasu

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### nanzen-ji

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### nara-park-todaiji

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### national-museum-of-nature-and-science

- Changed paths: `officialWebsite`.

### nemuro-peninsula-chashi-sites

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### nishiki-market

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### omoide-yokocho

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### sapporo-clock-tower

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### sendai-city-museum

- Changed paths: `officialWebsite`.

### shimokita-hanto

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### shirahige-shrine-lake-biwa

- Changed paths: `officialWebsite`.

### shunkaen-bonsai-museum

- Changed paths: `openingHoursMetadata.sourceUrl`, `officialWebsite`, `admission.sourceUrls`.

### sobo-katamuki

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### takaragawa-onsen

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### takkoku-no-iwa

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### tanzawa-oyama

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### the-national-museum-of-art-osaka

- Changed paths: `officialWebsite`.

### tsugaru

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### tsujido-seaside-park

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

### wakayama-castle

- Changed paths: `officialWebsite`, `openingHoursMetadata.sourceUrl`.

### zao-fox-village-miyagi

- Changed paths: `officialWebsite`, `admission.sourceUrls`.

## 66. KAI-576 (2/N) — Add verified Japanese Wikipedia identities (batch 1/6)

- Date: 2026-12-20.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 15 places whose Japanese name matches a Japanese Wikipedia article title and whose article coordinates are within 25 km of the catalogue coordinates.
- Related PR: KAI-576 (2/N) (Local work).
- Canonical SHA-256: `7479623ba543` → `0c91b43988e3`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/アメリカ村](https://ja.wikipedia.org/wiki/アメリカ村).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/ギャラクシティ](https://ja.wikipedia.org/wiki/ギャラクシティ).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/万博記念公園](https://ja.wikipedia.org/wiki/万博記念公園).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/下呂温泉](https://ja.wikipedia.org/wiki/下呂温泉).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/備中松山城](https://ja.wikipedia.org/wiki/備中松山城).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/別府市](https://ja.wikipedia.org/wiki/別府市).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/千葉ポートパーク](https://ja.wikipedia.org/wiki/千葉ポートパーク).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/土合駅](https://ja.wikipedia.org/wiki/土合駅).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/大樹寺](https://ja.wikipedia.org/wiki/大樹寺).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/太宰府市](https://ja.wikipedia.org/wiki/太宰府市).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/安土城](https://ja.wikipedia.org/wiki/安土城).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/富士宮市](https://ja.wikipedia.org/wiki/富士宮市).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/富士急ハイランド](https://ja.wikipedia.org/wiki/富士急ハイランド).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/富士河口湖町](https://ja.wikipedia.org/wiki/富士河口湖町).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/富良野市](https://ja.wikipedia.org/wiki/富良野市).

### america-mura

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### azuchi-castle

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### beppu-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### bitchu-matsuyama-castle

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### chiba-port-park

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### daijuji-temple

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### dazaifu-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### doai-station

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### expo-70-commemorative-park

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### fuji-q-highland

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### fujikawaguchiko-town

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### fujinomiya-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### furano-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### galaxcity

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### gero-onsen

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 67. KAI-576 (3/N) — Add verified Japanese Wikipedia identities (batch 2/6)

- Date: 2026-12-20.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 15 places whose Japanese name matches a Japanese Wikipedia article title and whose article coordinates are within 25 km of the catalogue coordinates.
- Related PR: KAI-576 (3/N) (Local work).
- Canonical SHA-256: `0c91b43988e3` → `1c1f92c924fd`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%84%E3%81%8A%E3%83%AF%E3%83%BC%E3%83%AB%E3%83%89%E3%81%8B%E3%81%94%E3%81%97%E3%81%BE%E6%B0%B4%E6%97%8F%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%81%84%E3%81%8A%E3%83%AF%E3%83%BC%E3%83%AB%E3%83%89%E3%81%8B%E3%81%94%E3%81%97%E3%81%BE%E6%B0%B4%E6%97%8F%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%A3%E3%81%BD%E3%82%8D%E7%BE%8A%E3%83%B6%E4%B8%98%E5%B1%95%E6%9C%9B%E5%8F%B0](https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%A3%E3%81%BD%E3%82%8D%E7%BE%8A%E3%83%B6%E4%B8%98%E5%B1%95%E6%9C%9B%E5%8F%B0).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%B2%E3%82%89%E3%81%8B%E3%81%9F%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E3%81%B2%E3%82%89%E3%81%8B%E3%81%9F%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%B2%E3%82%8D%E3%81%97%E3%81%BE%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%81%B2%E3%82%8D%E3%81%97%E3%81%BE%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%83%E3%82%BA%E3%83%97%E3%83%A9%E3%82%B6%E5%A4%A7%E9%98%AA](https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%83%E3%82%BA%E3%83%97%E3%83%A9%E3%82%B6%E5%A4%A7%E9%98%AA).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E6%9D%B1%E5%B8%82](https://ja.wikipedia.org/wiki/%E4%BC%8A%E6%9D%B1%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E8%B1%86%E5%8D%8A%E5%B3%B6](https://ja.wikipedia.org/wiki/%E4%BC%8A%E8%B1%86%E5%8D%8A%E5%B3%B6).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%87%BA%E9%9B%B2%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%87%BA%E9%9B%B2%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%87%BD%E9%A4%A8%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%87%BD%E9%A4%A8%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8C%97%E5%90%91%E8%A6%B3%E9%9F%B3](https://ja.wikipedia.org/wiki/%E5%8C%97%E5%90%91%E8%A6%B3%E9%9F%B3).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8C%97%E6%B5%B7%E9%81%93%E7%A5%9E%E5%AE%AE](https://ja.wikipedia.org/wiki/%E5%8C%97%E6%B5%B7%E9%81%93%E7%A5%9E%E5%AE%AE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%92%B8%E5%AE%9C%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%92%B8%E5%AE%9C%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%9C%B0%E7%8D%84%E8%B0%B7%E9%87%8E%E7%8C%BF%E5%85%AC%E8%8B%91](https://ja.wikipedia.org/wiki/%E5%9C%B0%E7%8D%84%E8%B0%B7%E9%87%8E%E7%8C%BF%E5%85%AC%E8%8B%91).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A0%80%E5%88%87%E8%8F%96%E8%92%B2%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A0%80%E5%88%87%E8%8F%96%E8%92%B2%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AF%82%E5%85%89%E9%99%A2](https://ja.wikipedia.org/wiki/%E5%AF%82%E5%85%89%E9%99%A2).

### hakodate-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hirakata-park

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hiroshima-museum-art

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hitsujigaoka-observation-hill

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hokkaido-jingu

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### horikiri-irish-garden

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### ito-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### izu

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### izumo-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### jakko-in-ohara

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### jigokudani-monkey-park

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kagoshima-city-aquarium

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kangien-academy

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kids-plaza-osaka

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kitamuki-kannon

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 68. KAI-576 (4/N) — Add verified Japanese Wikipedia identities (batch 3/6)

- Date: 2026-12-20.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 15 places whose Japanese name matches a Japanese Wikipedia article title and whose article coordinates are within 25 km of the catalogue coordinates.
- Related PR: KAI-576 (4/N) (Local work).
- Canonical SHA-256: `1c1f92c924fd` → `40f64fee2929`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%A2%E3%82%A8%E3%83%AC%E6%B2%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%83%A2%E3%82%A8%E3%83%AC%E6%B2%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%87%E5%BA%A7%E6%B8%A9%E6%B3%89](https://ja.wikipedia.org/wiki/%E4%B8%87%E5%BA%A7%E6%B8%A9%E6%B3%89).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%89%E4%BF%9D%E3%81%AE%E6%9D%BE%E5%8E%9F](https://ja.wikipedia.org/wiki/%E4%B8%89%E4%BF%9D%E3%81%AE%E6%9D%BE%E5%8E%9F).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%89%E6%9C%9D%E6%B8%A9%E6%B3%89](https://ja.wikipedia.org/wiki/%E4%B8%89%E6%9C%9D%E6%B8%A9%E6%B3%89).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%B8%E4%BA%80%E5%9F%8E](https://ja.wikipedia.org/wiki/%E4%B8%B8%E4%BA%80%E5%9F%8E).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B9%85%E8%83%BD%E5%B1%B1%E6%9D%B1%E7%85%A7%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%B9%85%E8%83%BD%E5%B1%B1%E6%9D%B1%E7%85%A7%E5%AE%AE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%80%89%E6%95%B7%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%80%89%E6%95%B7%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%89%A3%E5%B1%B1](https://ja.wikipedia.org/wiki/%E5%89%A3%E5%B1%B1).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8D%81%E5%92%8C%E7%94%B0%E6%B9%96](https://ja.wikipedia.org/wiki/%E5%8D%81%E5%92%8C%E7%94%B0%E6%B9%96).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8E%B3%E5%B3%B6%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%8E%B3%E5%B3%B6%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%9F%8E%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%9F%8E%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%B0%8F%E5%80%89%E5%9F%8E](https://ja.wikipedia.org/wiki/%E5%B0%8F%E5%80%89%E5%9F%8E).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%B0%8F%E7%9F%B3%E5%B7%9D%E5%BE%8C%E6%A5%BD%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%B0%8F%E7%9F%B3%E5%B7%9D%E5%BE%8C%E6%A5%BD%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/21%E4%B8%96%E7%B4%80%E3%81%AE%E6%A3%AE%E3%81%A8%E5%BA%83%E5%A0%B4](https://ja.wikipedia.org/wiki/21%E4%B8%96%E7%B4%80%E3%81%AE%E6%A3%AE%E3%81%A8%E5%BA%83%E5%A0%B4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/MOA%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/MOA%E7%BE%8E%E8%A1%93%E9%A4%A8).

### koishikawa-korakuen

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kokura-castle

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kunozan-toshogu-shrine

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kurashiki-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### lake-towada-aomori

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### manza-onsen

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### marugame-castle

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### matsudo-21st-century-forest-and-square

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### meijo-park

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### miho-no-matsubara

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### misasa-onsen

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### miyajima-itsukushima

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### moa-museum-of-art

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### moerenuma-park

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### mount-tsurugi-miyoshi

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 69. KAI-576 (5/N) — Add verified Japanese Wikipedia identities (batch 4/6)

- Date: 2026-12-20.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 15 places whose Japanese name matches a Japanese Wikipedia article title and whose article coordinates are within 25 km of the catalogue coordinates.
- Related PR: KAI-576 (5/N) (Local work).
- Canonical SHA-256: `40f64fee2929` → `243c69e896cc`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%8B%E3%82%BB%E3%82%B3%E7%94%BA](https://ja.wikipedia.org/wiki/%E3%83%8B%E3%82%BB%E3%82%B3%E7%94%BA).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%8E%E3%83%AA%E3%82%BF%E3%82%B1%E3%81%AE%E6%A3%AE](https://ja.wikipedia.org/wiki/%E3%83%8E%E3%83%AA%E3%82%BF%E3%82%B1%E3%81%AE%E6%A3%AE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B6%E5%B7%9D%E5%B4%8E%E3%82%B7%E3%83%B3%E3%83%95%E3%82%A9%E3%83%8B%E3%83%BC%E3%83%9B%E3%83%BC%E3%83%AB](https://ja.wikipedia.org/wiki/%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B6%E5%B7%9D%E5%B4%8E%E3%82%B7%E3%83%B3%E3%83%95%E3%82%A9%E3%83%8B%E3%83%BC%E3%83%9B%E3%83%BC%E3%83%AB).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E5%B1%B1%E7%AB%B6%E9%A6%AC%E5%A0%B4](https://ja.wikipedia.org/wiki/%E4%B8%AD%E5%B1%B1%E7%AB%B6%E9%A6%AC%E5%A0%B4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B9%B3%E9%A0%AD%E6%B8%A9%E6%B3%89%E9%83%B7](https://ja.wikipedia.org/wiki/%E4%B9%B3%E9%A0%AD%E6%B8%A9%E6%B3%89%E9%83%B7).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%85%AD%E7%94%B2%E5%B1%B1](https://ja.wikipedia.org/wiki/%E5%85%AD%E7%94%B2%E5%B1%B1).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%88%A5%E6%89%80%E6%B8%A9%E6%B3%89](https://ja.wikipedia.org/wiki/%E5%88%A5%E6%89%80%E6%B8%A9%E6%B3%89).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8D%97%E5%AE%97%E5%AF%BA](https://ja.wikipedia.org/wiki/%E5%8D%97%E5%AE%97%E5%AF%BA).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%9B%BD%E7%AB%8B%E6%AD%B4%E5%8F%B2%E6%B0%91%E4%BF%97%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%9B%BD%E7%AB%8B%E6%AD%B4%E5%8F%B2%E6%B0%91%E4%BF%97%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%80%89%E5%B1%B1%E3%82%B8%E3%83%A3%E3%83%B3%E3%83%97%E7%AB%B6%E6%8A%80%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%80%89%E5%B1%B1%E3%82%B8%E3%83%A3%E3%83%B3%E3%83%97%E7%AB%B6%E6%8A%80%E5%A0%B4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E8%B2%9D%E5%A1%9A](https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E8%B2%9D%E5%A1%9A).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%80%9A%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%80%9A%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%B0%BE%E9%81%93%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%B0%BE%E9%81%93%E5%B8%82).

### mt-rokko-kobe

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### muza-kawasaki-symphony-hall

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nagano-bessho-onsen

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nagoya-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nagoya-city-science-museum

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nakayama-racecourse

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nanshuji-temple

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### national-museum-japanese-history-sakura

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### niseko-town

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### noritake-garden

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nyuto-onsen-akita

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### odori-park

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### okurayama-ski-jump-stadium-and-sapporo-winter-sports-museum

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### omori-shell-mounds

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### onomichi-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 70. KAI-576 (6/N) — Add verified Japanese Wikipedia identities (batch 5/6)

- Date: 2026-12-20.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 15 places whose Japanese name matches a Japanese Wikipedia article title and whose article coordinates are within 25 km of the catalogue coordinates.
- Related PR: KAI-576 (6/N) (Local work).
- Canonical SHA-256: `243c69e896cc` → `bda800c523d0`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%8C%E3%81%BF%E6%B9%96MORI_MORI](https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%8C%E3%81%BF%E6%B9%96MORI_MORI).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%A3%E3%81%BD%E3%82%8D%E3%83%86%E3%83%AC%E3%83%93%E5%A1%94](https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%A3%E3%81%BD%E3%82%8D%E3%83%86%E3%83%AC%E3%83%93%E5%A1%94).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%9B%E3%82%93%E3%81%A0%E3%81%84%E3%83%A1%E3%83%87%E3%82%A3%E3%82%A2%E3%83%86%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E3%81%9B%E3%82%93%E3%81%A0%E3%81%84%E3%83%A1%E3%83%87%E3%82%A3%E3%82%A2%E3%83%86%E3%83%BC%E3%82%AF).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%89%E5%86%85%E4%B8%B8%E5%B1%B1%E9%81%BA%E8%B7%A1](https://ja.wikipedia.org/wiki/%E4%B8%89%E5%86%85%E4%B8%B8%E5%B1%B1%E9%81%BA%E8%B7%A1).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%89%E5%8D%83%E9%99%A2](https://ja.wikipedia.org/wiki/%E4%B8%89%E5%8D%83%E9%99%A2).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%89%E6%BA%AA%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%89%E6%BA%AA%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%8B%E9%96%A2%E5%B8%82](https://ja.wikipedia.org/wiki/%E4%B8%8B%E9%96%A2%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BB%99%E5%8F%B0%E5%B8%82%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%BB%99%E5%8F%B0%E5%B8%82%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%85%AD%E7%BE%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%85%AD%E7%BE%A9%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E6%B8%AF%E6%B0%B4%E6%97%8F%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E6%B8%AF%E6%B0%B4%E6%97%8F%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%A1%9A%E5%9B%BD%E9%9A%9B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%A1%9A%E5%9B%BD%E9%9A%9B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E5%B8%82%E4%B8%AD%E5%A4%AE%E5%85%AC%E4%BC%9A%E5%A0%82](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E5%B8%82%E4%B8%AD%E5%A4%AE%E5%85%AC%E4%BC%9A%E5%A0%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E6%AD%B4%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%B0%8F%E6%A8%BD%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%B0%8F%E6%A8%BD%E5%B8%82).

### osaka-central-public-hall

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### osaka-museum-of-history

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### otaru-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### otsuka-museum-of-art-naruto

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### port-of-nagoya-public-aquarium

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### rikugien-gardens

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sagamiko-resort-mori-mori

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sankeien-garden

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sannai-maruyama-jomon-aomori

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sanzen-in-ohara

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sapporo-tv-tower

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sendai-city-museum

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sendai-mediatheque

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### setagaya-art-museum

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### shimonoseki-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 71. KAI-576 (7/N) — Add verified Japanese Wikipedia identities (batch 6/6)

- Date: 2026-12-20.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 15 places whose Japanese name matches a Japanese Wikipedia article title and whose article coordinates are within 25 km of the catalogue coordinates.
- Related PR: KAI-576 (7/N) (Local work).
- Canonical SHA-256: `bda800c523d0` → `f109286613bd`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%97%E3%81%AA%E3%81%8C%E3%82%8F%E6%B0%B4%E6%97%8F%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%81%97%E3%81%AA%E3%81%8C%E3%82%8F%E6%B0%B4%E6%97%8F%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%82%8F%E3%81%9F%E3%82%89%E3%81%9B%E6%B8%93%E8%B0%B7%E9%90%B5%E9%81%93](https://ja.wikipedia.org/wiki/%E3%82%8F%E3%81%9F%E3%82%89%E3%81%9B%E6%B8%93%E8%B0%B7%E9%90%B5%E9%81%93).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%88%E3%83%A8%E3%82%BF%E7%94%A3%E6%A5%AD%E6%8A%80%E8%A1%93%E8%A8%98%E5%BF%B5%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%83%88%E3%83%A8%E3%82%BF%E7%94%A3%E6%A5%AD%E6%8A%80%E8%A1%93%E8%A8%98%E5%BF%B5%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BD%8F%E5%90%89%E5%A4%A7%E7%A4%BE](https://ja.wikipedia.org/wiki/%E4%BD%8F%E5%90%89%E5%A4%A7%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BF%AE%E5%96%84%E5%AF%BA%E6%B8%A9%E6%B3%89](https://ja.wikipedia.org/wiki/%E4%BF%AE%E5%96%84%E5%AF%BA%E6%B8%A9%E6%B3%89).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%85%AB%E5%9D%82%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%85%AB%E5%9D%82%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%93%B2%E5%AD%A6%E5%A0%82%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%93%B2%E5%AD%A6%E5%A0%82%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%96%84%E5%85%89%E5%AF%BA](https://ja.wikipedia.org/wiki/%E5%96%84%E5%85%89%E5%AF%BA).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%96%84%E7%A6%8F%E5%AF%BA%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%96%84%E7%A6%8F%E5%AF%BA%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%9A%E8%B3%80%E5%A4%A7%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%A4%9A%E8%B3%80%E5%A4%A7%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A2%E8%A6%8B%E3%83%B6%E5%B4%8E%E5%8B%95%E7%89%A9%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A2%E8%A6%8B%E3%83%B6%E5%B4%8E%E5%8B%95%E7%89%A9%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A9%E9%BE%8D%E5%AF%BA](https://ja.wikipedia.org/wiki/%E5%A4%A9%E9%BE%8D%E5%AF%BA).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%87%E5%92%8C%E5%B3%B6%E5%9F%8E](https://ja.wikipedia.org/wiki/%E5%AE%87%E5%92%8C%E5%B3%B6%E5%9F%8E).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%87%E5%92%8C%E5%B3%B6%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%AE%87%E5%92%8C%E5%B3%B6%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E4%BA%8C%E8%8D%92%E5%B1%B1%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E4%BA%8C%E8%8D%92%E5%B1%B1%E7%A5%9E%E7%A4%BE).

### shinagawa-aquarium

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### shuzenji-onsen

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sumiyoshi-taisha

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### taga-taisha

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### tenryu-ji-kyoto

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### tetsugakudo-park

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### toyota-commemorative-museum-of-industry-and-technology

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### utsunomiya-futaarayama-shrine

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### uwajima-castle

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### uwajima-city

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### watarase-keikoku-railway

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### yasaka-shrine

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### yumemigasaki-zoological-park

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### zenkoji-temple

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### zenpukuji-park

- Changed paths: `wikipediaTitle`, `wikipediaLanguage`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 72. KAI-576 (8/N) — Add verified opening-hours metadata (batch 1/2)

- Date: 2026-12-20.
- Reason: Add openingHoursMetadata (sourceUrl + verifiedAt 2026-12-20) to 2 non-hub records whose existing opening hours exactly match the official page.
- Related PR: KAI-576 (8/N) (Local work).
- Canonical SHA-256: `f109286613bd` → `a0b2f2560c82`.
- Revert: no.

- Source (2026-12-20): [https://naruto-tourism.jp/en/spot/15466](https://naruto-tourism.jp/en/spot/15466).
- Source (2026-12-20): [https://www.biwako-visitors.jp/spot/detail/91/](https://www.biwako-visitors.jp/spot/detail/91/).

### ryozen-ji-naruto

- Changed paths: `openingHoursMetadata`.

### ukimido-mangetsu-ji

- Changed paths: `openingHoursMetadata`.

## 73. KAI-576 (9/N) — Add verified opening-hours metadata (batch 2/2)

- Date: 2026-12-20.
- Reason: Add openingHoursMetadata (sourceUrl + verifiedAt 2026-12-20) to 2 non-hub records whose existing opening hours exactly match the official page.
- Related PR: KAI-576 (9/N) (Local work).
- Canonical SHA-256: `a0b2f2560c82` → `c7e4d4240814`.
- Revert: no.

- Source (2026-12-20): [https://daisho-in.com/](https://daisho-in.com/).
- Source (2026-12-20): [https://raikyuji.com/](https://raikyuji.com/).

### daisho-in

- Changed paths: `openingHoursMetadata`.

### raikyuji-temple

- Changed paths: `openingHoursMetadata`.

## 74. KAI-576 (10/N) — Re-verify open-ended variable admission prices

- Date: 2026-12-20.
- Reason: Re-verify the four variable_price admission records with open_ended costs against their official pages on 2026-12-20 and refresh checkedAt; all four still lack a published upper bound.
- Related PR: KAI-576 (10/N) (Local work).
- Canonical SHA-256: `c7e4d4240814` → `6c250a8eff42`.
- Revert: no.

- Source (2026-12-20): [https://mishima-skywalk.jp/guide/](https://mishima-skywalk.jp/guide/).
- Source (2026-12-20): [https://www.kobeherb.com/infomation/hours_fare/](https://www.kobeherb.com/infomation/hours_fare/).
- Source (2026-12-20): [https://www.makino.or.jp/multilingual/?lang=en](https://www.makino.or.jp/multilingual/?lang=en).
- Source (2026-12-20): [https://www.onomichi-museum.jp/guide/ticket.html](https://www.onomichi-museum.jp/guide/ticket.html).

### makino-botanical-garden

- Changed paths: `admission.basis`, `admission.checkedAt`.

### mishima-skywalk

- Changed paths: `admission.basis`, `admission.checkedAt`.

### nunobiki-herb-gardens

- Changed paths: `admission.basis`, `admission.checkedAt`.

### onomichi-city-museum-art

- Changed paths: `admission.basis`, `admission.checkedAt`.

## 75. KAI-576 (12/N) — Assign missing destination roles (40 poi, 11 standalone)

- Date: 2026-12-22.
- Reason: Assign explicit valid roles to all 51 records missing role: 11 multi-venue districts/areas/complexes without area-like kind (akasaka-minato, akihabara-chiyoda, akiu-onsen-miyagi, asakusa-taito, ginza-urban, hakkeijima, ikebukuro-toshima, kakunodate-samurai-district-akita, matsushima-bay, takanawa-gateway-minato, utsunomiya-oya) receive role=standalone so they keep area-level detail/cost behavior without changing WeekendAreaPolicy, and 40 sights (including miyajima-itsukushima, which retains parentDestinationId=hatsukaichi-city) receive role=poi. Clears all 30 MISSING_ROLE warnings (catalog-warnings-baseline 436 -> 406).
- Related PR: [KAI-576 (12/N)](https://github.com/anee5h/trip-planner/pull/846) (Local work).
- Canonical SHA-256: `6c250a8eff42` → `38c3e5a98d3d`.
- Revert: no.

- Source (2026-12-22): [https://www.japan.travel/en/us/](https://www.japan.travel/en/us/).

### akasaka-minato

- Changed paths: `role`.

### akihabara-chiyoda

- Changed paths: `role`.

### akiu-onsen-miyagi

- Changed paths: `role`.

### akiyoshido-cave-yamaguchi

- Changed paths: `role`.

### arakurayama-sengen-park-yamanashi

- Changed paths: `role`.

### art-tower-mito

- Changed paths: `role`.

### asakusa-taito

- Changed paths: `role`.

### ashikaga-flower-park-tochigi

- Changed paths: `role`.

### disneyland

- Changed paths: `role`.

### disneysea

- Changed paths: `role`.

### dogo-onsen-ehime

- Changed paths: `role`.

### edo-castle-tokyo

- Changed paths: `role`.

### gifu-castle-gifu

- Changed paths: `role`.

### ginza-urban

- Changed paths: `role`.

### hakkeijima

- Changed paths: `role`.

### hakodate-night-view

- Changed paths: `role`.

### harry-potter-studio

- Changed paths: `role`.

### higashiyama-sky-tower-nagoya

- Changed paths: `role`.

### hirosaki-castle

- Changed paths: `role`.

### hiroshima-peace-memorial

- Changed paths: `role`.

### ikebukuro-toshima

- Changed paths: `role`.

### imperial-palace-chiyoda

- Changed paths: `role`.

### kakunodate-samurai-district-akita

- Changed paths: `role`.

### kegon-falls-nikko

- Changed paths: `role`.

### kintai-bridge-yamaguchi

- Changed paths: `role`.

### kochi-castle

- Changed paths: `role`.

### korakuen-okayama

- Changed paths: `role`.

### lake-tazawa-akita

- Changed paths: `role`.

### marugame-castle

- Changed paths: `role`.

### matsue-castle

- Changed paths: `role`.

### matsushima-bay

- Changed paths: `role`.

### matsuyama-castle-ehime

- Changed paths: `role`.

### mito-castle-ibaraki

- Changed paths: `role`.

### miyajima-itsukushima

- Changed paths: `role`.

### nagoya-port-tower

- Changed paths: `role`.

### national-museum-western-art-tokyo

- Changed paths: `role`.

### nebuta-museum-wa-rasse-aomori

- Changed paths: `role`.

### roppongi-hills-tokyo-city-view

- Changed paths: `role`.

### sannai-maruyama-jomon-aomori

- Changed paths: `role`.

### shibuya-sky-shibuya

- Changed paths: `role`.

### sunshine-60-observatory-ikebukuro

- Changed paths: `role`.

### takanawa-gateway-minato

- Changed paths: `role`.

### teamlab-planets

- Changed paths: `role`.

### toki-messe-tower-niigata

- Changed paths: `role`.

### tokyo-metropolitan-government-building-shinjuku

- Changed paths: `role`.

### tokyo-skytree-sumida

- Changed paths: `role`.

### tokyo-tower-minato

- Changed paths: `role`.

### tsuruga-castle-fukushima

- Changed paths: `role`.

### utsunomiya-oya

- Changed paths: `role`.

### yokohama-landmark-tower-sky-garden

- Changed paths: `role`.

### yokohama-marine-tower

- Changed paths: `role`.

## 76. KAI-576 (13/N) — Normalise 107 legacy destination roles (98 poi, 9 standalone)

- Date: 2026-12-22.
- Reason: Normalise all 107 legacy role=destination records to valid union roles (98 poi, 9 standalone), assigning kishi-station-tama-cat to poi so its local-transport estimate stays walkable with zero budget golden drift. Clears all 107 OFF_UNION_ROLE warnings (catalog-warnings-baseline 406 -> 299).
- Related PR: [KAI-576 (13/N)](https://github.com/anee5h/trip-planner/pull/847) (Local work).
- Canonical SHA-256: `38c3e5a98d3d` → `9b7dac0ad371`.
- Revert: no.

- Source (2026-12-22): [https://www.japan.travel/en/us/](https://www.japan.travel/en/us/).

### abeno-harukas-300-osaka

- Changed paths: `role`.

### amanohashidate-kyoto

- Changed paths: `role`.

### arima-onsen

- Changed paths: `role`.

### asuka-fujiwara-nara

- Changed paths: `role`.

### byodoin-temple

- Changed paths: `role`.

### chogosonshi-ji-temple

- Changed paths: `role`.

### churaumi-aquarium-motobu

- Changed paths: `role`.

### cupnoodles-museum-osaka-ikeda

- Changed paths: `role`.

### danjo-garan-koyasan

- Changed paths: `role`.

### dotonbori

- Changed paths: `role`.

### engyo-ji-mount-shosha

- Changed paths: `role`.

### enryaku-ji-mount-hiei

- Changed paths: `role`.

### fushimi-inari-taisha

- Changed paths: `role`.

### genbudo-cave-park

- Changed paths: `role`.

### genkyuen-garden

- Changed paths: `role`.

### ginkaku-ji

- Changed paths: `role`.

### heian-jingu

- Changed paths: `role`.

### hiei-zan-driveway-observatory

- Changed paths: `role`.

### hikone-castle-shiga

- Changed paths: `role`.

### himeji-castle

- Changed paths: `role`.

### hokki-ji-pagoda

- Changed paths: `role`.

### horyuji-temple-nara

- Changed paths: `role`.

### ikuno-silver-mine

- Changed paths: `role`.

### ine-funaya-boathouses

- Changed paths: `role`.

### ise-grand-shrine

- Changed paths: `role`.

### izushi-castle-town

- Changed paths: `role`.

### kabira-bay-ishigaki

- Changed paths: `role`.

### kasamatsu-park-view

- Changed paths: `role`.

### kataonami-beach-wakanoura

- Changed paths: `role`.

### kawagoe-kurazukuri

- Changed paths: `role`.

### kennin-ji

- Changed paths: `role`.

### kimii-dera-temple

- Changed paths: `role`.

### kinkaku-ji

- Changed paths: `role`.

### kinosaki-onsen

- Changed paths: `role`.

### kishi-station-tama-cat

- Changed paths: `role`.

### kitano-ijinkan

- Changed paths: `role`.

### kobe-animal-kingdom

- Changed paths: `role`.

### kobe-harborland

- Changed paths: `role`.

### kobe-maritime-museum

- Changed paths: `role`.

### kobe-maya-night-view

- Changed paths: `role`.

### kobe-port-tower

- Changed paths: `role`.

### koko-en-garden

- Changed paths: `role`.

### kokusai-dori-naha

- Changed paths: `role`.

### kouri-island-okinawa

- Changed paths: `role`.

### kumano-kodo-koya-wakayama

- Changed paths: `role`.

### kuromon-market

- Changed paths: `role`.

### kuroshio-market-marina-city

- Changed paths: `role`.

### kyoto-imperial-palace

- Changed paths: `role`.

### kyoto-international-manga-museum

- Changed paths: `role`.

### kyoto-national-museum

- Changed paths: `role`.

### kyoto-railway-museum

- Changed paths: `role`.

### lake-biwa-shiga

- Changed paths: `role`.

### meoto-iwa-wedded-rocks

- Changed paths: `role`.

### meriken-park

- Changed paths: `role`.

### miho-museum-koka

- Changed paths: `role`.

### mimuroto-ji-temple

- Changed paths: `role`.

### mount-yoshino-nara

- Changed paths: `role`.

### mozufuruichi-kofun-osaka

- Changed paths: `role`.

### nachi-falls-wakayama

- Changed paths: `role`.

### nakanoshima-museum-art-osaka

- Changed paths: `role`.

### nankinmachi-chinatown

- Changed paths: `role`.

### nanzen-ji

- Changed paths: `role`.

### nara-historic

- Changed paths: `role`.

### nara-park-todaiji

- Changed paths: `role`.

### naramachi-historic-district

- Changed paths: `role`.

### nijo-castle-kyoto

- Changed paths: `role`.

### ninna-ji

- Changed paths: `role`.

### nishiki-market

- Changed paths: `role`.

### nunobiki-falls

- Changed paths: `role`.

### nunobiki-herb-gardens

- Changed paths: `role`.

### nunobiki-ropeway

- Changed paths: `role`.

### okage-yokocho-oharai-machi

- Changed paths: `role`.

### okunoin-cemetery-koyasan

- Changed paths: `role`.

### omi-hachiman-canal

- Changed paths: `role`.

### osaka-aquarium-kaiyukan

- Changed paths: `role`.

### osaka-castle

- Changed paths: `role`.

### osaka-castle-park

- Changed paths: `role`.

### osaka-central-public-hall

- Changed paths: `role`.

### osaka-museum-of-housing-and-living

- Changed paths: `role`.

### osaka-station-city

- Changed paths: `role`.

### philosopher-s-walk

- Changed paths: `role`.

### ritsuunkyo-viewpoint

- Changed paths: `role`.

### ryoan-ji

- Changed paths: `role`.

### sakai-city-museum

- Changed paths: `role`.

### sanjusangen-do

- Changed paths: `role`.

### senjojiki-sandanbeki-cliffs

- Changed paths: `role`.

### shinsaibashi

- Changed paths: `role`.

### shinsekai

- Changed paths: `role`.

### shirahama-beach-adventure-world

- Changed paths: `role`.

### shirahige-shrine-lake-biwa

- Changed paths: `role`.

### shitennoji

- Changed paths: `role`.

### shuri-castle-okinawa

- Changed paths: `role`.

### takayama-sanmachi

- Changed paths: `role`.

### takeda-castle-ruins-hyogo

- Changed paths: `role`.

### tempozan-ferris-wheel

- Changed paths: `role`.

### tennoji-park

- Changed paths: `role`.

### the-national-museum-of-art-osaka

- Changed paths: `role`.

### tomogashima-islands

- Changed paths: `role`.

### toshodai-ji-temple

- Changed paths: `role`.

### uji-tea-culture-center

- Changed paths: `role`.

### ukimido-mangetsu-ji

- Changed paths: `role`.

### umeda-sky-building

- Changed paths: `role`.

### universal-studios-japan

- Changed paths: `role`.

### wakayama-castle

- Changed paths: `role`.

### yakushi-ji-temple

- Changed paths: `role`.

### yasaka-shrine

- Changed paths: `role`.

### yonaha-maehama-beach-miyako

- Changed paths: `role`.

## 77. KAI-576 (14/N) — Add verified Japanese Wikipedia identities (extra batch 1/10)

- Date: 2026-12-22.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 16 places whose Japanese name exactly matches a Japanese Wikipedia article title and whose article extract/categories name the record prefecture.
- Related PR: [KAI-576 (14/N)](https://github.com/anee5h/trip-planner/pull/848) (Local work).
- Canonical SHA-256: `9b7dac0ad371` → `75dffb6bad6b`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%80%8C%E5%8D%9A%E5%A4%9A%E7%94%BA%E5%AE%B6%E3%80%8D%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%80%8C%E5%8D%9A%E5%A4%9A%E7%94%BA%E5%AE%B6%E3%80%8D%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%82%E3%81%B6%E3%81%8F%E3%81%BE%E6%B4%9E](https://ja.wikipedia.org/wiki/%E3%81%82%E3%81%B6%E3%81%8F%E3%81%BE%E6%B4%9E).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%BF%E3%81%AA%E3%81%A8%E3%81%BF%E3%82%89%E3%81%84](https://ja.wikipedia.org/wiki/%E3%81%BF%E3%81%AA%E3%81%A8%E3%81%BF%E3%82%89%E3%81%84).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BA%94%E8%89%B2%E6%B2%BC](https://ja.wikipedia.org/wiki/%E4%BA%94%E8%89%B2%E6%B2%BC).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%85%83%E4%B9%83%E9%9A%85%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%85%83%E4%B9%83%E9%9A%85%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%87%BA%E7%BE%BD%E4%B8%89%E5%B1%B1](https://ja.wikipedia.org/wiki/%E5%87%BA%E7%BE%BD%E4%B8%89%E5%B1%B1).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%87%BA%E9%9B%B2%E5%A4%A7%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%87%BA%E9%9B%B2%E5%A4%A7%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%87%BD%E9%A4%A8%E5%B1%B1](https://ja.wikipedia.org/wiki/%E5%87%BD%E9%A4%A8%E5%B1%B1).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%88%A5%E5%BA%9C%E5%9C%B0%E7%8D%84%E3%82%81%E3%81%90%E3%82%8A](https://ja.wikipedia.org/wiki/%E5%88%A5%E5%BA%9C%E5%9C%B0%E7%8D%84%E3%82%81%E3%81%90%E3%82%8A).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8C%97%E6%B5%B7%E9%81%93%E5%BA%81%E6%97%A7%E6%9C%AC%E5%BA%81%E8%88%8E](https://ja.wikipedia.org/wiki/%E5%8C%97%E6%B5%B7%E9%81%93%E5%BA%81%E6%97%A7%E6%9C%AC%E5%BA%81%E8%88%8E).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8C%97%E6%B5%B7%E9%81%93%E7%AB%8B%E8%BF%91%E4%BB%A3%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%8C%97%E6%B5%B7%E9%81%93%E7%AB%8B%E8%BF%91%E4%BB%A3%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8D%83%E8%91%89%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%8D%83%E8%91%89%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8D%83%E8%91%89%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%8D%83%E8%91%89%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8D%83%E8%91%89%E7%9C%8C%E7%AB%8B%E6%88%BF%E7%B7%8F%E3%81%AE%E3%82%80%E3%82%89](https://ja.wikipedia.org/wiki/%E5%8D%83%E8%91%89%E7%9C%8C%E7%AB%8B%E6%88%BF%E7%B7%8F%E3%81%AE%E3%82%80%E3%82%89).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A5%84%E7%BE%8E%E5%A4%A7%E5%B3%B6%E3%80%81%E5%BE%B3%E4%B9%8B%E5%B3%B6%E3%80%81%E6%B2%96%E7%B8%84%E5%B3%B6%E5%8C%97%E9%83%A8%E5%8F%8A%E3%81%B3%E8%A5%BF%E8%A1%A8%E5%B3%B6](https://ja.wikipedia.org/wiki/%E5%A5%84%E7%BE%8E%E5%A4%A7%E5%B3%B6%E3%80%81%E5%BE%B3%E4%B9%8B%E5%B3%B6%E3%80%81%E6%B2%96%E7%B8%84%E5%B3%B6%E5%8C%97%E9%83%A8%E5%8F%8A%E3%81%B3%E8%A5%BF%E8%A1%A8%E5%B3%B6).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%A3%AB%E4%BA%94%E6%B9%96](https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%A3%AB%E4%BA%94%E6%B9%96).

### abukuma-cave-fukushima

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### amami-iriomote-natural-site

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### beppu-hells-oita

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### boso-no-mura

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### chiba-city-museum-of-art

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### chiba-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### dewa-sanzan-yamagata

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### former-hokkaido-government-office

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### fuji-5-lake

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### goshikinuma-ponds-fukushima

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hakata-machiya-folk-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hakodate-night-view

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hokkaido-museum-of-modern-art

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### izumo-taisha

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### minato-mirai-yokohama

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### motonosumi-shrine-yamaguchi

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 78. KAI-576 (15/N) — Add verified Japanese Wikipedia identities (extra batch 2/10)

- Date: 2026-12-22.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 16 places whose Japanese name exactly matches a Japanese Wikipedia article title and whose article extract/categories name the record prefecture.
- Related PR: [KAI-576 (15/N)](https://github.com/anee5h/trip-planner/pull/849) (Local work).
- Canonical SHA-256: `75dffb6bad6b` → `d9bcd43d2ac0`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%80%8C%E7%A5%9E%E5%AE%BF%E3%82%8B%E5%B3%B6%E3%80%8D%E5%AE%97%E5%83%8F%E3%83%BB%E6%B2%96%E3%83%8E%E5%B3%B6%E3%81%A8%E9%96%A2%E9%80%A3%E9%81%BA%E7%94%A3%E7%BE%A4](https://ja.wikipedia.org/wiki/%E3%80%8C%E7%A5%9E%E5%AE%BF%E3%82%8B%E5%B3%B6%E3%80%8D%E5%AE%97%E5%83%8F%E3%83%BB%E6%B2%96%E3%83%8E%E5%B3%B6%E3%81%A8%E9%96%A2%E9%80%A3%E9%81%BA%E7%94%A3%E7%BE%A4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%84%E3%81%9F%E3%81%BE%E5%B8%82%E5%A4%A7%E5%AE%AE%E7%9B%86%E6%A0%BD%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%81%95%E3%81%84%E3%81%9F%E3%81%BE%E5%B8%82%E5%A4%A7%E5%AE%AE%E7%9B%86%E6%A0%BD%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%AD%E3%81%B6%E3%81%9F%E3%81%AE%E5%AE%B6_%E3%83%AF%E3%83%BB%E3%83%A9%E3%83%83%E3%82%BB](https://ja.wikipedia.org/wiki/%E3%81%AD%E3%81%B6%E3%81%9F%E3%81%AE%E5%AE%B6_%E3%83%AF%E3%83%BB%E3%83%A9%E3%83%83%E3%82%BB).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%8A%E9%AB%98%E5%9C%B0](https://ja.wikipedia.org/wiki/%E4%B8%8A%E9%AB%98%E5%9C%B0).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BA%8C%E6%9D%A1%E5%B8%82%E5%A0%B4](https://ja.wikipedia.org/wiki/%E4%BA%8C%E6%9D%A1%E5%B8%82%E5%A0%B4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8F%A4%E9%83%BD%E5%A5%88%E8%89%AF%E3%81%AE%E6%96%87%E5%8C%96%E8%B2%A1](https://ja.wikipedia.org/wiki/%E5%8F%A4%E9%83%BD%E5%A5%88%E8%89%AF%E3%81%AE%E6%96%87%E5%8C%96%E8%B2%A1).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%90%89%E9%87%8E%E5%B1%B1](https://ja.wikipedia.org/wiki/%E5%90%89%E9%87%8E%E5%B1%B1).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%86%85%E5%AE%BF](https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%86%85%E5%AE%BF).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B4%8E%E5%85%AB%E5%B9%A1%E5%AE%AE](https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B4%8E%E5%85%AB%E5%B9%A1%E5%AE%AE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E3%82%B9%E3%83%86%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%82%B7%E3%83%86%E3%82%A3](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E3%82%B9%E3%83%86%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%82%B7%E3%83%86%E3%82%A3).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%A0%88%E8%A6%B3%E9%9F%B3](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%A0%88%E8%A6%B3%E9%9F%B3).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A5%88%E8%89%AF%E4%BA%95%E5%AE%BF](https://ja.wikipedia.org/wiki/%E5%A5%88%E8%89%AF%E4%BA%95%E5%AE%BF).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A5%A5%E5%85%A5%E7%80%AC%E6%B8%93%E6%B5%81](https://ja.wikipedia.org/wiki/%E5%A5%A5%E5%85%A5%E7%80%AC%E6%B8%93%E6%B5%81).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A6%BB%E7%B1%A0%E5%AE%BF](https://ja.wikipedia.org/wiki/%E5%A6%BB%E7%B1%A0%E5%AE%BF).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%A3%AB%E5%B1%B1](https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%A3%AB%E5%B1%B1).

### mount-fuji

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### mount-yoshino-nara

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nagano-kamikochi

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nagano-narai-juku

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nagano-tsumago-juku

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nagoya-city-art-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nara-historic

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nebuta-museum-wa-rasse-aomori

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nijo-market

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### oirase-gorge-aomori

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### okinoshima-munakata-fukuoka

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### omiya-bonsai-art-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### osaka-station-city

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### osaki-hachimangu

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### osu-kannon

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### ouchi-juku-fukushima

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 79. KAI-576 (16/N) — Add verified Japanese Wikipedia identities (extra batch 3/10)

- Date: 2026-12-22.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 16 places whose Japanese name exactly matches a Japanese Wikipedia article title and whose article extract/categories name the record prefecture.
- Related PR: [KAI-576 (16/N)](https://github.com/anee5h/trip-planner/pull/850) (Local work).
- Canonical SHA-256: `d9bcd43d2ac0` → `fdec845f8b56`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%8A%E3%82%8A%E3%81%A5%E3%82%8B%E3%82%BF%E3%83%AF%E3%83%BC](https://ja.wikipedia.org/wiki/%E3%81%8A%E3%82%8A%E3%81%A5%E3%82%8B%E3%82%BF%E3%83%AF%E3%83%BC).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%82%B5%E3%83%83%E3%83%9D%E3%83%AD%E3%83%93%E3%83%BC%E3%83%AB%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%82%B5%E3%83%83%E3%83%9D%E3%83%AD%E3%83%93%E3%83%BC%E3%83%AB%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%AA%E3%83%8B%E3%82%A2%E3%83%BB%E9%89%84%E9%81%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E3%83%AA%E3%83%8B%E3%82%A2%E3%83%BB%E9%89%84%E9%81%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%89%E7%80%A7%E5%AF%BA](https://ja.wikipedia.org/wiki/%E4%B8%89%E7%80%A7%E5%AF%BA).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%8A%E7%94%B0%E5%9F%8E%E8%B7%A1%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%8A%E7%94%B0%E5%9F%8E%E8%B7%A1%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BA%AC%E7%8E%8B%E3%82%8C%E3%83%BC%E3%82%8B%E3%83%A9%E3%83%B3%E3%83%89](https://ja.wikipedia.org/wiki/%E4%BA%AC%E7%8E%8B%E3%82%8C%E3%83%BC%E3%82%8B%E3%83%A9%E3%83%B3%E3%83%89).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BB%99%E5%8F%B0%E3%81%86%E3%81%BF%E3%81%AE%E6%9D%9C%E6%B0%B4%E6%97%8F%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%BB%99%E5%8F%B0%E3%81%86%E3%81%BF%E3%81%AE%E6%9D%9C%E6%B0%B4%E6%97%8F%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BB%99%E5%8F%B0%E6%9C%9D%E5%B8%82](https://ja.wikipedia.org/wiki/%E4%BB%99%E5%8F%B0%E6%9C%9D%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BB%99%E5%B7%8C%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%BB%99%E5%B7%8C%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E6%A0%B9%E3%81%AE%E8%88%9F%E5%B1%8B](https://ja.wikipedia.org/wiki/%E4%BC%8A%E6%A0%B9%E3%81%AE%E8%88%9F%E5%B1%8B).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BD%90%E5%80%89%E5%9F%8E%E5%9D%80%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%BD%90%E5%80%89%E5%9F%8E%E5%9D%80%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BD%90%E6%B8%A1%E5%B3%B6%E3%81%AE%E9%87%91%E5%B1%B1](https://ja.wikipedia.org/wiki/%E4%BD%90%E6%B8%A1%E5%B3%B6%E3%81%AE%E9%87%91%E5%B1%B1).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E8%A6%B3%E5%B3%B0](https://ja.wikipedia.org/wiki/%E5%A4%A7%E8%A6%B3%E5%B3%B0).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%AA%E5%AE%B0%E5%BA%9C%E5%A4%A9%E6%BA%80%E5%AE%AE](https://ja.wikipedia.org/wiki/%E5%A4%AA%E5%AE%B0%E5%BA%9C%E5%A4%A9%E6%BA%80%E5%AE%AE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A5%A5%E5%A4%9A%E6%91%A9](https://ja.wikipedia.org/wiki/%E5%A5%A5%E5%A4%9A%E6%91%A9).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%B2%A1%E8%A3%BD%E7%B3%B8%E5%A0%B4%E3%81%A8%E7%B5%B9%E7%94%A3%E6%A5%AD%E9%81%BA%E7%94%A3%E7%BE%A4](https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%B2%A1%E8%A3%BD%E7%B3%B8%E5%A0%B4%E3%81%A8%E7%B5%B9%E7%94%A3%E6%A5%AD%E9%81%BA%E7%94%A3%E7%BE%A4).

### daikanbo-viewpoint-aso

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### dazaifu-tenmangu

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### ine-funaya-boathouses

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### keio-rail-land

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### mitaki-dera

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### orizuru-tower

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sado-island

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sakura-castle-chiba

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sapporo-beer-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### scmaglev-and-railway-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sendai-asaichi-morning-market

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sendai-umino-mori-aquarium

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sengan-en-garden-kagoshima

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### tokyo-okutama

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### tomioka-silk-mill-gunma

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### ueda-castle-nagano

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 80. KAI-576 (17/N) — Add verified Japanese Wikipedia identities (extra batch 4/10)

- Date: 2026-12-22.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 16 places whose Japanese name exactly matches a Japanese Wikipedia article title and whose article extract/categories name the record prefecture.
- Related PR: [KAI-576 (17/N)](https://github.com/anee5h/trip-planner/pull/851) (Local work).
- Canonical SHA-256: `fdec845f8b56` → `2ea66f4e3b2a`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%B2%E3%82%8D%E3%82%81%E5%B8%82%E5%A0%B4](https://ja.wikipedia.org/wiki/%E3%81%B2%E3%82%8D%E3%82%81%E5%B8%82%E5%A0%B4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E6%B4%A5%E4%B8%87%E8%B1%A1%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%AD%E6%B4%A5%E4%B8%87%E8%B1%A1%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B9%9D%E5%8D%81%E4%B9%9D%E5%B3%B6%E3%83%91%E3%83%BC%E3%83%AB%E3%82%B7%E3%83%BC%E3%83%AA%E3%82%BE%E3%83%BC%E3%83%88](https://ja.wikipedia.org/wiki/%E4%B9%9D%E5%8D%81%E4%B9%9D%E5%B3%B6%E3%83%91%E3%83%BC%E3%83%AB%E3%82%B7%E3%83%BC%E3%83%AA%E3%82%BE%E3%83%BC%E3%83%88).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BA%94%E5%A4%A7%E5%A0%82](https://ja.wikipedia.org/wiki/%E4%BA%94%E5%A4%A7%E5%A0%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%85%AB%E7%94%B2%E7%94%B0%E3%83%AD%E3%83%BC%E3%83%97%E3%82%A6%E3%82%A7%E3%83%BC](https://ja.wikipedia.org/wiki/%E5%85%AB%E7%94%B2%E7%94%B0%E3%83%AD%E3%83%BC%E3%83%97%E3%82%A6%E3%82%A7%E3%83%BC).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%86%86%E9%80%9A%E9%99%A2](https://ja.wikipedia.org/wiki/%E5%86%86%E9%80%9A%E9%99%A2).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8C%97%E4%B9%9D%E5%B7%9E%E5%B8%82%E6%BC%AB%E7%94%BB%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E5%8C%97%E4%B9%9D%E5%B7%9E%E5%B8%82%E6%BC%AB%E7%94%BB%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%91%BC%E5%AD%90%E6%9C%9D%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%91%BC%E5%AD%90%E6%9C%9D%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%92%8C%E9%9C%8A%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%92%8C%E9%9C%8A%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%94%90%E6%88%B8%E5%B8%82%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%94%90%E6%88%B8%E5%B8%82%E5%A0%B4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%9B%9B%E5%9B%BD%E6%9D%91](https://ja.wikipedia.org/wiki/%E5%9B%9B%E5%9B%BD%E6%9D%91).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%9B%BD%E7%AB%8B%E5%BA%83%E5%B3%B6%E5%8E%9F%E7%88%86%E6%AD%BB%E6%B2%A1%E8%80%85%E8%BF%BD%E6%82%BC%E5%B9%B3%E5%92%8C%E7%A5%88%E5%BF%B5%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%9B%BD%E7%AB%8B%E5%BA%83%E5%B3%B6%E5%8E%9F%E7%88%86%E6%AD%BB%E6%B2%A1%E8%80%85%E8%BF%BD%E6%82%BC%E5%B9%B3%E5%92%8C%E7%A5%88%E5%BF%B5%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E8%81%96%E9%99%A2](https://ja.wikipedia.org/wiki/%E5%A4%A7%E8%81%96%E9%99%A2).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A9%E8%B5%A6%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A9%E8%B5%A6%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%87%E5%92%8C%E5%B3%B6%E5%B8%82%E7%AB%8B%E4%BC%8A%E9%81%94%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%AE%87%E5%92%8C%E5%B3%B6%E5%B8%82%E7%AB%8B%E4%BC%8A%E9%81%94%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%AE%E5%B4%8E%E7%A5%9E%E5%AE%AE](https://ja.wikipedia.org/wiki/%E5%AE%AE%E5%B4%8E%E7%A5%9E%E5%AE%AE).

### daisho-in

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### entsuin

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### godaido

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hirome-market-kochi

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hiroshima-national-peace-memorial-hall

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### karato-market-shimonoseki

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kitakyushu-manga-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kujukushima-pearl-sea-resort

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### miyazaki-jingu-shrine

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### mount-hakkoda-ropeway

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nakazu-banshoen-marugame

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### shikoku-mura

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### tenshaen-garden-uwajima

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### uwajima-date-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### warei-taisha-shrine

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### yobuko-morning-market

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 81. KAI-576 (18/N) — Add verified Japanese Wikipedia identities (extra batch 5/10)

- Date: 2026-12-22.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 16 places whose Japanese name exactly matches a Japanese Wikipedia article title and whose article extract/categories name the record prefecture.
- Related PR: [KAI-576 (18/N)](https://github.com/anee5h/trip-planner/pull/852) (Local work).
- Canonical SHA-256: `2ea66f4e3b2a` → `a1cff091b616`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%B5%E3%81%AA%E3%81%B0%E3%81%97%E3%82%A2%E3%83%B3%E3%83%87%E3%83%AB%E3%82%BB%E3%83%B3%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%81%B5%E3%81%AA%E3%81%B0%E3%81%97%E3%82%A2%E3%83%B3%E3%83%87%E3%83%AB%E3%82%BB%E3%83%B3%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%BF%E3%81%9F%E3%82%89%E3%81%84%E6%B8%93%E8%B0%B7](https://ja.wikipedia.org/wiki/%E3%81%BF%E3%81%9F%E3%82%89%E3%81%84%E6%B8%93%E8%B0%B7).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%82%B8%E3%83%96%E3%83%AA%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E3%82%B8%E3%83%96%E3%83%AA%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%82%B8%E3%83%A3%E3%83%B3%E3%82%B0%E3%83%AA%E3%82%A2%E6%B2%96%E7%B8%84](https://ja.wikipedia.org/wiki/%E3%82%B8%E3%83%A3%E3%83%B3%E3%82%B0%E3%83%AA%E3%82%A2%E6%B2%96%E7%B8%84).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%8B%E3%83%B3%E3%83%86%E3%83%B3%E3%83%89%E3%83%BC%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E3%83%8B%E3%83%B3%E3%83%86%E3%83%B3%E3%83%89%E3%83%BC%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%95%E3%82%A1%E3%83%BC%E3%83%A0%E5%AF%8C%E7%94%B0](https://ja.wikipedia.org/wiki/%E3%83%95%E3%82%A1%E3%83%BC%E3%83%A0%E5%AF%8C%E7%94%B0).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%9E%E3%83%AA%E3%83%B3%E3%83%AF%E3%83%BC%E3%83%AB%E3%83%89%E6%B5%B7%E3%81%AE%E4%B8%AD%E9%81%93](https://ja.wikipedia.org/wiki/%E3%83%9E%E3%83%AA%E3%83%B3%E3%83%AF%E3%83%BC%E3%83%AB%E3%83%89%E6%B5%B7%E3%81%AE%E4%B8%AD%E9%81%93).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%AC%E3%82%B4%E3%83%A9%E3%83%B3%E3%83%89%E3%83%BB%E3%82%B8%E3%83%A3%E3%83%91%E3%83%B3](https://ja.wikipedia.org/wiki/%E3%83%AC%E3%82%B4%E3%83%A9%E3%83%B3%E3%83%89%E3%83%BB%E3%82%B8%E3%83%A3%E3%83%91%E3%83%B3).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%89%E6%98%A5%E6%BB%9D%E6%A1%9C](https://ja.wikipedia.org/wiki/%E4%B8%89%E6%98%A5%E6%BB%9D%E6%A1%9C).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%BC%89%E8%AB%BE%E7%A5%9E%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%BC%89%E8%AB%BE%E7%A5%9E%E5%AE%AE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BC%9A%E6%B4%A5%E6%AD%A6%E5%AE%B6%E5%B1%8B%E6%95%B7](https://ja.wikipedia.org/wiki/%E4%BC%9A%E6%B4%A5%E6%AD%A6%E5%AE%B6%E5%B1%8B%E6%95%B7).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8D%81%E5%92%8C%E7%94%B0%E5%B8%82%E7%8F%BE%E4%BB%A3%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%8D%81%E5%92%8C%E7%94%B0%E5%B8%82%E7%8F%BE%E4%BB%A3%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%9B%9B%E5%9B%BD%E3%82%AB%E3%83%AB%E3%82%B9%E3%83%88](https://ja.wikipedia.org/wiki/%E5%9B%9B%E5%9B%BD%E3%82%AB%E3%83%AB%E3%82%B9%E3%83%88).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%87%8E%E5%9F%8E](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%87%8E%E5%9F%8E).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%B0%8F%E5%B2%A9%E4%BA%95%E8%BE%B2%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%B0%8F%E5%B2%A9%E4%BA%95%E8%BE%B2%E5%A0%B4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/DMM%E3%81%8B%E3%82%8A%E3%82%86%E3%81%97%E6%B0%B4%E6%97%8F%E9%A4%A8](https://ja.wikipedia.org/wiki/DMM%E3%81%8B%E3%82%8A%E3%82%86%E3%81%97%E6%B0%B4%E6%97%8F%E9%A4%A8).

### aizu-bukeyashiki

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### dmm-kariyushi-aquarium

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### farm-tomita

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### funabashi-andersen-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### ghibli-park-nagakute

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### izanagi-jingu-awaji

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### junglia-okinawa

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### koiwai-farm

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### legoland-japan-nagoya

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### marine-world-uminonakamichi

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### miharu-takizakura

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### mitarai-valley-tenkawa

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nintendo-museum-uji

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### ono-castle-dazaifu

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### shikoku-karst-kochi

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### towada-art-center

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 82. KAI-576 (19/N) — Add verified Japanese Wikipedia identities (extra batch 6/10)

- Date: 2026-12-22.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 16 places whose Japanese name exactly matches a Japanese Wikipedia article title and whose article extract/categories name the record prefecture.
- Related PR: [KAI-576 (19/N)](https://github.com/anee5h/trip-planner/pull/853) (Local work).
- Canonical SHA-256: `a1cff091b616` → `7220ce65aecc`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%85%AB%E5%B3%B6%E3%83%B6%E5%8E%9F%E6%B9%BF%E5%8E%9F](https://ja.wikipedia.org/wiki/%E5%85%AB%E5%B3%B6%E3%83%B6%E5%8E%9F%E6%B9%BF%E5%8E%9F).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%85%AB%E6%96%B9%E6%B1%A0](https://ja.wikipedia.org/wiki/%E5%85%AB%E6%96%B9%E6%B1%A0).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8C%97%E5%8F%A3%E6%9C%AC%E5%AE%AE%E5%86%A8%E5%A3%AB%E6%B5%85%E9%96%93%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%8C%97%E5%8F%A3%E6%9C%AC%E5%AE%AE%E5%86%A8%E5%A3%AB%E6%B5%85%E9%96%93%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8C%97%E6%96%8E%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%8C%97%E6%96%8E%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8D%83%E7%95%B3%E6%95%B7%E3%82%AB%E3%83%BC%E3%83%AB](https://ja.wikipedia.org/wiki/%E5%8D%83%E7%95%B3%E6%95%B7%E3%82%AB%E3%83%BC%E3%83%AB).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%90%B9%E5%89%B2%E3%81%AE%E6%BB%9D](https://ja.wikipedia.org/wiki/%E5%90%B9%E5%89%B2%E3%81%AE%E6%BB%9D).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%9B%BD%E7%AB%8B%E5%B7%A5%E8%8A%B8%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%9B%BD%E7%AB%8B%E5%B7%A5%E8%8A%B8%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%8E%8B%E3%82%8F%E3%81%95%E3%81%B3%E8%BE%B2%E5%A0%B4](https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%8E%8B%E3%82%8F%E3%81%95%E3%81%B3%E8%BE%B2%E5%A0%B4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A6%99%E7%BE%A9%E5%B1%B1](https://ja.wikipedia.org/wiki/%E5%A6%99%E7%BE%A9%E5%B1%B1).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A6%99%E7%BE%A9%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%A6%99%E7%BE%A9%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AC%89%E9%87%8E%E6%B8%A9%E6%B3%89](https://ja.wikipedia.org/wiki/%E5%AC%89%E9%87%8E%E6%B8%A9%E6%B3%89).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%89%E6%88%BF%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%AE%89%E6%88%BF%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%B1%B1%E5%B8%82%E3%82%AC%E3%83%A9%E3%82%B9%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%B1%B1%E5%B8%82%E3%82%AC%E3%83%A9%E3%82%B9%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%B1%B1%E5%B8%82%E6%B0%91%E4%BF%97%E6%B0%91%E8%8A%B8%E6%9D%91](https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%B1%B1%E5%B8%82%E6%B0%91%E4%BF%97%E6%B0%91%E8%8A%B8%E6%9D%91).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%B1%B1%E7%9C%8C%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%B1%B1%E7%9C%8C%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%B2%A9%E9%81%8B%E6%B2%B3%E7%92%B0%E6%B0%B4%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%B2%A9%E9%81%8B%E6%B2%B3%E7%92%B0%E6%B0%B4%E5%85%AC%E5%9C%92).

### awa-shrine-tateyama

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### daio-wasabi-farm

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### fugan-canal-kansui-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### fukiware-falls

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### happo-pond

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hokusai-museum-obuse

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kitaguchi-hongu-fuji-sengen-shrine

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### mt-myogi

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### myogi-shrine

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### national-crafts-museum-kanazawa

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### senjojiki-cirque

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### toyama-city-folkcraft-village

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### toyama-glass-art-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### toyama-prefectural-museum-of-art-and-design

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### ureshino-onsen

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### yashimagahara-wetland

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 83. KAI-576 (20/N) — Add verified Japanese Wikipedia identities (extra batch 7/10)

- Date: 2026-12-22.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 16 places whose Japanese name exactly matches a Japanese Wikipedia article title and whose article extract/categories name the record prefecture.
- Related PR: [KAI-576 (20/N)](https://github.com/anee5h/trip-planner/pull/854) (Local work).
- Canonical SHA-256: `7220ce65aecc` → `295a1c209cb6`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%BB%E3%81%9F%E3%82%8B%E3%81%84%E3%81%8B%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0](https://ja.wikipedia.org/wiki/%E3%81%BB%E3%81%9F%E3%82%8B%E3%81%84%E3%81%8B%E3%83%9F%E3%83%A5%E3%83%BC%E3%82%B8%E3%82%A2%E3%83%A0).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%82%BF%E3%82%B1%E3%83%95%E3%83%8A%E3%82%A4%E3%83%95%E3%83%93%E3%83%AC%E3%83%83%E3%82%B8](https://ja.wikipedia.org/wiki/%E3%82%BF%E3%82%B1%E3%83%95%E3%83%8A%E3%82%A4%E3%83%95%E3%83%93%E3%83%AC%E3%83%83%E3%82%B8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%94%E3%82%A2Bandai](https://ja.wikipedia.org/wiki/%E3%83%94%E3%82%A2Bandai).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%9F%E3%82%AD%E3%83%A2%E3%83%88%E7%9C%9F%E7%8F%A0%E5%B3%B6](https://ja.wikipedia.org/wiki/%E3%83%9F%E3%82%AD%E3%83%A2%E3%83%88%E7%9C%9F%E7%8F%A0%E5%B3%B6).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%8A%E6%9D%89%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E4%B8%8A%E6%9D%89%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%8A%E9%87%8E%E3%83%95%E3%82%A1%E3%83%BC%E3%83%A0](https://ja.wikipedia.org/wiki/%E4%B8%8A%E9%87%8E%E3%83%95%E3%82%A1%E3%83%BC%E3%83%A0).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%8B%E5%91%82%E6%B8%A9%E6%B3%89%E5%90%88%E6%8E%8C%E6%9D%91](https://ja.wikipedia.org/wiki/%E4%B8%8B%E5%91%82%E6%B8%A9%E6%B3%89%E5%90%88%E6%8E%8C%E6%9D%91).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E8%B3%80%E6%B5%81%E5%BF%8D%E8%80%85%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%BC%8A%E8%B3%80%E6%B5%81%E5%BF%8D%E8%80%85%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%87%BD%E9%A4%A8%E6%9C%9D%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%87%BD%E9%A4%A8%E6%9C%9D%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8C%97%E6%96%B9%E6%96%87%E5%8C%96%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%8C%97%E6%96%B9%E6%96%87%E5%8C%96%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8F%A4%E7%94%BA%E8%8A%B1%E8%A1%97](https://ja.wikipedia.org/wiki/%E5%8F%A4%E7%94%BA%E8%8A%B1%E8%A1%97).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8F%B2%E8%B7%A1_%E4%BD%90%E6%B8%A1%E9%87%91%E5%B1%B1](https://ja.wikipedia.org/wiki/%E5%8F%B2%E8%B7%A1_%E4%BD%90%E6%B8%A1%E9%87%91%E5%B1%B1).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%AE%E5%B7%9D%E6%9C%9D%E5%B8%82](https://ja.wikipedia.org/wiki/%E5%AE%AE%E5%B7%9D%E6%9C%9D%E5%B8%82).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%BF%E6%A0%B9%E6%9C%A8](https://ja.wikipedia.org/wiki/%E5%AE%BF%E6%A0%B9%E6%9C%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%B0%8F%E6%A8%BD%E9%81%8B%E6%B2%B3](https://ja.wikipedia.org/wiki/%E5%B0%8F%E6%A8%BD%E9%81%8B%E6%B2%B3).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%B0%BE%E9%81%93%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%B0%BE%E9%81%93%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).

### furumachi-geigi-district

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### gero-onsen-gassho-village

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hakodate-morning-market

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hotaruika-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### iga-ryu-ninja-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### mikimoto-pearl-island

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### miyagawa-morning-market

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### northern-culture-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### onomichi-city-museum-art

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### otaru-canal

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### pia-bandai

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sado-kinzan-gold-mine

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### shukunegi-historic-district

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### takefu-knife-village

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### ueno-farm

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### yonezawa-uesugi-shrine

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 84. KAI-576 (21/N) — Add verified Japanese Wikipedia identities (extra batch 8/10)

- Date: 2026-12-22.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 16 places whose Japanese name exactly matches a Japanese Wikipedia article title and whose article extract/categories name the record prefecture.
- Related PR: [KAI-576 (21/N)](https://github.com/anee5h/trip-planner/pull/855) (Local work).
- Canonical SHA-256: `295a1c209cb6` → `b1bd62ce92e8`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%82%E3%82%89%E3%81%8B%E3%82%8F%E9%81%8A%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%81%82%E3%82%89%E3%81%8B%E3%82%8F%E9%81%8A%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%A1%E3%81%B2%E3%82%8D%E7%BE%8E%E8%A1%93%E9%A4%A8%E3%83%BB%E6%9D%B1%E4%BA%AC](https://ja.wikipedia.org/wiki/%E3%81%A1%E3%81%B2%E3%82%8D%E7%BE%8E%E8%A1%93%E9%A4%A8%E3%83%BB%E6%9D%B1%E4%BA%AC).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E5%85%AB%E5%B9%A1%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E5%85%AB%E5%B9%A1%E5%AE%AE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E6%96%87%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E4%B8%96%E7%94%B0%E8%B0%B7%E6%96%87%E5%AD%A6%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E3%82%B5%E3%83%B3%E3%83%A2%E3%83%BC%E3%83%AB%E5%95%86%E5%BA%97%E8%A1%97](https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E3%82%B5%E3%83%B3%E3%83%A2%E3%83%BC%E3%83%AB%E5%95%86%E5%BA%97%E8%A1%97).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E3%83%96%E3%83%AD%E3%83%BC%E3%83%89%E3%82%A6%E3%82%A7%E3%82%A4](https://ja.wikipedia.org/wiki/%E4%B8%AD%E9%87%8E%E3%83%96%E3%83%AD%E3%83%BC%E3%83%89%E3%82%A6%E3%82%A7%E3%82%A4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%85%89%E3%81%8C%E4%B8%98%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%85%89%E3%81%8C%E4%B8%98%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%93%81%E5%B7%9D%E5%8C%BA%E7%AB%8B%E5%93%81%E5%B7%9D%E6%AD%B4%E5%8F%B2%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%93%81%E5%B7%9D%E5%8C%BA%E7%AB%8B%E5%93%81%E5%B7%9D%E6%AD%B4%E5%8F%B2%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%93%81%E5%B7%9D%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%93%81%E5%B7%9D%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%9C%B0%E4%B8%8B%E9%89%84%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%9C%B0%E4%B8%8B%E9%89%84%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%9A%E6%91%A9%E5%B7%9D%E5%8F%B0%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%9A%E6%91%A9%E5%B7%9D%E5%8F%B0%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B3%B6%E5%B0%8F%E6%9D%BE%E5%B7%9D%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E5%B3%B6%E5%B0%8F%E6%9D%BE%E5%B7%9D%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E6%B5%B7%E8%8B%94%E3%81%AE%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E6%A3%AE%E6%B5%B7%E8%8B%94%E3%81%AE%E3%81%B5%E3%82%8B%E3%81%95%E3%81%A8%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E5%8C%BA%E7%AB%8B%E9%83%B7%E5%9C%9F%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E9%BB%92%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E7%94%B0%E9%BB%92%E5%85%AC%E5%9C%92).

### arakawa-yuen

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### chihiro-art-museum-tokyo

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hikarigaoka-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nakano-broadway

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nakano-sun-mall

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### ojima-komatsugawa-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### omori-nori-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### ota-city-local-history-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### otaguro-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### senju-shrine

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### setagaya-hachimangu-shrine

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### setagaya-literary-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### shinagawa-historical-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### shinagawa-shrine

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### subway-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### tamagawadai-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 85. KAI-576 (22/N) — Add verified Japanese Wikipedia identities (extra batch 9/10)

- Date: 2026-12-22.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 16 places whose Japanese name exactly matches a Japanese Wikipedia article title and whose article extract/categories name the record prefecture.
- Related PR: [KAI-576 (22/N)](https://github.com/anee5h/trip-planner/pull/856) (Local work).
- Canonical SHA-256: `b1bd62ce92e8` → `4145f263bf89`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%97%E3%82%87%E3%81%86%E3%81%B6%E6%B2%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%81%97%E3%82%87%E3%81%86%E3%81%B6%E6%B2%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%A4%E3%81%8F%E3%81%B0%E3%82%A8%E3%82%AD%E3%82%B9%E3%83%9D%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC](https://ja.wikipedia.org/wiki/%E3%81%A4%E3%81%8F%E3%81%B0%E3%82%A8%E3%82%AD%E3%82%B9%E3%83%9D%E3%82%BB%E3%83%B3%E3%82%BF%E3%83%BC).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%81%A8%E3%81%93%E3%82%8D%E3%81%96%E3%82%8F%E3%82%B5%E3%82%AF%E3%83%A9%E3%82%BF%E3%82%A6%E3%83%B3](https://ja.wikipedia.org/wiki/%E3%81%A8%E3%81%93%E3%82%8D%E3%81%96%E3%82%8F%E3%82%B5%E3%82%AF%E3%83%A9%E3%82%BF%E3%82%A6%E3%83%B3).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%A5%E3%83%9D%E3%83%BB%E3%83%A9](https://ja.wikipedia.org/wiki/%E3%82%AD%E3%83%A5%E3%83%9D%E3%83%BB%E3%83%A9).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%82%B5%E3%82%B6%E3%83%B3%E3%83%93%E3%83%BC%E3%83%81%E3%81%A1%E3%81%8C%E3%81%95%E3%81%8D](https://ja.wikipedia.org/wiki/%E3%82%B5%E3%82%B6%E3%83%B3%E3%83%93%E3%83%BC%E3%83%81%E3%81%A1%E3%81%8C%E3%81%95%E3%81%8D).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%99%E3%83%BC%E3%83%AA%E3%83%83%E3%82%AF%E3%83%BB%E3%83%9B%E3%83%BC%E3%83%AB](https://ja.wikipedia.org/wiki/%E3%83%99%E3%83%BC%E3%83%AA%E3%83%83%E3%82%AF%E3%83%BB%E3%83%9B%E3%83%BC%E3%83%AB).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%83%B4%E3%82%A7%E3%83%AB%E3%83%8B%E3%83%BC%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E3%83%B4%E3%82%A7%E3%83%AB%E3%83%8B%E3%83%BC%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%89%E7%AC%A0%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E4%B8%89%E7%AC%A0%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BA%8C%E3%83%B6%E9%A0%98%E7%94%A8%E6%B0%B4](https://ja.wikipedia.org/wiki/%E4%BA%8C%E3%83%B6%E9%A0%98%E7%94%A8%E6%B0%B4).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%8B%A2%E5%B1%B1%E7%9A%87%E5%A4%A7%E7%A5%9E%E5%AE%AE](https://ja.wikipedia.org/wiki/%E4%BC%8A%E5%8B%A2%E5%B1%B1%E7%9A%87%E5%A4%A7%E7%A5%9E%E5%AE%AE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%85%AB%E5%B9%A1%E5%B1%B1%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%85%AB%E5%B9%A1%E5%B1%B1%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E5%A4%A7%E6%A9%8B](https://ja.wikipedia.org/wiki/%E5%8D%83%E4%BD%8F%E5%A4%A7%E6%A9%8B).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%9F%BC%E7%8E%89%E7%9C%8C%E7%AB%8B%E6%AD%B4%E5%8F%B2%E3%81%A8%E6%B0%91%E4%BF%97%E3%81%AE%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%9F%BC%E7%8E%89%E7%9C%8C%E7%AB%8B%E6%AD%B4%E5%8F%B2%E3%81%A8%E6%B0%91%E4%BF%97%E3%81%AE%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E3%81%95%E3%82%93%E6%A9%8B](https://ja.wikipedia.org/wiki/%E5%A4%A7%E3%81%95%E3%82%93%E6%A9%8B).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E5%9F%8E%E5%9D%80%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%AE%87%E9%83%BD%E5%AE%AE%E5%9F%8E%E5%9D%80%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%AE%E3%83%B6%E7%80%AC%E6%B9%96](https://ja.wikipedia.org/wiki/%E5%AE%AE%E3%83%B6%E7%80%AC%E6%B9%96).

### berrick-hall

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### cupola-kawaguchi

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### hachimanyama-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### iseyama-kotaijingu

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### lake-miyagase

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### mikasa-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nikaryo-canal

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### osanbashi-terminal

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### saitama-prefectural-museum-of-history-and-folklore

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### senju-ohashi-bridge

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### shobunuma-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### southern-beach-chigasaki

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### tokorozawa-sakura-town

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### tsukuba-expo-center

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### utsunomiya-castle-ruins-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### verny-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 86. KAI-576 (23/N) — Add verified Japanese Wikipedia identities (extra batch 10/10)

- Date: 2026-12-22.
- Reason: Add explicit Japanese Wikipedia identity fields (title, language, URL, page id, Wikidata id) for 16 places whose Japanese name exactly matches a Japanese Wikipedia article title and whose article extract/categories name the record prefecture. (Dropped funabashi-sanbanze-seaside-park per review; 15 records remaining.)
- Related PR: [KAI-576 (23/N)](https://github.com/anee5h/trip-planner/pull/857) (Local work).
- Canonical SHA-256: `4145f263bf89` → `0626f704ecd2`.
- Revert: no.

- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E3%82%89%E3%82%89%E3%81%BD%E3%83%BC%E3%81%A8TOKYO-BAY](https://ja.wikipedia.org/wiki/%E3%82%89%E3%82%89%E3%81%BD%E3%83%BC%E3%81%A8TOKYO-BAY).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%89%E5%B7%9E%E8%B6%B3%E5%8A%A9%E5%B1%8B%E6%95%B7](https://ja.wikipedia.org/wiki/%E4%B8%89%E5%B7%9E%E8%B6%B3%E5%8A%A9%E5%B1%8B%E6%95%B7).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E4%B8%AD%E7%94%B0%E5%B3%B6%E7%A0%82%E4%B8%98](https://ja.wikipedia.org/wiki/%E4%B8%AD%E7%94%B0%E5%B3%B6%E7%A0%82%E4%B8%98).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%80%89%E6%95%B7%E3%82%A2%E3%82%A4%E3%83%93%E3%83%BC%E3%82%B9%E3%82%AF%E3%82%A8%E3%82%A2](https://ja.wikipedia.org/wiki/%E5%80%89%E6%95%B7%E3%82%A2%E3%82%A4%E3%83%93%E3%83%BC%E3%82%B9%E3%82%AF%E3%82%A8%E3%82%A2).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8A%A0%E8%97%A4%E7%A5%9E%E7%A4%BE](https://ja.wikipedia.org/wiki/%E5%8A%A0%E8%97%A4%E7%A5%9E%E7%A4%BE).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%8C%97%E4%B9%9D%E5%B7%9E%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%8C%97%E4%B9%9D%E5%B7%9E%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82%E5%B8%82%E6%94%BF%E8%B3%87%E6%96%99%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%8F%A4%E5%B1%8B%E5%B8%82%E5%B8%82%E6%94%BF%E8%B3%87%E6%96%99%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%9B%9B%E9%96%93%E9%81%93](https://ja.wikipedia.org/wiki/%E5%9B%9B%E9%96%93%E9%81%93).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E4%BB%99%E5%85%AC%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%A4%A7%E4%BB%99%E5%85%AC%E5%9C%92).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E5%B8%82%E7%AB%8B%E7%A7%91%E5%AD%A6%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E5%B8%82%E7%AB%8B%E7%A7%91%E5%AD%A6%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E5%B8%82%E7%AB%8B%E8%87%AA%E7%84%B6%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A4%A7%E9%98%AA%E5%B8%82%E7%AB%8B%E8%87%AA%E7%84%B6%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A6%99%E5%9B%BD%E5%AF%BA](https://ja.wikipedia.org/wiki/%E5%A6%99%E5%9B%BD%E5%AF%BA).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A7%AB%E8%B7%AF%E3%82%BB%E3%83%B3%E3%83%88%E3%83%A9%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF](https://ja.wikipedia.org/wiki/%E5%A7%AB%E8%B7%AF%E3%82%BB%E3%83%B3%E3%83%88%E3%83%A9%E3%83%AB%E3%83%91%E3%83%BC%E3%82%AF).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%A7%AB%E8%B7%AF%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8](https://ja.wikipedia.org/wiki/%E5%A7%AB%E8%B7%AF%E5%B8%82%E7%AB%8B%E7%BE%8E%E8%A1%93%E9%A4%A8).
- Source (2026-12-20): [https://ja.wikipedia.org/wiki/%E5%AE%AE%E5%B4%8E%E5%B8%82%E3%83%95%E3%82%A7%E3%83%8B%E3%83%83%E3%82%AF%E3%82%B9%E8%87%AA%E7%84%B6%E5%8B%95%E7%89%A9%E5%9C%92](https://ja.wikipedia.org/wiki/%E5%AE%AE%E5%B4%8E%E5%B8%82%E3%83%95%E3%82%A7%E3%83%8B%E3%83%83%E3%82%AF%E3%82%B9%E8%87%AA%E7%84%B6%E5%8B%95%E7%89%A9%E5%9C%92).

### daisen-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### himeji-central-park

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### himeji-city-museum-of-art

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kato-shrine

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kitakyushu-city-museum-of-art

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### kurashiki-ivy-square

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### lalaport-tokyo-bay

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### miyazaki-city-phoenix-zoo

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### myokokuji-temple

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nagoya-city-archives

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### nakatajima-sand-dunes

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### osaka-museum-of-natural-history

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### osaka-science-museum

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### sanshu-asuke-yashiki

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

### shikemichi

- Changed paths: `wikipediaTitle`, `wikipediaUrl`, `wikipediaPageId`, `wikidataId`.

## 87. KAI-576 — Separate admission from optional products and seasonal charges

- Date: 2026-12-22.
- Reason: Distinguish the cost of visiting a place from optional products, rentals and dated exceptions.
- Related PR: [KAI-576 admission review](https://github.com/anee5h/trip-planner/pull/858) (Open).
- Canonical SHA-256: `0626f704ecd2` → `9f4b9e0310ab`.
- Revert: no.

- Source (2026-12-22): [https://daijuji.jp/access/](https://daijuji.jp/access/).
- Source (2026-12-22): [https://e-flowerpark.com/price/](https://e-flowerpark.com/price/).
- Source (2026-12-22): [https://gala.co.jp/winter/hours-pricing/](https://gala.co.jp/winter/hours-pricing/).
- Source (2026-12-22): [https://houkokuji.or.jp/guide/](https://houkokuji.or.jp/guide/).
- Source (2026-12-22): [https://hyogo-maikopark.jp/price/](https://hyogo-maikopark.jp/price/).
- Source (2026-12-22): [https://iwatake-mountain-resort.com/contact](https://iwatake-mountain-resort.com/contact).
- Source (2026-12-22): [https://oki-park.jp/shurijo/guide/](https://oki-park.jp/shurijo/guide/).
- Source (2026-12-22): [https://okurayama-jump.jp/faq/](https://okurayama-jump.jp/faq/).
- Source (2026-12-22): [https://oura-church.jp/guide-en/](https://oura-church.jp/guide-en/).
- Source (2026-12-22): [https://shimanami-cycle.or.jp/rental/rental](https://shimanami-cycle.or.jp/rental/rental).
- Source (2026-12-22): [https://takinopark.com/guide/fee/](https://takinopark.com/guide/fee/).
- Source (2026-12-22): [https://tanigawadake-joch.com/information/20261205/](https://tanigawadake-joch.com/information/20261205/).
- Source (2026-12-22): [https://toshogu.jp/pages/25](https://toshogu.jp/pages/25).
- Source (2026-12-22): [https://tsuruga-akarenga.jp/modules/info/index.php?action=PageView&page_id=5](https://tsuruga-akarenga.jp/modules/info/index.php?action=PageView&page_id=5).
- Source (2026-12-22): [https://www.awaodori-kaikan.jp/](https://www.awaodori-kaikan.jp/).
- Source (2026-12-22): [https://www.chusonji.or.jp/worship/](https://www.chusonji.or.jp/worship/).
- Source (2026-12-22): [https://www.city.hachinohe.aomori.jp/soshikikarasagasu/hakubutsukan/3865.html](https://www.city.hachinohe.aomori.jp/soshikikarasagasu/hakubutsukan/3865.html).
- Source (2026-12-22): [https://www.city.sado.niigata.jp/site/tokinomori/1161.html](https://www.city.sado.niigata.jp/site/tokinomori/1161.html).
- Source (2026-12-22): [https://www.city.sado.niigata.jp/site/tokinomori/89646.html](https://www.city.sado.niigata.jp/site/tokinomori/89646.html).
- Source (2026-12-22): [https://www.city.sakai.lg.jp/kanko/hakubutsukan/annai/kaikanzikan.html](https://www.city.sakai.lg.jp/kanko/hakubutsukan/annai/kaikanzikan.html).
- Source (2026-12-22): [https://www.city.shirakawa.fukushima.jp/page/page000397.html](https://www.city.shirakawa.fukushima.jp/page/page000397.html).
- Source (2026-12-22): [https://www.city.tendo.yamagata.jp/cityreport/shiho/20261101.pdf#page=17](https://www.city.tendo.yamagata.jp/cityreport/shiho/20261101.pdf#page=17).
- Source (2026-12-22): [https://www.city.tendo.yamagata.jp/tourism/shogi/shisetsu.html](https://www.city.tendo.yamagata.jp/tourism/shogi/shisetsu.html).
- Source (2026-12-22): [https://www.city.toyama.toyama.jp/etc/minzokumingei/guide.html](https://www.city.toyama.toyama.jp/etc/minzokumingei/guide.html).
- Source (2026-12-22): [https://www.hirosakipark.jp/price.html](https://www.hirosakipark.jp/price.html).
- Source (2026-12-22): [https://www.horyuji.or.jp/en/annai/](https://www.horyuji.or.jp/en/annai/).
- Source (2026-12-22): [https://www.iwagin-akarengakan.jp/redbrick/facility.html](https://www.iwagin-akarengakan.jp/redbrick/facility.html).
- Source (2026-12-22): [https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/000/900/r8d/zentai08-1001-r1.pdf#page=186](https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/000/900/r8d/zentai08-1001-r1.pdf#page=186).
- Source (2026-12-22): [https://www.shikisainooka.jp/about/guide/](https://www.shikisainooka.jp/about/guide/).
- Source (2026-12-22): [https://www.tenryuji.com/visit/](https://www.tenryuji.com/visit/).
- Source (2026-12-22): [https://www.tif.ne.jp/yamafuku/spot/](https://www.tif.ne.jp/yamafuku/spot/).
- Source (2026-12-22): [https://yakukan.jp/topics/17898.html](https://yakukan.jp/topics/17898.html).

### gala-yuzawa

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.optionalPaidComponents`.

### hiraizumi-chusonji-iwate

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### hirosaki-castle

- Changed paths: `admission.state`, `admission.cost.min`, `admission.checkedAt`, `admission.reasonCode`, `admission.seasonalRates`.

### hokokuji

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### horyuji-temple-nara

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### nagoya-port-tower

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### nikko-toshogu-shrine-tochigi

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### oura-church-nagasaki

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### shuri-castle-okinawa

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### sakai-city-museum

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### shiratani-unsuikyo-ravine

- Changed paths: `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### awa-odori-kaikan

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.optionalPaidComponents`.

### bank-of-iwate-red-brick

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### ne-castle-hachinohe

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### shirakawa-komine-castle

- Changed paths: `notes`, `content.en.notes`, `content.ja.notes`, `admission.state`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`.

### akashi-kaikyo-bridge

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.optionalPaidComponents`.

### shikisai-no-oka

- Changed paths: `admission.checkedAt`, `admission.seasonalRates`.

### tenryu-ji-kyoto

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### hakuba-iwatake-mountain-resort

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.optionalPaidComponents`.

### mt-tanigawa

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.optionalPaidComponents`.

### toyama-city-folkcraft-village

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### tsuruga-red-brick-warehouse

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### sado-toki-forest-park

- Changed paths: `admission.sourceUrls`, `admission.checkedAt`, `admission.regularPrice`, `admission.seasonalRates`.

### tendo-shogi-museum

- Changed paths: `admission.sourceUrls`, `admission.checkedAt`, `admission.seasonalRates`.

### onomichi-port-shimanami-cycling-segment

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.optionalPaidComponents`.

### hamamatsu-flower-park

- Changed paths: `admission.state`, `admission.reasonCode`, `admission.basis`, `admission.checkedAt`, `admission.seasonalRates`.

### daijuji-temple

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.

### takino-suzuran-hillside-national-park

- Changed paths: `admission.checkedAt`, `admission.seasonalRates`.

### okurayama-ski-jump-stadium-and-sapporo-winter-sports-museum

- Changed paths: `admission.state`, `admission.cost.kind`, `admission.cost.min`, `admission.cost.max`, `admission.scope`, `admission.basis`, `admission.sourceUrls`, `admission.checkedAt`, `admission.reasonCode`, `admission.optionalPaidComponents`.
