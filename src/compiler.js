import { analyze } from "./analyzer.js";
import { generate } from "./generator.js";
import { optimize } from "./optimizer.js";
import { parse } from "./parser.js";

export function compile(source, stage = "generate") {
  const parsed = parse(source);
  if (stage === "parse") {
    return parsed;
  }
  const analyzed = analyze(parsed);
  if (stage === "analyze") {
    return analyzed;
  }
  const optimized = optimize(analyzed);
  if (stage === "optimize") {
    return optimized;
  }
  return generate(optimized);
}

