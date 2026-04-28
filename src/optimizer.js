import {
  arrayExpression,
  binaryExpression,
  booleanLiteral,
  numberLiteral,
  stringLiteral,
  unaryExpression
} from "./core.js";

export function optimize(ast) {
  return optimizeNode(ast);
}

function optimizeNode(node) {
  if (!node) {
    return null;
  }
  if (node.kind === "Program") {
    return optimizeProgram(node);
  }
  if (node.kind === "BlockStatement") {
    return optimizeBlock(node);
  }
  if (node.kind === "FunctionDeclaration") {
    node.body = optimizeBlock(node.body);
    return node;
  }
  if (node.kind === "VariableDeclaration") {
    if (node.initializer) {
      node.initializer = optimizeExpression(node.initializer);
    }
    return node;
  }
  if (node.kind === "AssignmentStatement") {
    node.source = optimizeExpression(node.source);
    return node;
  }
  if (node.kind === "IfStatement") {
    return optimizeIfStatement(node);
  }
  if (node.kind === "WhileStatement") {
    return optimizeWhileStatement(node);
  }
  if (node.kind === "ForStatement") {
    node.source = optimizeExpression(node.source);
    node.body = optimizeBlock(node.body);
    return node;
  }
  if (node.kind === "ReturnStatement") {
    if (node.expression) {
      node.expression = optimizeExpression(node.expression);
    }
    return node;
  }
  if (node.kind === "ExpressionStatement") {
    node.expression = optimizeExpression(node.expression);
    return node;
  }
  return node;
}

function optimizeProgram(node) {
  const statements = [];
  for (const statement of node.statements) {
    const optimized = optimizeNode(statement);
    if (optimized) {
      statements.push(optimized);
    }
  }
  node.statements = statements;
  return node;
}

function optimizeBlock(node) {
  const statements = [];
  let reachable = true;
  for (const statement of node.statements) {
    if (reachable) {
      const optimized = optimizeNode(statement);
      if (optimized) {
        statements.push(optimized);
        if (
          optimized.kind === "ReturnStatement" ||
          optimized.kind === "BreakStatement"
        ) {
          reachable = false;
        }
      }
    }
  }
  node.statements = statements;
  return node;
}

function optimizeIfStatement(node) {
  node.test = optimizeExpression(node.test);
  node.consequent = optimizeBlock(node.consequent);
  if (node.alternate) {
    node.alternate = optimizeBlock(node.alternate);
  }
  if (node.test.kind === "BooleanLiteral") {
    if (node.test.value) {
      return node.consequent;
    }
    return node.alternate;
  }
  return node;
}

function optimizeWhileStatement(node) {
  node.test = optimizeExpression(node.test);
  node.body = optimizeBlock(node.body);
  if (node.test.kind === "BooleanLiteral" && !node.test.value) {
    return null;
  }
  return node;
}

function optimizeExpression(expression) {
  if (expression.kind === "UnaryExpression") {
    return optimizeUnaryExpression(expression);
  }
  if (expression.kind === "BinaryExpression") {
    return optimizeBinaryExpression(expression);
  }
  if (expression.kind === "ArrayExpression") {
    return optimizeArrayExpression(expression);
  }
  if (expression.kind === "OptionalExpression") {
    expression.expression = optimizeExpression(expression.expression);
    return expression;
  }
  if (expression.kind === "StructExpression") {
    for (const field of expression.fields) {
      field.value = optimizeExpression(field.value);
    }
    return expression;
  }
  if (expression.kind === "CallExpression") {
    expression.callee = optimizeExpression(expression.callee);
    for (let i = 0; i < expression.args.length; i += 1) {
      expression.args[i] = optimizeExpression(expression.args[i]);
    }
    return expression;
  }
  if (expression.kind === "FieldExpression") {
    expression.object = optimizeExpression(expression.object);
    return expression;
  }
  if (expression.kind === "IndexExpression") {
    expression.array = optimizeExpression(expression.array);
    expression.index = optimizeExpression(expression.index);
    return expression;
  }
  return expression;
}

