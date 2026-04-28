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
  const parser = new Parser(source);
  return parser.parseProgram();
}

const keywords = new Set([
  "and",
  "break",
  "boolean",
  "else",
  "encore",
  "false",
  "for",
  "groove",
  "if",
  "in",
  "let",
  "locked",
  "maybe",
  "new",
  "none",
  "not",
  "number",
  "or",
  "return",
  "riff",
  "some",
  "string",
  "true",
  "void",
  "while"
]);

class Parser {
  constructor(source) {
    this.tokens = tokenize(source);
    this.current = 0;
  }

  parseProgram() {
    const statements = [];
    while (!this.atEnd()) {
      if (this.check("riff")) {
        statements.push(this.parseStructDeclaration());
      } else if (this.check("groove")) {
        statements.push(this.parseFunctionDeclaration());
      } else if (this.check("encore")) {
        statements.push(this.parseEncoreStatement());
      } else {
        statements.push(this.parseStatement());
      }
    }
    return program(statements);
  }

  parseStructDeclaration() {
    this.consume("riff", "Expected riff.");
    const name = this.consumeIdentifier("Expected riff name.");
    const fields = [];
    this.consume("{", "Expected { after riff name.");
    while (!this.check("}") && !this.atEnd()) {
      const fieldName = this.consumeIdentifier("Expected field name.");
      this.consume(":", "Expected : after field name.");
      const fieldType = this.parseType();
      this.consume(";", "Expected ; after field.");
      fields.push({ name: fieldName, type: fieldType });
    }
    this.consume("}", "Expected } after riff fields.");
    return structDeclaration(name, fields);
  }

  parseFunctionDeclaration() {
    this.consume("groove", "Expected groove.");
    const name = this.consumeIdentifier("Expected groove name.");
    const params = [];
    this.consume("(", "Expected ( after groove name.");
    if (!this.check(")")) {
      do {
        const paramName = this.consumeIdentifier("Expected parameter name.");
        this.consume(":", "Expected : after parameter name.");
        const paramType = this.parseType();
        params.push({ name: paramName, type: paramType });
      } while (this.match(","));
    }
    this.consume(")", "Expected ) after parameters.");
    this.consume("->", "Expected -> before return type.");
    const returnType = this.parseType();
    const body = this.parseBlock();
    return functionDeclaration(name, params, returnType, body);
  }

  parseBlock() {
    const statements = [];
    this.consume("{", "Expected {.");
    while (!this.check("}") && !this.atEnd()) {
      statements.push(this.parseStatement());
    }
    this.consume("}", "Expected }.");
    return blockStatement(statements);
  }

  parseStatement() {
    if (this.check("let") || this.check("locked")) {
      return this.parseVariableDeclaration();
    }
    if (this.check("if")) {
      return this.parseIfStatement();
    }
    if (this.check("while")) {
      return this.parseWhileStatement();
    }
    if (this.check("for")) {
      return this.parseForStatement();
    }
    if (this.check("return")) {
      return this.parseReturnStatement();
    }
    if (this.check("break")) {
      return this.parseBreakStatement();
    }
    if (this.check("encore")) {
      return this.parseEncoreStatement();
    }
    if (this.check("{")) {
      return this.parseBlock();
    }
    return this.parseAssignmentOrExpressionStatement();
  }

  parseVariableDeclaration() {
    const mutable = this.match("let");
    if (!mutable) {
      this.consume("locked", "Expected locked.");
    }
    const name = this.consumeIdentifier("Expected variable name.");
    this.consume(":", "Expected : after variable name.");
    const type = this.parseType();
    let initializer = null;
    if (this.match("=")) {
      initializer = this.parseExpression();
    }
    this.consume(";", "Expected ; after variable declaration.");
    return variableDeclaration(name, type, initializer, mutable);
  }

  parseIfStatement() {
    this.consume("if", "Expected if.");
    const test = this.parseExpression();
    const consequent = this.parseBlock();
    let alternate = null;
    if (this.match("else")) {
      alternate = this.parseBlock();
    }
    return ifStatement(test, consequent, alternate);
  }

