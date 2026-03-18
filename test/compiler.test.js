import assert from "node:assert/strict";
import { test } from "node:test";
import { compile } from "../src/compiler.js";

test("compiler can parse", () => {
  assert.equal(compile("", "parse").kind, "Program");
});

