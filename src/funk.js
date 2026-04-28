#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { compile } from "./compiler.js";

async function main() {
  const stage = process.argv[2];
  const file = process.argv[3];

  if (!stage || !file) {
    console.error(
      "Usage: node src/funk.js <syntax|parse|analyze|optimize|generate> <file>"
    );
    process.exit(1);
  }

  try {
    const source = await readFile(file, "utf8");
    const output = compile(source, stage);
    if (typeof output === "string") {
      console.log(output);
    } else {
      console.log(JSON.stringify(output, null, 2));
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

if (import.meta.url === "file://" + process.argv[1]) {
  main();
}