  parseWhileStatement() {
    this.consume("while", "Expected while.");
    const test = this.parseExpression();
    const body = this.parseBlock();
    return whileStatement(test, body);
  }

  parseForStatement() {
    this.consume("for", "Expected for.");
    const iterator = this.consumeIdentifier("Expected loop variable.");
    this.consume("in", "Expected in after loop variable.");
    const source = this.parseExpression();
    const body = this.parseBlock();
    return forStatement(iterator, source, body);
  }

  parseReturnStatement() {
    this.consume("return", "Expected return.");
    let expression = null;
    if (!this.check(";")) {
      expression = this.parseExpression();
    }
    this.consume(";", "Expected ; after return.");
    return returnStatement(expression);
  }

  parseBreakStatement() {
    this.consume("break", "Expected break.");
    this.consume(";", "Expected ; after break.");
    return breakStatement();
  }

  parseEncoreStatement() {
    this.consume("encore", "Expected encore.");
    this.consume(";", "Expected ; after encore.");
    return { kind: "EncoreStatement" };
  }

  parseAssignmentOrExpressionStatement() {
    const expression = this.parseExpression();
    if (this.match("=")) {
      const source = this.parseExpression();
      this.consume(";", "Expected ; after assignment.");
      return assignmentStatement(expression, source);
    }
    this.consume(";", "Expected ; after expression.");
    return expressionStatement(expression);
  }

  parseType() {
    if (this.match("[")) {
      const baseType = this.parseType();
      this.consume("]", "Expected ] after array type.");
      return arrayType(baseType);
    }
    if (this.match("maybe")) {
      return optionalType(this.parseType());
    }
    if (this.match("number")) {
      return numberType;
    }
    if (this.match("boolean")) {
      return booleanType;
    }
    if (this.match("string")) {
      return stringType;
    }
    if (this.match("void")) {
      return voidType;
    }
    return structType(this.consumeIdentifier("Expected type."));
  }

  parseExpression() {
    return this.parseOr();
  }

  parseOr() {
    let expression = this.parseAnd();
    while (this.match("or")) {
      expression = binaryExpression("or", expression, this.parseAnd());
    }
    return expression;
  }

  parseAnd() {
    let expression = this.parseEquality();
    while (this.match("and")) {
      expression = binaryExpression("and", expression, this.parseEquality());
    }
    return expression;
  }

  parseEquality() {
    let expression = this.parseComparison();
    while (this.check("==") || this.check("!=")) {
      const op = this.advance().value;
      expression = binaryExpression(op, expression, this.parseComparison());
    }
    return expression;
  }

  parseComparison() {
    let expression = this.parseAddition();
    while (
      this.check("<") ||
      this.check("<=") ||
      this.check(">") ||
      this.check(">=")
    ) {
      const op = this.advance().value;
      expression = binaryExpression(op, expression, this.parseAddition());
    }
    return expression;
  }

  parseAddition() {
    let expression = this.parseMultiplication();
    while (this.check("+") || this.check("-")) {
      const op = this.advance().value;
      expression = binaryExpression(op, expression, this.parseMultiplication());
    }
    return expression;
  }

  parseMultiplication() {
    let expression = this.parseUnary();
    while (this.check("*") || this.check("/") || this.check("%")) {
      const op = this.advance().value;
      expression = binaryExpression(op, expression, this.parseUnary());
    }
    return expression;
  }

  parseUnary() {
    if (this.check("-") || this.check("not")) {
      const op = this.advance().value;
      return unaryExpression(op, this.parseUnary());
    }
    return this.parsePostfix();
  }

