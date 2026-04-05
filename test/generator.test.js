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
