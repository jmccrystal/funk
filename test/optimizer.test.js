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

test("optimizer folds arithmetic and comparisons", () => {
  const ast = optimize(
    parse(`
      let a: number = 8 - 3;
      let b: number = 6 / 2;
      let c: number = 7 % 4;
      let negative: number = -5;
      let d: boolean = 1 < 2;
      let e: boolean = 2 <= 2;
      let f: boolean = 3 > 2;
      let g: boolean = 3 >= 4;
      let h: boolean = 5 == 5;
      let i: boolean = 5 != 6;
    `)
  );

  assert.equal(ast.statements[0].initializer.value, 5);
  assert.equal(ast.statements[1].initializer.value, 3);
  assert.equal(ast.statements[2].initializer.value, 3);
  assert.equal(ast.statements[3].initializer.value, -5);
  assert.equal(ast.statements[4].initializer.value, true);
  assert.equal(ast.statements[5].initializer.value, true);
  assert.equal(ast.statements[6].initializer.value, true);
  assert.equal(ast.statements[7].initializer.value, false);
  assert.equal(ast.statements[8].initializer.value, true);
  assert.equal(ast.statements[9].initializer.value, true);
});

test("optimizer simplifies boolean edges", () => {
  const ast = optimize(
    parse(`
      let a: boolean = false and true;
      let b: boolean = true or false;
      let c: boolean = false or true;
      let d: boolean = true and false;
      let e: boolean = true and ready;
      let f: boolean = false or ready;
      let g: boolean = ready and true;
      let h: boolean = ready and false;
      let i: boolean = ready or true;
      let j: boolean = ready or false;
    `)
  );

  assert.equal(ast.statements[0].initializer.value, false);
  assert.equal(ast.statements[1].initializer.value, true);
  assert.equal(ast.statements[2].initializer.value, true);
  assert.equal(ast.statements[3].initializer.value, false);
  assert.equal(ast.statements[4].initializer.name, "ready");
  assert.equal(ast.statements[5].initializer.name, "ready");
  assert.equal(ast.statements[6].initializer.name, "ready");
  assert.equal(ast.statements[7].initializer.value, false);
  assert.equal(ast.statements[8].initializer.value, true);
  assert.equal(ast.statements[9].initializer.name, "ready");
});

test("optimizer walks compound expressions", () => {
  const ast = optimize(
    parse(`
      riff Pair {
        left: number;
        right: number;
      }
      let pair: Pair = new Pair { left: 1 + 1, right: 3 };
      let maybeValue: maybe number = some(2 + 2);
      let picked: number = [1 + 1, 3][0];
      play("a" == "a");
      play("a" != "b");
    `)
  );

  assert.equal(ast.statements[1].initializer.fields[0].value.value, 2);
  assert.equal(ast.statements[2].initializer.expression.value, 4);
  assert.equal(ast.statements[3].initializer.array.elements[0].value, 2);
  assert.equal(ast.statements[4].expression.args[0].value, true);
  assert.equal(ast.statements[5].expression.args[0].value, true);
});

test("optimizer leaves live loops and false ifs alone", () => {
  const ast = optimize(
    parse(`
      while keepGoing {
        play("still here");
      }
      if keepGoing {
        play("also here");
      }
      if false {
        play("no");
      }
    `)
  );

  assert.equal(ast.statements[0].kind, "WhileStatement");
  assert.equal(ast.statements[1].kind, "IfStatement");
  assert.equal(ast.statements.length, 2);
});

test("optimizer walks more statement forms", () => {
  const ast = optimize(
    parse(`
      {
        let x: number = 1;
      }
      let y: number;
      y = 2 + 2;
      for beat in [1, 2] {
        play("beat");
      }
      groove value() -> number {
        return 5 + 5;
      }
      groove done() -> void {
        return;
      }
    `)
  );

  assert.equal(ast.statements[0].kind, "BlockStatement");
  assert.equal(ast.statements[2].source.value, 4);
  assert.equal(ast.statements[3].source.elements.length, 2);
  assert.equal(ast.statements[4].body.statements[0].expression.value, 10);
  assert.equal(ast.statements[5].body.statements[0].expression, null);
});

test("optimizer handles more expression edges", () => {
  const ast = optimize(
    parse(`
      let x: number = 1;
      let y: number = -x;
      let ready: boolean = not x;
      let a: boolean = false and ready;
      let b: boolean = true or ready;
      let c: boolean = left or right;
      let d: boolean = 1 == "1";
      let e: number = pair.left;
      let f: number = values[0];
    `)
  );

  assert.equal(ast.statements[1].initializer.kind, "UnaryExpression");
  assert.equal(ast.statements[2].initializer.kind, "UnaryExpression");
  assert.equal(ast.statements[3].initializer.value, false);
  assert.equal(ast.statements[4].initializer.value, true);
  assert.equal(ast.statements[5].initializer.kind, "BinaryExpression");
  assert.equal(ast.statements[6].initializer.kind, "BinaryExpression");
  assert.equal(ast.statements[7].initializer.object.name, "pair");
  assert.equal(ast.statements[8].initializer.array.name, "values");
});

test("optimizer handles fake edge nodes defensively", () => {
  assert.equal(optimize(null), null);

  const ast = optimize({
    kind: "Program",
    statements: [
      {
        kind: "VariableDeclaration",
        name: "x",
        mutable: true,
        initializer: {
          kind: "BinaryExpression",
          op: "^",
          left: { kind: "NumberLiteral", value: 2 },
          right: { kind: "NumberLiteral", value: 3 }
        }
      },
      { kind: "OddStatement" }
    ]
  });

  assert.equal(ast.statements[0].initializer.kind, "BinaryExpression");
  assert.equal(ast.statements[1].kind, "OddStatement");
});

test("optimizer keeps encore statements", () => {
  const ast = optimize(parse("encore;"));

  assert.equal(ast.statements[0].kind, "EncoreStatement");
});

test("optimizer folds string equality", () => {
  const ast = optimize(parse('let same: boolean = "funk" == "funk";'));

  assert.equal(ast.statements[0].initializer.value, true);
});

test("optimizer folds boolean equality", () => {
  const ast = optimize(parse("let same: boolean = true != false;"));

  assert.equal(ast.statements[0].initializer.value, true);
});

test("optimizer folds nested arithmetic", () => {
  const ast = optimize(parse("let value: number = (1 + 2) * (3 + 4);"));

  assert.equal(ast.statements[0].initializer.value, 21);
});

test("optimizer removes statements after break", () => {
  const ast = optimize(
    parse(`
      while keepGoing {
        break;
        play("not reachable");
      }
    `)
  );

  assert.equal(ast.statements[0].body.statements.length, 1);
});
