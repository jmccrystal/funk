import {
  arrayExpression,
  arrayType,
  assignmentStatement,
  binaryExpression,
  blockStatement,
  booleanLiteral,
  booleanType,
  breakStatement,
  callExpression,
  emptyOptionalLiteral,
  expressionStatement,
  fieldExpression,
  forStatement,
  functionDeclaration,
  identifierExpression,
  ifStatement,
  indexExpression,
  numberLiteral,
  numberType,
  optionalExpression,
  optionalType,
  program,
  returnStatement,
  stringLiteral,
  stringType,
  structDeclaration,
  structExpression,
  structType,
  unaryExpression,
  variableDeclaration,
  voidType,
  whileStatement
} from "./core.js";

export function parse(source) {
  return program([]);
}

