import assert from "node:assert/strict";
import { test } from "node:test";
import { analyze } from "../src/analyzer.js";
import { parse } from "../src/parser.js";

test("analyzer returns a program", () => {
  const ast = analyze(parse(""));
  assert.equal(ast.kind, "Program");
});

