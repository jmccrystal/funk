import assert from "node:assert/strict";
import { test } from "node:test";
import { generate } from "../src/generator.js";
import { parse } from "../src/parser.js";

test("generator produces text", () => {
  assert.equal(typeof generate(parse("")), "string");
});

