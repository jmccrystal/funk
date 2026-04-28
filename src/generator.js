import { typeDescription, voidType } from "./core.js";

export function generate(ast) {
  const generator = new Generator();
  return generator.generateProgram(ast);
}

class Generator {
  constructor() {
    this.indentLevel = 0;
  }

  generateProgram(program) {
    const lines = [];
    let shouldEncore = false;
    for (const statement of program.statements) {
      if (statement.kind === "EncoreStatement") {
        shouldEncore = true;
      } else {
        const generated = this.generateTopLevel(statement);
        if (generated.length > 0) {
          lines.push(generated);
        }
      }
    }
    const generatedProgram = lines.join("\n\n");
    if (shouldEncore) {
      return this.wrapEncore(generatedProgram);
    }
    return generatedProgram;
  }

  wrapEncore(generatedProgram) {
    const lines = ["for (let encore = 0; encore < 2; encore += 1) {"];
    this.indentLevel += 1;
    if (generatedProgram.length > 0) {
      const programLines = generatedProgram.split("\n");
      for (const line of programLines) {
        lines.push(this.line(line));
      }
    }
    this.indentLevel -= 1;
    lines.push("}");
    return lines.join("\n");
  }

  generateTopLevel(statement) {
    if (statement.kind === "StructDeclaration") {
      return this.generateStructComment(statement);
    }
    return this.generateStatement(statement);
  }

  generateStructComment(statement) {
    const fields = [];
    for (const field of statement.fields) {
      fields.push(field.name + ": " + typeDescription(field.type));
    }
    return "// riff " + statement.name + " { " + fields.join(", ") + " }";
  }

  generateStatement(statement) {
    if (statement.kind === "FunctionDeclaration") {
      return this.generateFunctionDeclaration(statement);
    }
    if (statement.kind === "VariableDeclaration") {
      return this.generateVariableDeclaration(statement);
    }
    if (statement.kind === "AssignmentStatement") {
      return this.line(
        this.generateExpression(statement.target) +
          " = " +
          this.generateExpression(statement.source) +
          ";"
      );
    }
    if (statement.kind === "IfStatement") {
      return this.generateIfStatement(statement);
    }
    if (statement.kind === "WhileStatement") {
      return this.generateWhileStatement(statement);
    }
    if (statement.kind === "ForStatement") {
      return this.generateForStatement(statement);
    }
    if (statement.kind === "ReturnStatement") {
      return this.generateReturnStatement(statement);
    }
    if (statement.kind === "BreakStatement") {
      return this.line("break;");
    }
    if (statement.kind === "ExpressionStatement") {
      return this.line(this.generateExpression(statement.expression) + ";");
    }
    if (statement.kind === "BlockStatement") {
      return this.generateBlock(statement);
    }
    return "";
  }

  generateFunctionDeclaration(statement) {
    const params = [];
    for (const param of statement.params) {
      params.push(param.name);
    }

    let header = "function " + statement.name + "(" + params.join(", ") + ") {";
    if (statement.returnType !== voidType) {
      header += " // returns " + typeDescription(statement.returnType);
    }

    const lines = [this.line(header)];
    this.indentLevel += 1;
    for (const bodyStatement of statement.body.statements) {
      lines.push(this.generateStatement(bodyStatement));
    }
    this.indentLevel -= 1;
    lines.push(this.line("}"));
    return lines.join("\n");
  }

  generateVariableDeclaration(statement) {
    let keyword = "const";
    if (statement.mutable) {
      keyword = "let";
    }
    let text = keyword + " " + statement.name;
    if (statement.initializer) {
      text += " = " + this.generateExpression(statement.initializer);
    }
    return this.line(text + ";");
  }

  generateIfStatement(statement) {
    const lines = [
      this.line("if (" + this.generateExpression(statement.test) + ") {")
    ];
    this.indentLevel += 1;
    for (const bodyStatement of statement.consequent.statements) {
      lines.push(this.generateStatement(bodyStatement));
    }
    this.indentLevel -= 1;
    if (statement.alternate) {
      lines.push(this.line("} else {"));
      this.indentLevel += 1;
      for (const bodyStatement of statement.alternate.statements) {
        lines.push(this.generateStatement(bodyStatement));
      }
      this.indentLevel -= 1;
      lines.push(this.line("}"));
    } else {
      lines.push(this.line("}"));
    }
    return lines.join("\n");
  }

