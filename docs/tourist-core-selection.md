# Tourist core selection review (KAI-457)

Generate a review draft from the canonical catalogue:

```sh
npx tsx scripts/reporting/tourist-core-selection.ts > /tmp/tourist-core.json
```

The report gives one decision and reason per catalogue place. A candidate
needs published or verified status, verified admission or explicit
inapplicability, and a resolved arrival. A confirmed UNESCO property, a
major or flagship place, or a canonical arrival hub qualifies for the
candidate pool. Arrival hubs are used as the initial key-city candidates.

The selector takes up to two eligible places from every prefecture before
filling the remaining slots up to 300. Flagships, confirmed UNESCO places
and major places are prioritized within each pass. Preferred-season counts
use existing `bestMonths`; they can overlap and omit places without a
preferred month. Use the prefecture gaps, season counts and per-place
exclusions to guide manual review and source collection.

Approve the final list before KAI-456 writes any tier fields. This report
does not change the catalogue or use traffic data.
