import assert from "node:assert/strict";
import { test } from "node:test";
import { parse } from "../src/parser.js";

test("parser starts with an empty program", () => {
  assert.deepEqual(parse(""), { kind: "Program", statements: [] });
});

test("parser handles riffs and grooves", () => {
  const source = `
    riff Track {
      title: string;
      beats: [number];
    }

    groove total(beats: [number]) -> number {
      let sum: number = 0;
      for beat in beats {
        sum = sum + beat;
      }
      return sum;
    }
  `;

  const ast = parse(source);

  assert.equal(ast.statements.length, 2);
  assert.equal(ast.statements[0].kind, "StructDeclaration");
  assert.equal(ast.statements[1].kind, "FunctionDeclaration");
  assert.equal(ast.statements[1].body.statements[1].kind, "ForStatement");
});

test("parser handles expressions and literals", () => {
  const source = `
    locked songs: [string] = ["Flashlight", "Superstition"];
    let maybeName: maybe string = some(songs[0]);
    let track: Track = new Track { title: "Flashlight", beats: [1, 2, 3] };
    let loud: boolean = not false and (3 + 4 * 5 >= 10);
  `;

  const ast = parse(source);

  assert.equal(ast.statements.length, 4);
  assert.equal(ast.statements[0].initializer.kind, "ArrayExpression");
  assert.equal(ast.statements[1].initializer.kind, "OptionalExpression");
  assert.equal(ast.statements[2].initializer.kind, "StructExpression");
  assert.equal(ast.statements[3].initializer.kind, "BinaryExpression");
});

test("parser reports syntax errors", () => {
  assert.throws(() => parse("let x number = 1;"), /Expected :/);
  assert.throws(() => parse('"no end'), /Unterminated string/);
  assert.throws(() => parse("@"), /Unexpected character/);
});
