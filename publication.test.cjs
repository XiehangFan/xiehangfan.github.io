"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { initial, planDates, loadHistory, record } = require("./publication.cjs");

test("only release builds date new IDs, using the calendar in Shanghai", () => {
  const items = [{id:"axis"}, {id:"field-01", uploadedOn:"1999-01-01"}];
  assert.deepEqual(planDates(items, initial).active, {axis:"2026-12-12"});
  const earlier = planDates(items, initial, new Date("2027-01-03T15:59:59Z"));
  const later = planDates(items, initial, new Date("2027-01-03T16:00:00Z"));
  assert.equal(earlier.active["field-01"], "2027-01-03");
  assert.equal(later.active["field-01"], "2027-01-04");
  assert.equal(later.active.axis, "2026-12-12");
  assert.equal(initial["field-01"], undefined);
});

test("renaming a title, reordering, removing and restoring keep first dates", () => {
  const first = planDates([{id:"a"},{id:"b"}], initial, new Date("2027-02-01"));
  const hide = planDates([{id:"b",title:"edited"}], first.dates, new Date("2027-04-26"));
  assert.deepEqual(hide.active, {b:"2027-02-01"});
  const again = planDates([{id:"b"},{id:"a"},{id:"c"}], hide.dates, new Date("2027-09-03"));
  assert.deepEqual(again.active, {b:"2027-02-01",a:"2027-02-01",c:"2027-09-03"});
});

test("invalid history and duplicate or malformed IDs stop the release", () => {
  assert.throws(() => planDates([{id:"x"},{id:"x"}],initial), /Duplicate/);
  assert.throws(() => planDates([{id:"bad/id"}],initial), /Invalid work id/);
  assert.throws(() => planDates([],{...initial, x:"2027-02-29"}), /Invalid publication date/);
  assert.throws(() => planDates([],{}), /Missing/);
});

test("a successful deployment alone advances an isolated history branch", t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wave-notes-test-"));
  t.after(() => {
    if (path.dirname(tmp) === path.resolve(os.tmpdir()) && path.basename(tmp).startsWith("wave-notes-test-"))
      fs.rmSync(tmp, {recursive:true, force:true, maxRetries:3});
  });
  const remote = path.join(tmp,"remote.git");
  const cwd = path.join(tmp,"author");
  const git = (...args) => execFileSync("git",args,{cwd:fs.existsSync(cwd)?cwd:tmp,encoding:"utf8"}).trim();
  git("init","--bare","--initial-branch=main",remote);
  git("init","--initial-branch=main",cwd);
  git("remote","add","origin",remote);
  git("-c","user.name=Test","-c","user.email=test@example.org","commit","--allow-empty","-m","main");
  const head = git("rev-parse","HEAD");
  const before = loadHistory(cwd,true);
  assert.equal(before.parent,"");
  const draft = [{id:"field"}];
  planDates(draft,before.dates,new Date("2027-02-01"));
  assert.equal(loadHistory(cwd,true).dates.field,undefined);
  const success = planDates(draft,before.dates,new Date("2027-02-03"));
  record(cwd,before.parent,success.dates);
  const saved = loadHistory(cwd,true);
  assert.equal(saved.dates.field,"2027-02-03");
  assert.equal(git("ls-tree","--name-only",saved.parent),"dates.json");
  record(cwd,saved.parent,saved.dates);
  assert.equal(loadHistory(cwd,true).parent,saved.parent);
  assert.throws(()=>record(cwd,"",initial),/Newer/);
  assert.throws(()=>record(cwd,saved.parent,initial),/Refusing/);
  record(cwd,saved.parent,{...saved.dates,lake:"2027-02-10"});
  assert.equal(git("rev-parse","HEAD"),head);
  assert.equal(git("rev-parse","origin/pages-state^"),saved.parent);
  assert.equal(git("status","--porcelain"),"");
});
