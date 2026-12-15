# Panel Patch

Restore coverage after a reviewer withdraws from a community grant panel while retaining completed assignments.

A community grant panel loses one reviewer. Another suitable reader is full, but can move one unfinished application to a colleague. As panel chair, you need to see the smallest workable revision before approaching either person.

## Trace longer reviewer transfers

Added a separate review roster using longer chains of unfinished transfers to address remaining vacancies. If A needs a reader holding B, and the next reader holds C, move C to a third reader before transferring B and assigning A. A completed C blocks that route.

Added reviewer totals for the revised roster and a follow-up for every concern flagged on the provisional panel.

![Panel Patch offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `chainCoverage` in Results. Compare missingBefore and missingAfter. Read chainSteps in repair and step order, then inspect revisedAssignments for retained conflicts and workload flags.

Check revisedLoads for new totals, completed work and spare capacity. In concernReview use the repair and step numbers to find the transfer that cleared a concern.

Each repair uses a shortest available chain. The combined plan may involve more changes than a complete reallocation, and existing flags still need review. Flag status reflects the revised roster only. Retained completed reviews can still exceed limits or need conflict review.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**Kai can review parks proposals** — Kai adds Parks to their skills and can take application A directly. Rin keeps B, so the plan needs no transfer of an unfinished review.

Choose **Compare examples** to load the second case and inspect `changes`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Review the remaining flags against final assignments. The resolved list identifies conflicts or topic mismatches cleared by a transfer.

## Input reference

- **`reviewers`** · Enter a unique reviewer alias, active boolean, skills as topic labels separated by |, limit in total reviews and conflicts as application codes separated by | or blank.
  
  Headers — `reviewer`, `active`, `skills`, `limit`, `conflicts`
- **`applications`** · Each application code has a single topic and required as a positive count of independent readers.
  
  Headers — `application`, `topic`, `required`
- **`assignments`** · One application and reviewer pair per assigned reading, with done as a boolean. Completed reviews count even after withdrawal.
  
  Headers — `application`, `reviewer`, `done`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `revisedLoads` · 4 sample rows
- `concernReview` · 0 sample rows
- `changes` · 3 sample rows
- `loads` · 4 sample rows
- `gaps` · 0 sample rows
- `flags` · 0 sample rows
- `finalAssignments` · 3 sample rows
- `resolved` · 0 sample rows
- `chainCoverage` · 2 sample rows
- `chainSteps` · 0 sample rows
- `revisedAssignments` · 3 sample rows

First row of `chainCoverage` from the included example

```json
{
  "application": "A",
  "required": 1,
  "missingBefore": 0,
  "restored": 0,
  "missingAfter": 0,
  "transfers": 0
}
```

Inspect changes for proposed transfers, loads for adjusted counts, gaps for vacancies and flags for existing conflicts. Remove a proposed backup to compare alternatives before inviting reviewers.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv chainCoverage
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace reviewers=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `panel-patch --demo`. Remove it with `npm uninstall --global panel-patch`.

## Method and limits

Retain completed work and active assignments, flagging existing conflicts for review. Remove withdrawn unfinished readings. For each vacancy in application order try a direct eligible reader, then moving one unfinished assignment from a full eligible reader to a qualified colleague. Exclude conflicts and duplicate readers. Prefer fewer moves, lower resulting peak workload and then input order. Limit to 50 readers and 200 assignments.

Only declared conflicts and exact topic matches are available. Longer chains may exist. Previously completed work requires the chair’s judgment.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