  generateWhileStatement(statement) {
    const lines = [
      this.line("while (" + this.generateExpression(statement.test) + ") {")
    ];
    this.indentLevel += 1;
    for (const bodyStatement of statement.body.statements) {
      lines.push(this.generateStatement(bodyStatement));
    }
    this.indentLevel -= 1;
    lines.push(this.line("}"));
    return lines.join("\n");
  }

  generateForStatement(statement) {
    const lines = [
      this.line(
        "for (const " +
          statement.iterator +
          " of " +
          this.generateExpression(statement.source) +
          ") {"
      )
    ];
    this.indentLevel += 1;
    for (const bodyStatement of statement.body.statements) {
      lines.push(this.generateStatement(bodyStatement));
    }
    this.indentLevel -= 1;
    lines.push(this.line("}"));
    return lines.join("\n");
  }

  generateReturnStatement(statement) {
    if (statement.expression) {
      return this.line(
        "return " + this.generateExpression(statement.expression) + ";"
      );
    }
    return this.line("return;");
  }

  generateBlock(statement) {
    const lines = [this.line("{")];
    this.indentLevel += 1;
    for (const bodyStatement of statement.statements) {
      lines.push(this.generateStatement(bodyStatement));
    }
    this.indentLevel -= 1;
    lines.push(this.line("}"));
    return lines.join("\n");
  }

  generateExpression(expression) {
    if (expression.kind === "NumberLiteral") {
      return String(expression.value);
    }
    if (expression.kind === "StringLiteral") {
      return JSON.stringify(expression.value);
    }
    if (expression.kind === "BooleanLiteral") {
      return String(expression.value);
    }
    if (expression.kind === "EmptyOptionalLiteral") {
      return "null";
    }
    if (expression.kind === "IdentifierExpression") {
      if (expression.name === "play") {
        return "console.log";
      }
      return expression.name;
    }
    if (expression.kind === "ArrayExpression") {
      return this.generateArrayExpression(expression);
    }
    if (expression.kind === "OptionalExpression") {
      return this.generateExpression(expression.expression);
    }
    if (expression.kind === "StructExpression") {
      return this.generateStructExpression(expression);
    }
    if (expression.kind === "UnaryExpression") {
      return this.generateUnaryExpression(expression);
    }
    if (expression.kind === "BinaryExpression") {
      return this.generateBinaryExpression(expression);
    }
    if (expression.kind === "CallExpression") {
      return this.generateCallExpression(expression);
    }
    if (expression.kind === "FieldExpression") {
      return (
        this.generateExpression(expression.object) + "." + expression.field
      );
    }
    if (expression.kind === "IndexExpression") {
      return (
        this.generateExpression(expression.array) +
        "[" +
        this.generateExpression(expression.index) +
        "]"
      );
    }
    return "";
  }

  generateArrayExpression(expression) {
    const elements = [];
    for (const element of expression.elements) {
      elements.push(this.generateExpression(element));
    }
    return "[" + elements.join(", ") + "]";
  }

  generateStructExpression(expression) {
    const fields = [];
    for (const field of expression.fields) {
      fields.push(field.name + ": " + this.generateExpression(field.value));
    }
    return "({ " + fields.join(", ") + " })";
  }

  generateUnaryExpression(expression) {
    if (expression.op === "not") {
      return "(!" + this.generateExpression(expression.operand) + ")";
    }
    return "(-" + this.generateExpression(expression.operand) + ")";
  }

  generateBinaryExpression(expression) {
    let op = expression.op;
    if (op === "and") {
      op = "&&";
    } else if (op === "or") {
      op = "||";
    } else if (op === "==") {
      op = "===";
    } else if (op === "!=") {
      op = "!==";
    }
    return (
      "(" +
      this.generateExpression(expression.left) +
      " " +
      op +
      " " +
      this.generateExpression(expression.right) +
      ")"
    );
  }

  generateCallExpression(expression) {
    const args = [];
    for (const arg of expression.args) {
      args.push(this.generateExpression(arg));
    }
    return (
      this.generateExpression(expression.callee) + "(" + args.join(", ") + ")"
    );
  }

  line(text) {
    let spaces = "";
    for (let i = 0; i < this.indentLevel; i += 1) {
      spaces += "  ";
    }
    return spaces + text;
  }
}
