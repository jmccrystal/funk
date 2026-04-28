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
  assert.throws(
    () => analyze(parse("let x: number = 1; let x: number = 2;")),
    /already defined/
  );
  assert.throws(() => analyze(parse("let y: number = x;")), /x is not defined/);
  assert.throws(() => analyze(parse("locked x: number = 1; x = 2;")), /locked/);
  assert.throws(() => analyze(parse("return 1;")), /inside a groove/);
  assert.throws(() => analyze(parse("break;")), /inside a loop/);
});

test("analyzer rejects type mistakes", () => {
  assert.throws(
    () => analyze(parse("let x: number = true;")),
    /Cannot assign boolean to number/
  );
  assert.throws(
    () => analyze(parse("let x: boolean = 1 and true;")),
    /Cannot assign number to boolean/
  );
  assert.throws(
    () => analyze(parse("let x: number = -false;")),
    /Cannot assign boolean to number/
  );
  assert.throws(
    () => analyze(parse("let xs: [number] = [1, false];")),
    /Cannot assign boolean to number/
  );
  assert.throws(() => analyze(parse('for x in 7 { play("x"); }')), /arrays/);
  assert.throws(
    () => analyze(parse("let x: number = [1][false];")),
    /Cannot assign boolean to number/
  );
});

test("analyzer checks functions and riffs", () => {
  assert.throws(
    () => analyze(parse("groove bad(x: number, x: number) -> void {}")),
    /Parameter x/
  );
  assert.throws(
    () => analyze(parse("groove bad() -> number { let x: number = 1; }")),
    /should return number/
  );
  assert.throws(
    () => analyze(parse("groove bad() -> void { return 1; }")),
    /Void grooves/
  );
  assert.throws(
    () => analyze(parse("let x: number = 1; x();")),
    /Only grooves/
  );
  assert.throws(() => analyze(parse("play();")), /Expected 1 arguments/);
  assert.throws(
    () => analyze(parse("riff A { x: number; } let a: A = new A { };")),
    /Missing field/
  );
  assert.throws(
    () => analyze(parse("riff A { x: number; } let a: A = new A { y: 1 };")),
    /field named y/
  );
  assert.throws(
    () => analyze(parse("riff A { x: number; } let a: A = new A { x: true };")),
    /Cannot assign boolean to number/
  );
});

test("analyzer accepts loops, blocks, and optional values", () => {
  const source = `
    riff Later {
      value: number;
    }

    groove choose(flag: boolean) -> number {
      if flag {
        return 1;
      } else {
        {
          return 2;
        }
      }
    }

    groove useLater(item: Later) -> void {
      let xs: [number] = [];
      let maybeBeat: maybe number = some(1);
      let backup: maybe number = none;
      let count: number;
      let loose: [number] = xs;
      let phrase: string = "bass" + "line";
      let off: boolean = not false;
      count = choose(true);
      item.value = count;
      while count > 0 {
        xs[0] = count;
        count = count - 1;
        break;
      }
      [];
      play == play;
      play("done");
      return;
    }
  `;

  const ast = analyze(parse(source));

  assert.equal(
    ast.statements[1].body.statements[0].alternate.statements[0].kind,
    "BlockStatement"
  );
  assert.equal(
    ast.statements[2].body.statements[1].initializer.type.kind,
    "OptionalType"
  );
});

test("analyzer rejects more unsafe programs", () => {
  assert.throws(
    () => analyze(parse("riff A { x: number; x: number; }")),
    /already defined in A/
  );
  assert.throws(() => analyze(parse("riff A { x: void; }")), /Fields cannot/);
  assert.throws(() => analyze(parse("let x: void;")), /Variables cannot/);
  assert.throws(
    () => analyze(parse("locked x: number;")),
    /need an initializer/
  );
  assert.throws(
    () => analyze(parse("groove bad(x: void) -> void {}")),
    /Parameters cannot/
  );
  assert.throws(
    () => analyze(parse("groove bad() -> number { return; }")),
    /should return number/
  );
  assert.throws(() => analyze(parse("let x: Missing = 1;")), /Unknown type/);
  assert.throws(
    () => analyze(parse("let x: Missing = new Missing {};")),
    /Unknown type/
  );
  assert.throws(() => analyze(parse("new Missing {};")), /Unknown riff/);
  assert.throws(
    () =>
      analyze(parse("riff A { x: number; } let a: A = new A { x: 1, x: 2 };")),
    /set twice/
  );
  assert.throws(
    () => analyze(parse("let x: number = 1; (x + 1) = 3;")),
    /Invalid assignment target/
  );
  assert.throws(() => analyze(parse("play = 1;")), /not a variable/);
  assert.throws(
    () => analyze(parse("let x: number = 1; let y: number = x.nope;")),
    /Only riffs/
  );
  assert.throws(
    () =>
      analyze(
        parse(
          "riff A { x: number; } let a: A = new A { x: 1 }; let y: number = a.nope;"
        )
      ),
    /field named nope/
  );
  assert.throws(
    () => analyze(parse("let x: number = 1; let y: number = x[0];")),
    /Only arrays/
  );
  assert.throws(
    () => analyze(parse("let x: boolean = 1 == true;")),
    /Cannot compare/
  );
  assert.throws(
    () => analyze(parse('let x: string = "a" + 1;')),
    /Operator \+/
  );
  assert.throws(
    () => analyze(parse('let x: boolean = "a" < "b";')),
    /Cannot assign string to number/
  );
  assert.throws(
    () => analyze(parse("let x: number = true * false;")),
    /Cannot assign boolean to number/
  );
  assert.throws(
    () => analyze(parse("play([]);")),
    /Cannot assign \[any\] to string/
  );
});

test("analyzer accepts encore", () => {
  const ast = analyze(parse("encore;"));

  assert.equal(ast.statements[0].kind, "EncoreStatement");
});

test("analyzer catches duplicate top level names", () => {
  assert.throws(
    () => analyze(parse("groove x() -> void {} groove x() -> void {}")),
    /already defined/
  );
  assert.throws(() => analyze(parse("riff A {} riff A {}")), /already defined/);
});

test("analyzer resolves later declared grooves", () => {
  const source = `
    groove main() -> number {
      return helper();
    }

    groove helper() -> number {
      return 7;
    }
  `;

  assert.equal(
    analyze(parse(source)).statements[0].kind,
    "FunctionDeclaration"
  );
});

test("analyzer allows empty arrays with declared array type", () => {
  const ast = analyze(parse("let beats: [number] = [];"));

  assert.equal(ast.statements[0].initializer.type.baseType.name, "number");
});

test("analyzer rejects assigning a function value to a number", () => {
  assert.throws(() => analyze(parse("let x: number = play;")), /Cannot assign/);
});

test("analyzer accepts a function with both if branches returning", () => {
  const ast = analyze(
    parse(`
      groove pick(flag: boolean) -> number {
        if flag {
          return 1;
        } else {
          return 2;
        }
      }
    `)
  );

  assert.equal(ast.statements[0].returnType.name, "number");
});
