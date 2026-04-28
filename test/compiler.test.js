import assert from "node:assert/strict";
import { test } from "node:test";
import { compile } from "../src/compiler.js";

test("compiler can parse", () => {
  assert.equal(compile("", "parse").kind, "Program");
});

test("compiler can stop at every stage", () => {
  const source = `
    groove main() -> void {
      play("Bootsy");
    }
  `;

  assert.equal(compile(source, "parse").kind, "Program");
  assert.equal(compile(source, "analyze").kind, "Program");
  assert.equal(compile(source, "optimize").kind, "Program");
  assert.match(compile(source), /console\.log/);
});

test("compiler supports syntax as a parse alias", () => {
  assert.equal(compile("let x: number = 1;", "syntax").kind, "Program");
});

test("compiler rejects unknown stages", () => {
  assert.throws(() => compile("", "dance"), /Unknown compiler stage/);
});
