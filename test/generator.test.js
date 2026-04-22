import assert from "node:assert/strict";
import { test } from "node:test";
import { generate } from "../src/generator.js";
import { parse } from "../src/parser.js";

test("generator produces text", () => {
  assert.equal(typeof generate(parse("")), "string");
});

test("generator emits readable javascript", () => {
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

    let track: Track = new Track { title: "Flashlight", beats: [1, 2, 3] };
    play(track.title);
  `;

  const js = generate(parse(source));

  assert.match(js, /function total\(beats\)/);
  assert.match(js, /for \(const beat of beats\)/);
  assert.match(js, /console\.log\(track\.title\)/);
  assert.match(js, /\/\/ riff Track/);
});

test("generator handles the statement and expression shapes", () => {
  const source = `
    groove demo(xs: [number]) -> void {
      let count: number;
      locked maybeName: maybe string = some("Bootsy");
      let quiet: boolean = not false or false;
      let both: boolean = true and quiet;
      let same: boolean = count == 3;
      if maybeName != none {
        play("guest");
      } else {
        play("none");
      }
      if quiet {
        play("quiet");
      }
      while count < 3 {
        count = count + 1;
        break;
      }
      {
        xs[0] = -count;
      }
      return;
    }
  `;

  const js = generate(parse(source));

  assert.match(js, /let count;/);
  assert.match(js, /const maybeName = "Bootsy";/);
  assert.match(js, /while \(\(count < 3\)\)/);
  assert.match(js, /break;/);
  assert.match(js, /xs\[0\] = \(-count\);/);
  assert.match(js, /return;/);
  assert.match(js, /!== null/);
  assert.match(js, /\|\|/);
  assert.match(js, /&&/);
  assert.match(js, /===/);
});

test("generator handles unknown nodes defensively", () => {
  const js = generate({
    kind: "Program",
    statements: [
      { kind: "Nope" },
      {
        kind: "VariableDeclaration",
        name: "mystery",
        mutable: true,
        initializer: { kind: "MysteryExpression" }
      }
    ]
  });

  assert.equal(js, "let mystery = ;");
});
