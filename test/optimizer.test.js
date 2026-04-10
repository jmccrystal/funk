import assert from "node:assert/strict";
import { test } from "node:test";
import { optimize } from "../src/optimizer.js";
import { parse } from "../src/parser.js";

test("optimizer returns a program", () => {
  const ast = optimize(parse(""));
  assert.equal(ast.kind, "Program");
});

test("optimizer folds constants", () => {
  const ast = optimize(
    parse(`
      let x: number = 2 + 3 * 4;
      let y: string = "bass" + "line";
      let z: boolean = not false and true;
    `)
  );

  assert.equal(ast.statements[0].initializer.value, 14);
  assert.equal(ast.statements[1].initializer.value, "bassline");
  assert.equal(ast.statements[2].initializer.value, true);
});

test("optimizer removes dead branches and unreachable statements", () => {
  const ast = optimize(
    parse(`
      groove pick() -> number {
        if true {
          return 1;
          return 2;
        } else {
          return 3;
        }
      }
      while false {
        play("never");
      }
    `)
  );

  assert.equal(ast.statements.length, 1);
  assert.equal(ast.statements[0].body.statements[0].kind, "BlockStatement");
  assert.equal(ast.statements[0].body.statements[0].statements.length, 1);
});

test("optimizer keeps expressions it cannot fold", () => {
  const ast = optimize(
    parse(`
      let x: number = 1;
      let y: number = x + 2;
    `)
  );

  assert.equal(ast.statements[1].initializer.kind, "BinaryExpression");
});