function optimizeArrayExpression(expression) {
  const elements = [];
  for (const element of expression.elements) {
    elements.push(optimizeExpression(element));
  }
  return arrayExpression(elements);
}

function optimizeUnaryExpression(expression) {
  const operand = optimizeExpression(expression.operand);
  if (expression.op === "-" && operand.kind === "NumberLiteral") {
    return numberLiteral(-operand.value);
  }
  if (expression.op === "not" && operand.kind === "BooleanLiteral") {
    return booleanLiteral(!operand.value);
  }
  return unaryExpression(expression.op, operand);
}

function optimizeBinaryExpression(expression) {
  const left = optimizeExpression(expression.left);
  const right = optimizeExpression(expression.right);

  if (expression.op === "and" || expression.op === "or") {
    return optimizeBooleanExpression(expression.op, left, right);
  }
  if (left.kind === "NumberLiteral" && right.kind === "NumberLiteral") {
    return foldNumberExpression(expression.op, left.value, right.value);
  }
  if (
    expression.op === "+" &&
    left.kind === "StringLiteral" &&
    right.kind === "StringLiteral"
  ) {
    return stringLiteral(left.value + right.value);
  }
  if (canFoldEquality(expression.op, left, right)) {
    return foldEqualityExpression(expression.op, left, right);
  }
  return binaryExpression(expression.op, left, right);
}

function optimizeBooleanExpression(op, left, right) {
  if (left.kind === "BooleanLiteral" && right.kind === "BooleanLiteral") {
    if (op === "and") {
      return booleanLiteral(left.value && right.value);
    }
    return booleanLiteral(left.value || right.value);
  }
  if (op === "and") {
    if (left.kind === "BooleanLiteral" && left.value) {
      return right;
    }
    if (left.kind === "BooleanLiteral" && !left.value) {
      return booleanLiteral(false);
    }
    if (right.kind === "BooleanLiteral" && right.value) {
      return left;
    }
    if (right.kind === "BooleanLiteral" && !right.value) {
      return booleanLiteral(false);
    }
  }
  if (op === "or") {
    if (left.kind === "BooleanLiteral" && left.value) {
      return booleanLiteral(true);
    }
    if (left.kind === "BooleanLiteral" && !left.value) {
      return right;
    }
    if (right.kind === "BooleanLiteral" && right.value) {
      return booleanLiteral(true);
    }
    if (right.kind === "BooleanLiteral" && !right.value) {
      return left;
    }
  }
  return binaryExpression(op, left, right);
}

function foldNumberExpression(op, left, right) {
  if (op === "+") {
    return numberLiteral(left + right);
  }
  if (op === "-") {
    return numberLiteral(left - right);
  }
  if (op === "*") {
    return numberLiteral(left * right);
  }
  if (op === "/") {
    return numberLiteral(left / right);
  }
  if (op === "%") {
    return numberLiteral(left % right);
  }
  if (op === "<") {
    return booleanLiteral(left < right);
  }
  if (op === "<=") {
    return booleanLiteral(left <= right);
  }
  if (op === ">") {
    return booleanLiteral(left > right);
  }
  if (op === ">=") {
    return booleanLiteral(left >= right);
  }
  if (op === "==") {
    return booleanLiteral(left === right);
  }
  if (op === "!=") {
    return booleanLiteral(left !== right);
  }
  return binaryExpression(op, numberLiteral(left), numberLiteral(right));
}

function canFoldEquality(op, left, right) {
  if (op !== "==" && op !== "!=") {
    return false;
  }
  if (left.kind !== right.kind) {
    return false;
  }
  return left.kind === "StringLiteral" || left.kind === "BooleanLiteral";
}

function foldEqualityExpression(op, left, right) {
  if (op === "==") {
    return booleanLiteral(left.value === right.value);
  }
  return booleanLiteral(left.value !== right.value);
}
