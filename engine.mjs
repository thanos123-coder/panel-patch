function ok(test, message) {
  if (!test) throw new Error(message);
}
function label(value, field) {
  ok(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 120 &&
      !/[|\u0000-\u001f]/.test(value),
    field + " must be a nonblank label of at most 120 characters, without edge spaces or pipes",
  );
}
function whole(value, field, min = 0, max = 1000000) {
  ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    field + " must be a whole number between " + min + " and " + max,
  );
}
function rows(data, table, fields, max, min = 0) {
  ok(
    Array.isArray(data) && data.length >= min && data.length <= max,
    table + " requires " + min + " to " + max + " rows",
  );
  let seen = new Set();
  for (const line of data) {
    for (const name of fields) label(line[name], table + "." + name);
    const id = fields.map((f) => line[f]).join("|");
    ok(!seen.has(id), "Duplicate " + table + " key " + id);
    seen.add(id);
  }
}
function list(text, field, optional = false, max = 100) {
  if (optional && text === "") return [];
  ok(typeof text === "string" && text.length <= max * 124, field + " list is too long");
  const tokens = text.split("|").map((x) => x.trim());
  ok(tokens.length <= max, field + " allows " + max + " entries");
  for (const token of tokens) label(token, field);
  ok(new Set(tokens).size === tokens.length, "Duplicate entry in " + field);
  return tokens;
}
function bool(value, field) {
  ok(typeof value === "boolean", field + " must be true or false");
}

