import assert from "node:assert/strict";
import { test } from "node:test";
import { optimize } from "../src/optimizer.js";
import { parse } from "../src/parser.js";

test("optimizer returns a program", () => {
  const ast = optimize(parse(""));
  assert.equal(ast.kind, "Program");
});

