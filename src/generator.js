import { typeDescription, voidType } from "./core.js";

export function generate(ast) {
  return JSON.stringify(ast, null, 2);
}

