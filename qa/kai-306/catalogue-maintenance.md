# Catalogue maintenance ledger entries

Use a `catalogue-maintenance` entry when a reviewed data change affects a
destination outside the frozen KAI-306 audit cohort. Keep edits to the
canonical catalogue and generated destination details in the data PR. This
tooling PR adds no maintenance entry and changes no catalogue data.

## Author a maintenance entry

1. Edit `src/shared/data/destinations-index.json` and run
   `npm run sync-destination-details`.
2. Save the canonical snapshots before and after the edit. For example:

   ```sh
   git show <base-commit>:src/shared/data/destinations-index.json > /tmp/kai306-before.json
   cp src/shared/data/destinations-index.json /tmp/kai306-after.json
   ```

3. Generate the hashes and ready-to-paste records for the changed IDs:

   ```sh
   node scripts/audit/kai-306-follow-up-diff.mjs --maintenance \
     /tmp/kai306-before.json /tmp/kai306-after.json id-one,id-two
   ```

   The output includes `kind`, `beforeCanonicalSha256`,
   `afterCanonicalSha256`, and `records`. Add a ledger `id`, the next shared
   `sequence`, `date`, `title`, `baseCommit`, `pr`, a non-empty `reason`,
   `sources`, `validation`, and those generated fields. Sources may be empty;
   each listed source must have an HTTPS `url` and ISO `checkedOn` date.

4. Append the entry to `qa/kai-306/follow-up-ledger.json`. Do not edit or
   reorder earlier entries. Run `npm run audit:kai-306`; the ledger check
   verifies the hash chain and that generated detail files match canonical.

For a correction that needs to be undone, restore the earlier canonical values,
run `npm run sync-destination-details`, then generate the inverse record with
`--maintenance ... --reverts <earlier-maintenance-entry-id>`. Append that as a
new entry. The audit requires it to exactly reverse the referenced record set,
field paths, values, presence flags, and parent key order; it does not remove
or edit the old entry.

For a whole-record addition or removal, pass the added/removed ID as well. Its
record carries one whole-record change with an empty `path`, the full record in
`before` or `after`, and the `arrayIndex` where it sits in the added/removed
snapshot. The reverse replay removes or reinserts the record at that index.

## KAI-338 data follow-up

The next data PR should review the 11 current reservation-placeholder records
below, make only source-supported canonical edits, regenerate detail files,
and append one `catalogue-maintenance` entry. Run the generator on snapshots
from the change's base commit and final canonical file, then run
`npm run audit:kai-306` before requesting review. Do not use a made-up source or
infer reservation requirements when official guidance does not establish them.

- `kusatsu-yubatake` — Yubatake
- `sainokawara-park` — Sainokawara Park
- `mt-tanigawa` — Mount Tanigawa
- `takaragawa-onsen` — Takaragawa Onsen Osenkaku
- `lake-haruna` — Lake Haruna
- `haruna-shrine` — Haruna Shrine
- `lake-okushima` — Lake Okushima
- `fukiware-falls` — Fukiware Falls
- `usui-third-bridge` — Usui Third Bridge
- `shorinzan-darumaji` — Shorinzan Darumaji Temple
- `onioshidashi-park` — Onioshidashi Park