  parsePostfix() {
    let expression = this.parsePrimary();
    let keepGoing = true;
    while (keepGoing) {
      if (this.match("(")) {
        const args = this.parseArgumentList(")");
        expression = callExpression(expression, args);
      } else if (this.match(".")) {
        const field = this.consumeIdentifier("Expected field name.");
        expression = fieldExpression(expression, field);
      } else if (this.match("[")) {
        const index = this.parseExpression();
        this.consume("]", "Expected ] after index.");
        expression = indexExpression(expression, index);
      } else {
        keepGoing = false;
      }
    }
    return expression;
  }

  parsePrimary() {
    if (this.checkType("number")) {
      return numberLiteral(this.advance().value);
    }
    if (this.checkType("string")) {
      return stringLiteral(this.advance().value);
    }
    if (this.match("true")) {
      return booleanLiteral(true);
    }
    if (this.match("false")) {
      return booleanLiteral(false);
    }
    if (this.match("none")) {
      return emptyOptionalLiteral();
    }
    if (this.match("some")) {
      this.consume("(", "Expected ( after some.");
      const expression = this.parseExpression();
      this.consume(")", "Expected ) after some expression.");
      return optionalExpression(expression);
    }
    if (this.match("[")) {
      const elements = this.parseArgumentList("]");
      return arrayExpression(elements);
    }
    if (this.match("new")) {
      return this.parseStructExpression();
    }
    if (this.checkType("identifier")) {
      return identifierExpression(this.advance().value);
    }
    if (this.match("(")) {
      const expression = this.parseExpression();
      this.consume(")", "Expected ) after expression.");
      return expression;
    }
    throw this.error("Expected expression.");
  }

  parseStructExpression() {
    const name = this.consumeIdentifier("Expected riff name after new.");
    const fields = [];
    this.consume("{", "Expected { after riff name.");
    if (!this.check("}")) {
      do {
        const fieldName = this.consumeIdentifier("Expected field name.");
        this.consume(":", "Expected : after field name.");
        const fieldValue = this.parseExpression();
        fields.push({ name: fieldName, value: fieldValue });
      } while (this.match(","));
    }
    this.consume("}", "Expected } after riff literal.");
    return structExpression(name, fields);
  }

  parseArgumentList(closingToken) {
    const args = [];
    if (!this.check(closingToken)) {
      do {
        args.push(this.parseExpression());
      } while (this.match(","));
    }
    this.consume(closingToken, "Expected " + closingToken + ".");
    return args;
  }

  match(value) {
    if (this.check(value)) {
      this.advance();
      return true;
    }
    return false;
  }

  consume(value, message) {
    if (this.check(value)) {
      return this.advance();
    }
    throw this.error(message);
  }

  consumeIdentifier(message) {
    if (this.checkType("identifier")) {
      return this.advance().value;
    }
    throw this.error(message);
  }

  check(value) {
    return this.peek().value === value;
  }

  checkType(type) {
    return this.peek().type === type;
  }

  advance() {
    if (!this.atEnd()) {
      this.current += 1;
    }
    return this.tokens[this.current - 1];
  }

  atEnd() {
    return this.peek().type === "eof";
  }

  peek() {
    return this.tokens[this.current];
  }

  error(message) {
    const token = this.peek();
    return new SyntaxError(
      message + " Line " + token.line + ", column " + token.column + "."
    );
  }
}

function tokenize(source) {
  const tokens = [];
  let current = 0;
  let line = 1;
  let column = 1;

  while (current < source.length) {
    const character = source[current];

    if (character === " " || character === "\r" || character === "\t") {
      current += 1;
      column += 1;
    } else if (character === "\n") {
      current += 1;
      line += 1;
      column = 1;
    } else if (character === "/" && source[current + 1] === "/") {
      current += 2;
      column += 2;
      while (current < source.length && source[current] !== "\n") {
        current += 1;
        column += 1;
      }
    } else if (character === "/" && source[current + 1] === "*") {
      const result = skipBlockComment(source, current, line, column);
      current = result.current;
      line = result.line;
      column = result.column;
    } else if (isDigit(character)) {
      const result = scanNumber(source, current, line, column);
      tokens.push(result.token);
      current = result.current;
      column = result.column;
    } else if (character === '"') {
      const result = scanString(source, current, line, column);
      tokens.push(result.token);
      current = result.current;
      line = result.line;
      column = result.column;
    } else if (isIdentifierStart(character)) {
      const result = scanWord(source, current, line, column);
      tokens.push(result.token);
      current = result.current;
      column = result.column;
    } else {
      const result = scanSymbol(source, current, line, column);
      tokens.push(result.token);
      current = result.current;
      column = result.column;
    }
  }

  tokens.push({ type: "eof", value: "<end>", line, column });
  return tokens;
}