export const example = {
  reviewers: [
    { reviewer: "Alex", active: false, skills: "Parks|Library", limit: 2, conflicts: "" },
    { reviewer: "Rin", active: true, skills: "Parks|Library", limit: 1, conflicts: "" },
    { reviewer: "Kai", active: true, skills: "Library", limit: 2, conflicts: "" },
    { reviewer: "Mia", active: true, skills: "Parks", limit: 2, conflicts: "A" },
  ],
  applications: [
    { application: "A", topic: "Parks", required: 1 },
    { application: "B", topic: "Library", required: 2 },
  ],
  assignments: [
    { application: "A", reviewer: "Alex", done: false },
    { application: "B", reviewer: "Rin", done: false },
    { application: "B", reviewer: "Alex", done: true },
  ],
};
export function analyze({ reviewers, applications, assignments }) {
  rows(reviewers, "reviewers", ["reviewer"], 50);
  rows(applications, "applications", ["application"], 200, 1);
  rows(assignments, "assignments", ["application", "reviewer"], 200);
  const apps = new Map(),
    people = new Map(),
    changes = [],
    flags = [],
    resolved = [],
    gaps = [],
    finalAssignments = [];
  let total = 0;
  for (const a of applications) {
    label(a.topic, "topic");
    whole(a.required, "required", 1, 50);
    total += a.required;
    apps.set(a.application, { ...a, readers: new Map() });
  }
  ok(total <= 200, "At most 200 required readings per panel");
  for (const r of reviewers) {
    bool(r.active, "active");
    whole(r.limit, "limit");
    const conflicts = new Set(list(r.conflicts, "conflicts", true, 200));
    for (const id of conflicts) ok(apps.has(id), "Unknown conflict application " + id);
    people.set(r.reviewer, {
      ...r,
      tags: new Set(list(r.skills, "skills")),
      excluded: conflicts,
      work: new Set(),
      before: 0,
    });
  }
  function add(r, a, done) {
    r.work.add(a);
    a.readers.set(r, done);
  }
  for (const x of assignments) {
    const a = apps.get(x.application),
      r = people.get(x.reviewer);
    ok(a && r, "Unknown reviewer or application in assignments");
    bool(x.done, "done");
    r.before++;
    if (!x.done && !r.active) {
      changes.push({ application: a.application, from: r.reviewer, to: "", reason: "Withdrawn" });
      continue;
    }
    add(r, a, x.done);
  }
  const roster = [...people.values()];
  function eligible(r, a) {
    return r.active && r.tags.has(a.topic) && !r.excluded.has(a.application) && !a.readers.has(r);
  }
  // Only the receiving reader's total increases in a one-step chain.
  for (const a of apps.values()) {
    if (a.readers.size > a.required)
      flags.push({
        application: a.application,
        reviewer: "",
        issue: "More retained readings than requested",
      });
    while (a.readers.size < a.required) {
      const peak = Math.max(0, ...roster.map((r) => r.work.size));
      let best = null;
      function consider(lead, other, receiver) {
        const score = Math.max(peak, receiver.work.size + 1);
        if (!best || score < best.score) best = { lead, other, receiver, score };
      }
      for (const r of roster) if (eligible(r, a) && r.work.size < r.limit) consider(r, null, r);
      if (!best) {
        for (const r of roster) {
          if (!eligible(r, a) || r.work.size !== r.limit) continue;
          for (const b of r.work) {
            if (b.readers.get(r)) continue;
            for (const s of roster) if (eligible(s, b) && s.work.size < s.limit) consider(r, b, s);
          }
        }
      }
      if (!best) {
        gaps.push({
          application: a.application,
          topic: a.topic,
          missing: a.required - a.readers.size,
          reason: "No direct or single-transfer fit",
        });
        break;
      }
      const { lead, other, receiver } = best;
      if (other) {
        lead.work.delete(other);
        other.readers.delete(lead);
        add(receiver, other, false);
        changes.push({
          application: other.application,
          from: lead.reviewer,
          to: receiver.reviewer,
          reason: "Free capacity",
        });
      }
      add(lead, a, false);
      changes.push({ application: a.application, from: "", to: lead.reviewer, reason: "Fill vacancy" });
    }
  }
  for (const a of apps.values())
    for (const [r, done] of a.readers)
      finalAssignments.push({ application: a.application, reviewer: r.reviewer, done });
  // An unfinished reading may have changed hands during a later repair.
  for (const { application, reviewer, done } of assignments) {
    const r = people.get(reviewer),
      a = apps.get(application);
    if (!r.active && !done) continue;
    const retained = a.readers.has(r);
    const target = retained ? flags : resolved;
    if (r.excluded.has(application))
      target.push({
        application,
        reviewer,
        issue: retained ? "Declared conflict on retained reading" : "Conflict resolved by transfer",
      });
    if (!r.tags.has(a.topic))
      target.push({
        application,
        reviewer,
        issue: retained ? "Review topic match" : "Topic mismatch resolved by transfer",
      });
  }
  const loads = roster.map((r) => {
    if (r.work.size > r.limit)
      flags.push({ application: "", reviewer: r.reviewer, issue: "Existing load exceeds limit" });
    return { reviewer: r.reviewer, active: r.active, before: r.before, after: r.work.size, limit: r.limit };
  });
  // Explore additional paths on a separate roster. An application can gain
  // a reader, or a full reader can give up an unfinished application.
  const readers = new Map([...apps.values()].map((a) => [a, new Map(a.readers)]));
  const work = new Map(roster.map((r) => [r, new Set(r.work)]));
  const chainSteps = [],
    chainCoverage = [],
    revisedAssignments = [];
  function findPath(start) {
    const fromReader = new Map(),
      fromApplication = new Map([[start, null]]);
    const queue = [start];
    for (const a of queue) {
      for (const r of roster) {
        if (
          !r.active ||
          !r.tags.has(a.topic) ||
          r.excluded.has(a.application) ||
          readers.get(a).has(r) ||
          fromReader.has(r) ||
          work.get(r).size > r.limit
        )
          continue;
        fromReader.set(r, a);
        if (work.get(r).size < r.limit) {
          const path = [];
          for (let to = r; to; ) {
            const app = fromReader.get(to),
              from = fromApplication.get(app);
            path.push({ app, from, to });
            to = from;
          }
          return path;
        }
        for (const other of work.get(r)) {
          if (readers.get(other).get(r) || fromApplication.has(other)) continue;
          fromApplication.set(other, r);
          queue.push(other);
        }
      }
    }
    return null;
  }
  let repair = 0;
  for (const a of apps.values()) {
    const missingBefore = Math.max(0, a.required - readers.get(a).size);
    while (readers.get(a).size < a.required) {
      const path = findPath(a);
      if (!path) break;
      repair++;
      for (const [index, { app, from, to }] of path.entries()) {
        if (from) {
          work.get(from).delete(app);
          readers.get(app).delete(from);
        }
        work.get(to).add(app);
        readers.get(app).set(to, false);
        chainSteps.push({
          repair,
          step: index + 1,
          restore: a.application,
          application: app.application,
          from: from?.reviewer ?? "",
          to: to.reviewer,
          action: from ? "Transfer unfinished review" : "Fill vacancy",
        });
      }
    }
    const missingAfter = Math.max(0, a.required - readers.get(a).size);
    chainCoverage.push({
      application: a.application,
      required: a.required,
      missingBefore,
      restored: missingBefore - missingAfter,
      missingAfter,
      transfers: chainSteps.filter((x) => x.restore === a.application && x.from).length,
    });
  }
  for (const [a, assigned] of readers)
    for (const [r, done] of assigned)
      revisedAssignments.push({
        application: a.application,
        reviewer: r.reviewer,
        done,
        declaredConflict: r.excluded.has(a.application),
        topicMatch: r.tags.has(a.topic),
        overLimit: work.get(r).size > r.limit,
      });
  const revisedLoads = roster.map((r) => {
    const assigned = work.get(r);
    const completed = [...assigned].filter((a) => readers.get(a).get(r)).length;
    return {
      reviewer: r.reviewer,
      active: r.active,
      limit: r.limit,
      provisional: r.work.size,
      revised: assigned.size,
      change: assigned.size - r.work.size,
      completed,
      unfinished: assigned.size - completed,
      spare: r.active ? Math.max(0, r.limit - assigned.size) : 0,
      overLimit: assigned.size > r.limit,
    };
  });
  const concernReview = flags.map((flag) => {
    const a = apps.get(flag.application),
      r = people.get(flag.reviewer);
    // Transfers never assign a new mismatch. A pair-specific concern
    // remains only while that same reviewer still holds that application.
    const persists = !a
      ? work.get(r).size > r.limit
      : !r
        ? readers.get(a).size > a.required
        : readers.get(a).has(r);
    const transfer =
      !persists && a && r
        ? chainSteps.find((step) => step.from === r.reviewer && step.application === a.application)
        : null;
    return {
      ...flag,
      status: persists ? "Still flagged" : "Cleared by chain",
      repair: transfer?.repair ?? "",
      step: transfer?.step ?? "",
    };
  });
  return {
    revisedLoads,
    concernReview,
    changes,
    loads,
    gaps,
    flags,
    finalAssignments,
    resolved,
    chainCoverage,
    chainSteps,
    revisedAssignments,
  };
}
