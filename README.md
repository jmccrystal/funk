<p align="center">
  <img src="docs/logo.svg" width="220" alt="Funk logo">
</p>

<h1 align="center">Funk</h1>

Funk is a tiny statically checked programming language for writing programs that stay on beat. The idea is that a program should feel like a good groove: readable, steady, and hard to knock off time. Funk uses a few music-flavored words like `groove`, `riff`, `locked`, and `play`, but underneath it is a normal compiler project with parsing, semantic analysis, optimization, and JavaScript generation.

Companion site: [https://jmccrystal.github.io/funk/](https://jmccrystal.github.io/funk/)  
Local site source: [docs/index.html](docs/index.html)  
Grammar: [src/funk.ohm](src/funk.ohm)

## Team

James McCrystal

## Language Features

- `groove` declarations for functions.
- `riff` declarations for simple struct-like records.
- `let` variables and `locked` constants.
- `number`, `boolean`, `string`, `void`, array, optional, and riff types.
- `some(...)` and `none` for optional values.
- `if`/`else`, `while`, and `for ... in` control flow.
- Function calls, array indexing, field access, and struct literals.
- Built-in `play(...)`, which compiles to `console.log(...)`.
- `encore;`, a small easter egg that makes the generated program run twice.
- JavaScript code generation with readable output.

## Static Checks

The analyzer checks all of these before generating JavaScript:

- Names must be declared before use.
- Names cannot be redeclared in the same scope.
- Riff fields cannot be duplicated.
- Unknown types and unknown riffs are rejected.
- Variables, fields, and parameters cannot have type `void`.
- `locked` variables must have initializers and cannot be reassigned.
- Assignment types must match.
- Function calls must use the right number and types of arguments.
- Return statements must match the enclosing groove's return type.
- Non-void grooves must definitely return in the simple cases Funk supports.
- `return` cannot appear outside a groove.
- `break` cannot appear outside a loop.
- `if` and `while` tests must be booleans.
- `for ... in` only works over arrays.
- Array indexes must be numbers.
- Field access only works on riffs, and the field must exist.
- Riff literals must provide every field exactly once.

## Optimizations

Funk performs a few small optimizations after analysis:

- Constant folding for arithmetic, comparisons, strings, and booleans.
- Boolean simplification like `true and x` becoming `x`.
- Dead branch removal for `if true` and `if false`.
- Removal of `while false` loops.
- Removal of unreachable statements after `return` and `break`.

## Examples

### Hello

```funk
groove main() -> void {
  play("Funk is on the one.");
}

main();
```

Generated JavaScript:

```js
function main() {
  console.log("Funk is on the one.");
}

main();
```

### Riffs and Loops

```funk
riff Track {
  title: string;
  artist: string;
  beats: [number];
}

groove total(beats: [number]) -> number {
  let sum: number = 0;
  for beat in beats {
    sum = sum + beat;
  }
  return sum;
}
```

### Optionals

```funk
riff Song {
  title: string;
  guest: maybe string;
}

groove hasGuest(song: Song) -> boolean {
  return song.guest != none;
}
```

More complete programs are in [examples](examples).

## Running It

This project has no external runtime dependencies.

```sh
npm test
node src/funk.js parse examples/hello.funk
node src/funk.js syntax examples/hello.funk
node src/funk.js analyze examples/hello.funk
node src/funk.js optimize examples/hello.funk
node src/funk.js generate examples/hello.funk
```

`npm test` runs the parser, analyzer, optimizer, generator, and compiler tests with Node's built-in coverage report.

## GitHub Pages

After pushing to GitHub, the site is ready to deploy from the `docs` folder. In the repository settings, choose Pages, set the source to `main` and `/docs`, then save. The public URL should be `https://jmccrystal.github.io/funk/`.

## Easter Egg

Put `encore;` anywhere in a Funk program and the generator wraps the emitted JavaScript in a loop that runs the whole program twice.
