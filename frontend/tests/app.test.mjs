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
