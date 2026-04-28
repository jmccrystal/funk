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

test("parser handles comments, escapes, and remaining statements", () => {
  const source = `
    // line comments should disappear
    /*
      block comments should too
    */
    groove noisy() -> void {
      let words: string = "hi\\nthere";
      let tab: string = "a\\tb";
      let quote: string = "say \\"hey\\"";
      let ready: boolean = true or false;
      while ready {
        {
          break;
        }
      }
      return;
    }
  `;

  const ast = parse(source);

  assert.equal(ast.statements[0].returnType.name, "void");
  assert.equal(
    ast.statements[0].body.statements[0].initializer.value,
    "hi\nthere"
  );
  assert.equal(ast.statements[0].body.statements[3].initializer.op, "or");
  assert.equal(
    ast.statements[0].body.statements[4].body.statements[0].kind,
    "BlockStatement"
  );
});

test("parser reports more incomplete syntax", () => {
  assert.throws(() => parse("/* nope"), /Unterminated block comment/);
  assert.throws(() => parse('"line\nbreak"'), /Unterminated string/);
  assert.throws(() => parse("let x: number = ;"), /Expected expression/);
  assert.throws(() => parse("groove 7() -> void {}"), /Expected groove name/);
  assert.throws(() => parse("let x: ;"), /Expected type/);
});

test("parser handles decimal numbers", () => {
  const ast = parse("let tempo: number = 98.6;");

  assert.equal(ast.statements[0].initializer.value, 98.6);
});

test("parser handles encore as a statement", () => {
  const ast = parse("encore;");

  assert.equal(ast.statements[0].kind, "EncoreStatement");
});

test("parser handles encore inside a block", () => {
  const ast = parse("groove again() -> void { encore; }");

  assert.equal(ast.statements[0].body.statements[0].kind, "EncoreStatement");
});

test("parser handles multi argument calls", () => {
  const ast = parse("mix(1, 2, 3);");

  assert.equal(ast.statements[0].expression.args.length, 3);
});

test("parser handles chained postfix expressions", () => {
  const ast = parse("crate[0].name.length();");

  assert.equal(ast.statements[0].expression.kind, "CallExpression");
});

test("parser keeps locked declarations without initializer as syntax", () => {
  const ast = parse("locked tempo: number;");

  assert.equal(ast.statements[0].mutable, false);
});
