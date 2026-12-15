import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";

test("move an unfinished reading to make space without touching completed work", () => {
  const r = analyze(example);
  assert.equal(r.gaps.length, 0);
  assert.deepEqual(
    r.changes.map((x) => x.to),
    ["", "Kai", "Rin"],
  );
  assert.ok(r.finalAssignments.some((x) => x.reviewer === "Alex" && x.done));
  assert.ok(!r.finalAssignments.some((x) => x.reviewer === "Mia"));
});
test("completed readings cannot transfer", () => {
  const x = structuredClone(example);
  x.assignments[1].done = true;
  const r = analyze(x);
  assert.equal(r.gaps[0].application, "A");
  assert.equal(r.gaps[0].missing, 1);
});
test("prefer a direct eligible reader", () => {
  const x = structuredClone(example);
  x.reviewers[3].conflicts = "";
  const r = analyze(x);
  assert.equal(r.changes.length, 2);
  assert.equal(r.changes.at(-1).to, "Mia");
});
test("retained conflict requires review", () => {
  const x = structuredClone(example);
  x.reviewers[0].conflicts = "B";
  assert.equal(analyze(x).flags.length, 1);
});
test("unknown conflict reference is rejected", () => {
  const x = structuredClone(example);
  x.reviewers[2].conflicts = "C";
  assert.throws(() => analyze(x), /conflict/);
});

test("replaying an exported workspace preserves the original rows and result", () => {
  const copy = structuredClone(example);
  const first = analyze(copy);
  assert.deepEqual(copy, example);
  assert.deepEqual(analyze(JSON.parse(JSON.stringify(copy))), JSON.parse(JSON.stringify(first)));
});

test("Transferred conflicts and mismatches are separated from unresolved flags", () => {
  const x = structuredClone(example);
  x.reviewers[1].conflicts = "B";
  x.reviewers[1].skills = "Parks";
  const result = analyze(x);
  assert.equal(result.flags.length, 0);
  assert.equal(result.resolved.length, 2);
  assert.ok(result.resolved.every((r) => r.application === "B" && r.reviewer === "Rin"));
  assert.ok(result.finalAssignments.some((r) => r.application === "B" && r.reviewer === "Kai"));
  x.assignments[1].done = true;
  const retained = analyze(x);
  assert.equal(retained.resolved.length, 0);
  assert.equal(retained.flags.length, 2);
});

function longerPanel() {
  return {
    applications: ["A", "B", "C"].map((application) => ({ application, topic: application, required: 1 })),
    reviewers: ["A|B", "B|C", "C"].map((skills, i) => ({
      reviewer: "R" + i,
      active: true,
      skills,
      limit: 1,
      conflicts: "",
    })),
    assignments: ["B", "C"].map((application, i) => ({ application, reviewer: "R" + i, done: false })),
  };
}
test("Free capacity in reverse order before assigning the missing reader", () => {
  const r = analyze(longerPanel());
  assert.equal(r.gaps[0].application, "A");
  assert.deepEqual(
    r.chainSteps.map((c) => [c.application, c.from, c.to]),
    [
      ["C", "R1", "R2"],
      ["B", "R0", "R1"],
      ["A", "", "R0"],
    ],
  );
  assert.deepEqual(r.chainCoverage[0], {
    application: "A",
    required: 1,
    missingBefore: 1,
    restored: 1,
    missingAfter: 0,
    transfers: 2,
  });
});
test("A completed last review or conflicting replacement breaks the longer chain", () => {
  for (const why of ["done", "conflict", "withdrawn"]) {
    const x = longerPanel();
    if (why === "done") x.assignments[1].done = true;
    if (why === "conflict") x.reviewers[2].conflicts = "C";
    if (why === "withdrawn") x.reviewers[2].active = false;
    const r = analyze(x);
    assert.equal(r.chainCoverage[0].missingAfter, 1);
    assert.equal(r.chainSteps.length, 0);
    assert.equal(r.revisedAssignments.length, 2);
  }
});
test("Two vacancies cannot reuse the same reviewer or exceed any reader's limit", () => {
  const x = longerPanel();
  x.applications[0].required = 2;
  const r = analyze(x);
  assert.equal(r.chainCoverage[0].missingAfter, 1);
  assert.equal(new Set(r.revisedAssignments.map((x) => x.reviewer)).size, 3);
  assert.ok(r.revisedAssignments.every((a) => a.topicMatch && !a.declaredConflict && !a.overLimit));
  assert.ok(analyze(example).revisedAssignments.some((a) => a.reviewer === "Alex" && a.done));
});

test("Longer transfers clear only affected concerns and recalculate final workload", () => {
  const x = longerPanel();
  x.reviewers[0].conflicts = "B";
  x.reviewers[0].skills = "A";
  x.reviewers.push({ reviewer: "R3", active: false, skills: "Other", limit: 0, conflicts: "C" });
  x.assignments.push({ application: "C", reviewer: "R3", done: true });
  const r = analyze(x);
  assert.deepEqual(
    r.revisedLoads.map((t) => [t.reviewer, t.provisional, t.revised, t.completed]),
    [
      ["R0", 1, 1, 0],
      ["R1", 1, 1, 0],
      ["R2", 0, 1, 0],
      ["R3", 1, 1, 1],
    ],
  );
  assert.deepEqual(
    r.concernReview.filter((t) => t.status === "Cleared by chain").map((t) => [t.reviewer, t.repair, t.step]),
    [
      ["R0", 1, 2],
      ["R0", 1, 2],
    ],
  );
  assert.equal(r.concernReview.filter((t) => t.status === "Still flagged").length, 4);
  assert.equal(r.revisedLoads.at(-1).overLimit, true);
  x.assignments[0].done = true;
  assert.ok(analyze(x).concernReview.every((t) => t.status === "Still flagged"));
});
