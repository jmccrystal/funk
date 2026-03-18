import assert from "node:assert/strict";
import { test } from "node:test";
import { parse } from "../src/parser.js";

test("parser starts with an empty program", () => {
  assert.deepEqual(parse(""), { kind: "Program", statements: [] });
});

