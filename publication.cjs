"use strict";
const { execFileSync } = require("node:child_process");

// The five entries published before automation, verified against the first upload.
const initial = Object.freeze({
  stereo: "2026-12-12", axis: "2026-12-12", sample: "2026-12-12",
  frame: "2026-12-12", phone: "2026-12-12",
});
const stateRef = "refs/remotes/origin/pages-state";
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
const calendar = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
});

function checkLedger(dates) {
  if (!dates || Object.getPrototypeOf(dates) !== Object.prototype) throw Error("Invalid dates.json");
  for (const [id, day] of Object.entries(dates)) {
    if (!idPattern.test(id) || typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) {
      throw Error("Invalid publication date for " + id);
    }
  }
  for (const [id, day] of Object.entries(initial)) {
    if (dates[id] !== day) throw Error("Missing or altered original date for " + id);
  }
}

function planDates(works, previous, releaseTime) {
  checkLedger(previous);
  const dates = { ...previous };
  const active = {};
  const seen = new Set();
  const day = releaseTime && calendar.format(releaseTime);
  for (const {id} of works) {
    if (typeof id !== "string" || !idPattern.test(id)) throw Error("Invalid work id: " + id);
    if (seen.has(id)) throw Error("Duplicate work id: " + id);
    seen.add(id);
    // A local preview must never turn a draft into a publication.
    if (day && !Object.hasOwn(dates, id)) dates[id] = day;
    if (Object.hasOwn(dates, id)) active[id] = dates[id];
  }
  return { dates, active };
}

function git(args, cwd, input) {
  return execFileSync("git", args, {cwd, input, encoding:"utf8", windowsHide:true}).trim();
}

function loadHistory(cwd, release) {
  if (!release && !require("node:fs").existsSync(require("node:path").join(cwd, ".git"))) {
    return { parent: "", dates: initial };
  }
  if (release && git(["rev-parse","--is-shallow-repository"], cwd) !== "false") {
    throw Error("Fetch all branches before publishing.");
  }
  const parent = git(["for-each-ref","--format=%(objectname)",stateRef], cwd);
  if (!parent) return { parent: "", dates: initial };
  const dates = JSON.parse(git(["show", parent + ":dates.json"], cwd));
  checkLedger(dates);
  return { parent, dates };
}

// This runs only after deploy-pages succeeds. Commit one file on a separate branch.
// A normal fast-forward push rejects a stale writer without touching main.
function record(cwd, expectedParent, dates) {
  checkLedger(dates);
  const current = loadHistory(cwd, true);
  if (JSON.stringify(current.dates) === JSON.stringify(dates) && current.parent) return;
  if (expectedParent !== current.parent) throw Error("Newer publication history found. Re-run the release.");
  for (const [id, day] of Object.entries(current.dates)) {
    if (dates[id] !== day) throw Error("Refusing to change the first date of " + id);
  }
  const blob = git(["hash-object","-w","--stdin"], cwd, JSON.stringify(dates, null, 2) + "\n");
  const tree = git(["mktree"], cwd, "100644 blob " + blob + "\tdates.json\n");
  const parents = current.parent ? ["-p", current.parent] : [];
  const revision = git(["-c","user.name=github-actions[bot]",
    "-c","user.email=41898282+github-actions[bot]@users.noreply.github.com",
    "commit-tree",tree,...parents,"-m","Record first publication dates"], cwd);
  git(["push","origin",revision + ":refs/heads/pages-state"], cwd);
}

if (require.main === module) {
  if (process.argv[2] !== "record" || !process.env.RELEASE_DATES) throw Error("Missing successful release data");
  record(__dirname, process.env.STATE_PARENT || "", JSON.parse(process.env.RELEASE_DATES));
}
module.exports = { initial, planDates, loadHistory, record };
