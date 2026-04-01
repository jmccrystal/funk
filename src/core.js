export function program(statements) {
  return { kind: "Program", statements };
}

export function structDeclaration(name, fields) {
  return { kind: "StructDeclaration", name, fields };
}

export function functionDeclaration(name, params, returnType, body) {
  return { kind: "FunctionDeclaration", name, params, returnType, body };
}

export function blockStatement(statements) {
  return { kind: "BlockStatement", statements };
}

export function variableDeclaration(name, type, initializer, mutable) {
  return { kind: "VariableDeclaration", name, type, initializer, mutable };
}

export function assignmentStatement(target, source) {
  return { kind: "AssignmentStatement", target, source };
}

export function ifStatement(test, consequent, alternate) {
  return { kind: "IfStatement", test, consequent, alternate };
}

export function whileStatement(test, body) {
  return { kind: "WhileStatement", test, body };
}

export function forStatement(iterator, source, body) {
  return { kind: "ForStatement", iterator, source, body };
}

export function returnStatement(expression) {
  return { kind: "ReturnStatement", expression };
}

export function breakStatement() {
  return { kind: "BreakStatement" };
}

export function expressionStatement(expression) {
  return { kind: "ExpressionStatement", expression };
}

export function binaryExpression(op, left, right) {
  return { kind: "BinaryExpression", op, left, right };
}

export function unaryExpression(op, operand) {
  return { kind: "UnaryExpression", op, operand };
}

export function callExpression(callee, args) {
  return { kind: "CallExpression", callee, args };
}

export function identifierExpression(name) {
  return { kind: "IdentifierExpression", name };
}

export function fieldExpression(object, field) {
  return { kind: "FieldExpression", object, field };
}

export function indexExpression(array, index) {
  return { kind: "IndexExpression", array, index };
}

export function arrayExpression(elements) {
  return { kind: "ArrayExpression", elements };
}

export function structExpression(name, fields) {
  return { kind: "StructExpression", name, fields };
}

export function optionalExpression(expression) {
  return { kind: "OptionalExpression", expression };
}

export function emptyOptionalLiteral() {
  return { kind: "EmptyOptionalLiteral" };
}

export function numberLiteral(value) {
  return { kind: "NumberLiteral", value };
}

export function stringLiteral(value) {
  return { kind: "StringLiteral", value };
}

export function booleanLiteral(value) {
  return { kind: "BooleanLiteral", value };
}

export const numberType = Object.freeze({ kind: "NumberType", name: "number" });
export const booleanType = Object.freeze({ kind: "BooleanType", name: "boolean" });
export const stringType = Object.freeze({ kind: "StringType", name: "string" });
export const voidType = Object.freeze({ kind: "VoidType", name: "void" });

export function arrayType(baseType) {
  return { kind: "ArrayType", baseType };
}

export function optionalType(baseType) {
  return { kind: "OptionalType", baseType };
}

export function structType(name) {
  return { kind: "StructType", name };
}

export function functionType(paramTypes, returnType) {
  return { kind: "FunctionType", paramTypes, returnType };
}

export function sameType(left, right) {
  return left.kind === right.kind && typeDescription(left) === typeDescription(right);
}

export function canAssign(source, target) {
  if (source.kind === "NoneType" && target.kind === "OptionalType") {
    return true;
  }
  if (source.kind === "AnyType" || target.kind === "AnyType") {
    return true;
  }
  return sameType(source, target);
}

export function typeDescription(type) {
  if (type.kind === "ArrayType") {
    return "[" + typeDescription(type.baseType) + "]";
  }
  if (type.kind === "OptionalType") {
    return "maybe " + typeDescription(type.baseType);
  }
  if (type.kind === "StructType") {
    return type.name;
  }
  if (type.kind === "FunctionType") {
    const params = [];
    for (const paramType of type.paramTypes) {
      params.push(typeDescription(paramType));
    }
    return "(" + params.join(", ") + ") -> " + typeDescription(type.returnType);
  }
  return type.name;
}
