import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");

test("the page stops waiting after a minute instead of hanging", () => {
  assert.match(app, /var API_TIMEOUT_MS = 60000;/);
  assert.match(app, /new AbortController\(\)/);
  assert.match(app, /setTimeout\(function \(\) \{ controller\.abort\(\); \}, API_TIMEOUT_MS\)/);
  assert.match(app, /options\.signal = controller\.signal;/);
});

test("a timeout says what happened and asks the student to retry", () => {
  assert.match(app, /err\.name === "AbortError"/);
  assert.match(app, /That took too long, so I stopped waiting\. Please try again\./);
  // a plain connection failure keeps its own, different message
  assert.match(app, /Could not connect\. Please try again\./);
});

test("the timer is cleared once the request settles", () => {
  assert.equal((app.match(/clearTimeout\(timer\)/g) || []).length, 2);
});

test("app.js still parses", () => {
  assert.doesNotThrow(() => new Function(app));
});

// Behavioural checks: lift apiPost out of app.js and run it with a
// stubbed fetch, so the timeout paths are exercised, not just grepped.
function loadApiPost(fetchStub) {
  const start = app.indexOf("var API_TIMEOUT_MS");
  const end = app.indexOf("// State", start);
  assert.ok(start >= 0 && end > start, "apiPost block found");
  const block = app.slice(start, end).replace(/\/\/ =+\s*$/, "");
  const factory = new Function(
    "API_BASE", "API_KEY", "fetch",
    block + "\nreturn apiPost;"
  );
  return factory("https://api.example", "", fetchStub);
}

const abortError = () => Object.assign(new Error("aborted"), { name: "AbortError" });

test("a timeout while the answer is still arriving still says it took too long", async () => {
  const apiPost = loadApiPost(async () => ({
    ok: true, status: 200,
    json: async () => { throw abortError(); },
  }));
  await assert.rejects(apiPost("/api/explain", {}), /That took too long/);
});

test("a timeout before any answer says it took too long", async () => {
  const apiPost = loadApiPost(async () => { throw abortError(); });
  await assert.rejects(apiPost("/api/explain", {}), /That took too long/);
});

test("an unreadable answer body is still treated as empty, not a timeout", async () => {
  const apiPost = loadApiPost(async () => ({
    ok: true, status: 200,
    json: async () => { throw new SyntaxError("not json"); },
  }));
  assert.equal(await apiPost("/api/explain", {}), null);
});

test("a validation failure shows the problems, not raw JSON", async () => {
  const apiPost = loadApiPost(async () => ({
    ok: false, status: 422,
    json: async () => ({ detail: [
      { loc: ["body", "question"], msg: "Question is too short." },
      { loc: ["body", "mode"], msg: "Pick a mode first." },
    ] }),
  }));
  await assert.rejects(apiPost("/api/explain", {}), (err) => {
    assert.equal(err.message, "Question is too short. Pick a mode first.");
    return true;
  });
});

test("a validation failure with no readable problems still names the status", async () => {
  const apiPost = loadApiPost(async () => ({
    ok: false, status: 422,
    json: async () => ({ detail: [{ loc: ["body"] }] }),
  }));
  await assert.rejects(apiPost("/api/explain", {}), /Request failed \(422\)\./);
});

test("a validation failure sent as plain strings shows those strings", async () => {
  const apiPost = loadApiPost(async () => ({
    ok: false, status: 422,
    json: async () => ({ detail: ["Question is too short.", "  Pick a mode first.  ", ""] }),
  }));
  await assert.rejects(apiPost("/api/explain", {}), (err) => {
    assert.equal(err.message, "Question is too short. Pick a mode first.");
    return true;
  });
});

test("plain-string and object problems can be mixed in one list", async () => {
  const apiPost = loadApiPost(async () => ({
    ok: false, status: 400,
    json: async () => ({ error: ["Try a shorter question.", { msg: "Pick a mode first." }] }),
  }));
  await assert.rejects(apiPost("/api/explain", {}), (err) => {
    assert.equal(err.message, "Try a shorter question. Pick a mode first.");
    return true;
  });
});

test("duplicate validation problems are shown once", async () => {
  const apiPost = loadApiPost(async () => ({
    ok: false, status: 422,
    json: async () => ({ detail: [
      "Question is too short.",
      { msg: "Question is too short." },
      "  Question is too short.  ",
      "Pick a mode first.",
    ] }),
  }));
  await assert.rejects(apiPost("/api/explain", {}), (err) => {
    assert.equal(err.message, "Question is too short. Pick a mode first.");
    return true;
  });
});
