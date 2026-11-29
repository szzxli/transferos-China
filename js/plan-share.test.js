"use strict";
var assert = require("assert");
var PlanShare = require("./plan-share.js");

var track = {
  meta: { school: "deanza", uc: "UC Davis", major: "Computer Science, B.S.", year: "2026-2027", name: "不应进入链接" },
  pace: "2yr",
  plan: [
    { name: "Fall", units: 9, courses: [
      { code: "MATH 1A", title: "Calculus", units: 5 },
      { code: "CIS 22A", title: "Beginning Programming Methodologies in C++", units: 4, alt: "CIS 22B" }
    ] },
    { name: "Winter", units: 5, courses: [
      { code: "MATH 1B", title: "Calculus", units: 5 }
    ] }
  ],
  total: 14,
  ts: 123,
  gpa: 3.67,
  coach: { gpa: { 0: "3.67" }, status: { 0: "done" }, notes: { 0: "private" } }
};

var plan = PlanShare.planFromTrack(track);
assert(plan, "planFromTrack should sanitize a saved track");
assert.strictEqual(plan.uc, "UC Davis");
assert.strictEqual(plan.major, "Computer Science, B.S.");
assert.strictEqual(plan.pace, "2yr");
assert.strictEqual(plan.terms.length, 2);
assert.strictEqual(plan.terms[0].courses[1].alt, "CIS 22B");

var encoded = PlanShare.encodePlan(plan);
assert(encoded, "encodePlan should return a payload");
var decodedPayload = JSON.parse(Buffer.from(encoded.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
assert.deepStrictEqual(Object.keys(decodedPayload).sort(), ["major", "pace", "terms", "uc", "v"]);
var payloadText = JSON.stringify(decodedPayload).toLowerCase();
["gpa", "coach", "status", "notes", "name", "3.67", "private"].forEach(function (bad) {
  assert.strictEqual(payloadText.indexOf(bad), -1, "payload must not contain " + bad);
});

var roundTrip = PlanShare.decodePlan(encoded);
assert.deepStrictEqual(roundTrip, plan, "encode/decode round-trip should preserve the sanitized plan");

var url = PlanShare.buildShareUrl("https://zhuanuc.com/planning.html?nocount=1&ref=xhs#sec-coach", plan);
assert(url.indexOf("ref=seo-plan-share") >= 0, "share URL should carry seo-plan-share ref");
assert.strictEqual(url.indexOf("nocount"), -1, "share URL should not carry nocount");
assert(url.indexOf("#plan=") >= 0, "share URL should carry the plan in the hash");
assert.deepStrictEqual(PlanShare.parseShareUrl(url), plan, "parseShareUrl should restore the plan");

var restoredTrack = PlanShare.trackFromPlan(roundTrip, 456);
assert.strictEqual(restoredTrack.meta.uc, "UC Davis");
assert.strictEqual(restoredTrack.meta.major, "Computer Science, B.S.");
assert.strictEqual(restoredTrack.pace, "2yr");
assert.strictEqual(restoredTrack.total, 14);
assert.strictEqual(restoredTrack.plan[0].units, 9);
assert.strictEqual(Object.prototype.hasOwnProperty.call(restoredTrack, "gpa"), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(restoredTrack, "coach"), false);

var other = PlanShare.sanitizePlan({
  uc: "UC Berkeley", major: "Computer Science, B.S.", pace: "1yr",
  terms: [{ name: "Fall", courses: [{ code: "MATH 1A", title: "Calculus", units: 5 }] }]
});
assert.strictEqual(PlanShare.decideShareAction(null, plan), "apply");
assert.strictEqual(PlanShare.decideShareAction(plan, plan), "same");
assert.strictEqual(PlanShare.decideShareAction(plan, other), "confirm");
assert.strictEqual(PlanShare.decideShareAction(plan, null), "invalid");
assert.strictEqual(PlanShare.decodePlan("not-a-plan"), null);
assert.strictEqual(PlanShare.sanitizePlan({ uc: "UC Davis", major: "CS", pace: "3yr", terms: [] }), null);

console.log("plan-share tests passed");