function skipBlockComment(source, current, line, column) {
  current += 2;
  column += 2;
  while (current < source.length) {
    if (source[current] === "*" && source[current + 1] === "/") {
      return { current: current + 2, line, column: column + 2 };
    }
    if (source[current] === "\n") {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
    current += 1;
  }
  throw new SyntaxError("Unterminated block comment.");
}

function scanNumber(source, current, line, column) {
  const start = current;
  const startColumn = column;
  while (current < source.length && isDigit(source[current])) {
    current += 1;
    column += 1;
  }
  if (source[current] === "." && isDigit(source[current + 1])) {
    current += 1;
    column += 1;
    while (current < source.length && isDigit(source[current])) {
      current += 1;
      column += 1;
    }
  }
  const text = source.slice(start, current);
  return {
    token: { type: "number", value: Number(text), line, column: startColumn },
    current,
    column
  };
}

function scanString(source, current, line, column) {
  const startColumn = column;
  let value = "";
  current += 1;
  column += 1;

  while (current < source.length && source[current] !== '"') {
    if (source[current] === "\n") {
      throw new SyntaxError(
        "Unterminated string. Line " + line + ", column " + column + "."
      );
    }
    if (source[current] === "\\" && current + 1 < source.length) {
      const escaped = source[current + 1];
      if (escaped === "n") {
        value += "\n";
      } else if (escaped === "t") {
        value += "\t";
      } else {
        value += escaped;
      }
      current += 2;
      column += 2;
    } else {
      value += source[current];
      current += 1;
      column += 1;
    }
  }

  if (current >= source.length) {
    throw new SyntaxError(
      "Unterminated string. Line " + line + ", column " + column + "."
    );
  }

  current += 1;
  column += 1;
  return {
    token: { type: "string", value, line, column: startColumn },
    current,
    line,
    column
  };
}

function scanWord(source, current, line, column) {
  const start = current;
  const startColumn = column;
  while (current < source.length && isIdentifierPart(source[current])) {
    current += 1;
    column += 1;
  }
  const value = source.slice(start, current);
  let type = "identifier";
  if (keywords.has(value)) {
    type = "keyword";
  }
  return {
    token: { type, value, line, column: startColumn },
    current,
    column
  };
}

function scanSymbol(source, current, line, column) {
  const twoCharacters = source.slice(current, current + 2);
  const twoCharacterSymbols = ["->", "==", "!=", "<=", ">="];
  if (twoCharacterSymbols.includes(twoCharacters)) {
    return {
      token: { type: "symbol", value: twoCharacters, line, column },
      current: current + 2,
      column: column + 2
    };
  }

  const oneCharacterSymbols = "{}()[],:;.+-*/%=<>";
  const character = source[current];
  if (oneCharacterSymbols.includes(character)) {
    return {
      token: { type: "symbol", value: character, line, column },
      current: current + 1,
      column: column + 1
    };
  }

  throw new SyntaxError(
    "Unexpected character " +
      character +
      ". Line " +
      line +
      ", column " +
      column +
      "."
  );
}

function isDigit(character) {
  return character >= "0" && character <= "9";
}

function isIdentifierStart(character) {
  return (
    (character >= "a" && character <= "z") ||
    (character >= "A" && character <= "Z") ||
    character === "_"
  );
}

function isIdentifierPart(character) {
  return isIdentifierStart(character) || isDigit(character);
}
