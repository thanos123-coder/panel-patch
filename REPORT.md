# Panel Patch

Community operations · Product report · Version 0.2.0 · 15 December 2026

**Restore coverage after a reviewer withdraws from a community grant panel while retaining completed assignments.**

## Who would open it

A community grant panel loses one reviewer. Another suitable reader is full, but can move one unfinished application to a colleague. As panel chair, you need to see the smallest workable revision before approaching either person.

## Trace longer reviewer transfers

Panel Patch can replace a withdrawn reviewer directly or by transferring one unfinished reading. A chair may still see an apparent staffing gap when the only qualified replacement is full and their colleague is also full, even though a third colleague could absorb the last assignment.

Added a separate review roster using longer chains of unfinished transfers to address remaining vacancies.

Select `chainCoverage` in **Results**. Compare missingBefore and missingAfter. Read chainSteps in repair and step order, then inspect revisedAssignments for retained conflicts and workload flags.

**Worked example** — If A needs a reader holding B, and the next reader holds C, move C to a third reader before transferring B and assigning A. A completed C blocks that route.

## Research and comparison

* [Minnesota · Grant reviewer selection and engagement guidance](https://mn.gov/grants/assets/GDC_GrantReviewerGuidanceDocument_2025-11-01_tcm1093-749636.pdf#page=11) — The guidance calls for attention to relevant reviewer expertise and processes for managing conflicts. A change must check the eligibility of every new recipient in the chain.

* [OpenReview · Modifying proposed assignments](https://docs.openreview.net/how-to-guides/paper-matching-and-assignment/how-to-do-automatic-assignments/how-to-modify-the-proposed-assignments) — The assignment editor distinguishes conflicts on assigned and unassigned pairs and lets chairs adjust the proposed matches. A chair needs to see each assignment to remove and each to add.

A chair could inspect eligibility and try handoffs in an assignment editor. The existing direct and one-transfer rule limits disruption. A second search can show the shortest available multi-transfer continuation without rewriting the original plan.

## Design and verification for version 0.2

Add a longer-chain repair list for unresolved readings. Give the sequence of transfers in the order the chair could make them, the newly covered application and any remaining gap. Keep completed work and the original recommendations visible.

Starting from the provisional panel, search from a missing reading to eligible active reviewers. For a full reviewer, traverse only their unfinished readings to possible replacements. Exclude declared conflicts, duplicate readers and over-limit recipients. Stop at a reviewer with room. Apply the chain backwards on a separate roster and repeat with updated loads. Breadth-first search favors fewer transfers per recovery.

**Check this case** — A is vacant. Its only eligible reader holds B, the next reader holds C, and a third reader can take C. Move C first, then B, then fill A. If C is completed or the third reader declares a conflict with C, the example remains unresolved.

Retained assignments may already carry flags requiring chair review. Shortest individual repairs do not necessarily minimize total disruption across the panel.

**Implementation limits** — Each repair uses a shortest available chain. The combined plan may involve more changes than a complete reallocation, and existing flags still need review.

## Follow-up review

Added reviewer totals for the revised roster and a follow-up for every concern flagged on the provisional panel.

Check revisedLoads for new totals, completed work and spare capacity. In concernReview use the repair and step numbers to find the transfer that cleared a concern.

**Regression case** — A chain moving B from R0 clears its conflict and topic mismatch at step two. R2 gains one reading while R3’s completed, over-limit reading stays flagged.

Flag status reflects the revised roster only. Retained completed reviews can still exceed limits or need conflict review.

## Alternate example · Kai can review parks proposals

Kai adds Parks to their skills and can take application A directly. Rin keeps B, so the plan needs no transfer of an unfinished review.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `changes` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Review the remaining flags against final assignments. The resolved list identifies conflicts or topic mismatches cleared by a transfer.

## Why build a separate tool

Freeze completed reviews, exclude declared conflicts and compare direct replacements with one-step reassignment chains by expertise, workload and the number of people disrupted.

Try that task with [openreview/openreview-matcher](https://github.com/openreview/openreview-matcher) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`reviewer assignment stars:>=1000`](https://github.com/search?type=repositories&q=reviewer+assignment+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`reviewer assignment in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=reviewer+assignment+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`reviewers`** — Enter a unique reviewer alias, active boolean, skills as topic labels separated by |, limit in total reviews and conflicts as application codes separated by | or blank.

* **`applications`** — Each application code has a single topic and required as a positive count of independent readers.

* **`assignments`** — One application and reviewer pair per assigned reading, with done as a boolean. Completed reviews count even after withdrawal.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Retain completed work and active assignments, flagging existing conflicts for review. Remove withdrawn unfinished readings. For each vacancy in application order try a direct eligible reader, then moving one unfinished assignment from a full eligible reader to a qualified colleague. Exclude conflicts and duplicate readers. Prefer fewer moves, lower resulting peak workload and then input order. Limit to 50 readers and 200 assignments.

## What to do with the result

Inspect changes for proposed transfers, loads for adjusted counts, gaps for vacancies and flags for existing conflicts. Remove a proposed backup to compare alternatives before inviting reviewers.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`reviewers`** — `reviewer` (string), `active` (boolean), `skills` (string), `limit` (number), `conflicts` (string)

* **`applications`** — `application` (string), `topic` (string), `required` (number)

* **`assignments`** — `application` (string), `reviewer` (string), `done` (boolean)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`revisedLoads`** · 4 → 4 rows. `reviewer`, `active`, `limit`, `provisional`, `revised`, `change`, `completed`, `unfinished`, `spare`, `overLimit`.

* **`concernReview`** · 0 → 0 rows. Empty in both examples.

* **`changes`** · 3 → 2 rows. `application`, `from`, `to`, `reason`.

* **`loads`** · 4 → 4 rows. `reviewer`, `active`, `before`, `after`, `limit`.

* **`gaps`** · 0 → 0 rows. Empty in both examples.

* **`flags`** · 0 → 0 rows. Empty in both examples.

* **`finalAssignments`** · 3 → 3 rows. `application`, `reviewer`, `done`.

* **`resolved`** · 0 → 0 rows. Empty in both examples.

* **`chainCoverage`** · 2 → 2 rows. `application`, `required`, `missingBefore`, `restored`, `missingAfter`, `transfers`.

* **`chainSteps`** · 0 → 0 rows. Empty in both examples.

* **`revisedAssignments`** · 3 → 3 rows. `application`, `reviewer`, `done`, `declaredConflict`, `topicMatch`, `overLimit`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Only declared conflicts and exact topic matches are available. Longer chains may exist. Previously completed work requires the chair’s judgment.

## Acceptance cases

A full reader with one transferable reading can fill a vacancy through a colleague. A completed reading never moves. A conflicted reader receives no new assignment.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Move an unfinished reading to make space without touching completed work
* Completed readings cannot transfer
* Prefer a direct eligible reader
* Retained conflict requires review
* Unknown conflict reference is rejected
* Replaying an exported workspace preserves the original rows and result
* Transferred conflicts and mismatches are separated from unresolved flags
* Free capacity in reverse order before assigning the missing reader
* A completed last review or conflicting replacement breaks the longer chain
* Two vacancies cannot reuse the same reviewer or exceed any reader's limit
* Longer transfers clear only affected concerns and recalculate final workload

## Pilot before broader release

Replay a withdrawal and compare vacancies left and readers contacted against the panel secretary’s manual revision.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
