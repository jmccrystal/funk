import assert from "node:assert/strict";
import { test } from "node:test";
import { analyze } from "../src/analyzer.js";
import { parse } from "../src/parser.js";

test("analyzer returns a program", () => {
  const ast = analyze(parse(""));
  assert.equal(ast.kind, "Program");
});

test("analyzer accepts a checked funk program", () => {
  const source = `
    riff Track {
      title: string;
      beats: [number];
      featured: maybe string;
    }

    groove total(beats: [number]) -> number {
      let sum: number = 0;
      for beat in beats {
        sum = sum + beat;
      }
      return sum;
    }

    groove announce(track: Track) -> void {
      play(track.title);
      if track.featured != none {
        play("guest spot");
      }
    }

    let song: Track = new Track {
      title: "Flashlight",
      beats: [1, 2, 3],
      featured: none
    };
    announce(song);
  `;

  const ast = analyze(parse(source));

  assert.equal(ast.statements[1].body.statements[0].type.name, "number");
  assert.equal(ast.statements[3].initializer.type.name, "Track");
});

test("analyzer rejects bad names and scopes", () => {
  assert.throws(() => analyze(parse("let x: number = 1; let x: number = 2;")), /already defined/);
  assert.throws(() => analyze(parse("let y: number = x;")), /x is not defined/);
  assert.throws(() => analyze(parse("locked x: number = 1; x = 2;")), /locked/);
  assert.throws(() => analyze(parse("return 1;")), /inside a groove/);
  assert.throws(() => analyze(parse("break;")), /inside a loop/);
});

test("analyzer rejects type mistakes", () => {
  assert.throws(() => analyze(parse("let x: number = true;")), /Cannot assign boolean to number/);
  assert.throws(() => analyze(parse("let x: boolean = 1 and true;")), /Cannot assign number to boolean/);
  assert.throws(() => analyze(parse("let x: number = -false;")), /Cannot assign boolean to number/);
  assert.throws(() => analyze(parse("let xs: [number] = [1, false];")), /Cannot assign boolean to number/);
  assert.throws(() => analyze(parse("for x in 7 { play(\"x\"); }")), /arrays/);
  assert.throws(() => analyze(parse("let x: number = [1][false];")), /Cannot assign boolean to number/);
});

test("analyzer checks functions and riffs", () => {
  assert.throws(() => analyze(parse("groove bad(x: number, x: number) -> void {}")), /Parameter x/);
  assert.throws(() => analyze(parse("groove bad() -> number { let x: number = 1; }")), /should return number/);
  assert.throws(() => analyze(parse("groove bad() -> void { return 1; }")), /Void grooves/);
  assert.throws(() => analyze(parse("let x: number = 1; x();")), /Only grooves/);
  assert.throws(() => analyze(parse("play();")), /Expected 1 arguments/);
  assert.throws(() => analyze(parse("riff A { x: number; } let a: A = new A { };")), /Missing field/);
  assert.throws(() => analyze(parse("riff A { x: number; } let a: A = new A { y: 1 };")), /field named y/);
  assert.throws(() => analyze(parse("riff A { x: number; } let a: A = new A { x: true };")), /Cannot assign boolean to number/);
});
