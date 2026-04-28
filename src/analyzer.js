import {
  arrayType,
  booleanType,
  canAssign,
  functionType,
  numberType,
  optionalType,
  sameType,
  stringType,
  structType,
  typeDescription,
  voidType
} from "./core.js";

export function analyze(ast) {
  const analyzer = new Analyzer();
  analyzer.analyzeProgram(ast);
  return ast;
}

const noneType = Object.freeze({ kind: "NoneType", name: "none" });
const anyType = Object.freeze({ kind: "AnyType", name: "any" });

class Analyzer {
  constructor() {
    this.scopes = [new Map()];
    this.structs = new Map();
    this.currentFunction = null;
    this.loopDepth = 0;
    this.define("play", {
      kind: "Function",
      name: "play",
      type: functionType([stringType], voidType),
      builtin: true
    });
  }

  analyzeProgram(node) {
    this.declareTopLevelNames(node.statements);
    for (const statement of node.statements) {
      if (statement.kind === "StructDeclaration") {
        this.analyzeStructDeclaration(statement);
      }
    }
    for (const statement of node.statements) {
      if (statement.kind !== "StructDeclaration") {
        this.analyzeStatement(statement);
      }
    }
  }

  declareTopLevelNames(statements) {
    for (const statement of statements) {
      if (statement.kind === "StructDeclaration") {
        this.declareStruct(statement);
      }
    }
    for (const statement of statements) {
      if (statement.kind === "FunctionDeclaration") {
        this.declareFunction(statement);
      }
    }
  }

  declareStruct(statement) {
    const entity = {
      kind: "Struct",
      name: statement.name,
      type: structType(statement.name),
      fields: new Map()
    };
    this.define(statement.name, entity);
    this.structs.set(statement.name, entity);
  }

  declareFunction(statement) {
    const paramTypes = [];
    for (const param of statement.params) {
      paramTypes.push(this.resolveType(param.type));
    }
    statement.returnType = this.resolveType(statement.returnType);
    const entity = {
      kind: "Function",
      name: statement.name,
      type: functionType(paramTypes, statement.returnType)
    };
    statement.entity = entity;
    this.define(statement.name, entity);
  }

  analyzeStructDeclaration(statement) {
    const entity = this.structs.get(statement.name);
    for (const field of statement.fields) {
      if (entity.fields.has(field.name)) {
        this.fail(
          "Field " +
            field.name +
            " is already defined in " +
            statement.name +
            "."
        );
      }
      field.type = this.resolveType(field.type);
      if (field.type.kind === "VoidType") {
        this.fail("Fields cannot have type void.");
      }
      entity.fields.set(field.name, field);
    }
  }

  analyzeStatement(statement) {
    if (statement.kind === "FunctionDeclaration") {
      this.analyzeFunctionDeclaration(statement);
    } else if (statement.kind === "VariableDeclaration") {
      this.analyzeVariableDeclaration(statement);
    } else if (statement.kind === "AssignmentStatement") {
      this.analyzeAssignmentStatement(statement);
    } else if (statement.kind === "IfStatement") {
      this.analyzeIfStatement(statement);
    } else if (statement.kind === "WhileStatement") {
      this.analyzeWhileStatement(statement);
    } else if (statement.kind === "ForStatement") {
      this.analyzeForStatement(statement);
    } else if (statement.kind === "ReturnStatement") {
      this.analyzeReturnStatement(statement);
    } else if (statement.kind === "BreakStatement") {
      this.analyzeBreakStatement(statement);
    } else if (statement.kind === "ExpressionStatement") {
      this.analyzeExpression(statement.expression, null);
    } else if (statement.kind === "BlockStatement") {
      this.analyzeBlock(statement);
    } else if (statement.kind === "EncoreStatement") {
      return;
    }
  }

  analyzeFunctionDeclaration(statement) {
    const oldFunction = this.currentFunction;
    this.currentFunction = statement;
    this.pushScope();
    const seenParams = new Set();

    for (const param of statement.params) {
      if (seenParams.has(param.name)) {
        this.fail("Parameter " + param.name + " is already defined.");
      }
      seenParams.add(param.name);
      param.type = this.resolveType(param.type);
      if (param.type.kind === "VoidType") {
        this.fail("Parameters cannot have type void.");
      }
      this.define(param.name, {
        kind: "Variable",
        name: param.name,
        type: param.type,
        mutable: false
      });
    }

    this.analyzeBlock(statement.body, false);
    if (
      statement.returnType.kind !== "VoidType" &&
      !this.blockAlwaysReturns(statement.body)
    ) {
      this.fail(
        "Groove " +
          statement.name +
          " should return " +
          typeDescription(statement.returnType) +
          "."
      );
    }
    this.popScope();
    this.currentFunction = oldFunction;
  }

  analyzeBlock(block, makeScope = true) {
    if (makeScope) {
      this.pushScope();
    }
    for (const statement of block.statements) {
      this.analyzeStatement(statement);
    }
    if (makeScope) {
      this.popScope();
    }
  }

  analyzeVariableDeclaration(statement) {
    statement.type = this.resolveType(statement.type);
    if (statement.type.kind === "VoidType") {
      this.fail("Variables cannot have type void.");
    }
    if (!statement.mutable && !statement.initializer) {
      this.fail("Locked variables need an initializer.");
    }
    if (statement.initializer) {
      this.analyzeExpression(statement.initializer, statement.type);
      this.checkAssignable(statement.initializer.type, statement.type);
    }
    const entity = {
      kind: "Variable",
      name: statement.name,
      type: statement.type,
      mutable: statement.mutable
    };
    statement.entity = entity;
    this.define(statement.name, entity);
  }

  analyzeAssignmentStatement(statement) {
    const targetType = this.analyzeAssignableTarget(statement.target);
    this.analyzeExpression(statement.source, targetType);
    this.checkAssignable(statement.source.type, targetType);
  }

  analyzeIfStatement(statement) {
    this.analyzeExpression(statement.test, booleanType);
    this.checkAssignable(statement.test.type, booleanType);
    this.analyzeBlock(statement.consequent);
    if (statement.alternate) {
      this.analyzeBlock(statement.alternate);
    }
  }

  analyzeWhileStatement(statement) {
    this.analyzeExpression(statement.test, booleanType);
    this.checkAssignable(statement.test.type, booleanType);
    this.loopDepth += 1;
    this.analyzeBlock(statement.body);
    this.loopDepth -= 1;
  }

  analyzeForStatement(statement) {
    this.analyzeExpression(statement.source, null);
    if (statement.source.type.kind !== "ArrayType") {
      this.fail("For loops can only groove over arrays.");
    }
    this.loopDepth += 1;
    this.pushScope();
    this.define(statement.iterator, {
      kind: "Variable",
      name: statement.iterator,
      type: statement.source.type.baseType,
      mutable: false
    });
    statement.iteratorType = statement.source.type.baseType;
    this.analyzeBlock(statement.body);
    this.popScope();
    this.loopDepth -= 1;
  }

  analyzeReturnStatement(statement) {
    if (!this.currentFunction) {
      this.fail("Return can only be used inside a groove.");
    }
    const returnType = this.currentFunction.returnType;
    if (!statement.expression) {
      if (returnType.kind !== "VoidType") {
        this.fail(
          "This groove should return " + typeDescription(returnType) + "."
        );
      }
      return;
    }
    if (returnType.kind === "VoidType") {
      this.fail("Void grooves cannot return a value.");
    }
    this.analyzeExpression(statement.expression, returnType);
    this.checkAssignable(statement.expression.type, returnType);
  }

  analyzeBreakStatement() {
    if (this.loopDepth === 0) {
      this.fail("Break can only be used inside a loop.");
    }
  }

  analyzeExpression(expression, expectedType) {
    if (expression.kind === "NumberLiteral") {
      expression.type = numberType;
    } else if (expression.kind === "StringLiteral") {
      expression.type = stringType;
    } else if (expression.kind === "BooleanLiteral") {
      expression.type = booleanType;
    } else if (expression.kind === "EmptyOptionalLiteral") {
      this.analyzeNone(expression, expectedType);
    } else if (expression.kind === "IdentifierExpression") {
      this.analyzeIdentifier(expression);
    } else if (expression.kind === "ArrayExpression") {
      this.analyzeArrayExpression(expression, expectedType);
    } else if (expression.kind === "OptionalExpression") {
      this.analyzeOptionalExpression(expression, expectedType);
    } else if (expression.kind === "StructExpression") {
      this.analyzeStructExpression(expression);
    } else if (expression.kind === "UnaryExpression") {
      this.analyzeUnaryExpression(expression);
    } else if (expression.kind === "BinaryExpression") {
      this.analyzeBinaryExpression(expression);
    } else if (expression.kind === "CallExpression") {
      this.analyzeCallExpression(expression);
    } else if (expression.kind === "FieldExpression") {
      this.analyzeFieldExpression(expression);
    } else if (expression.kind === "IndexExpression") {
      this.analyzeIndexExpression(expression);
    }
  }

  analyzeNone(expression, expectedType) {
    if (expectedType && expectedType.kind === "OptionalType") {
      expression.type = expectedType;
    } else {
      expression.type = noneType;
    }
  }

  analyzeIdentifier(expression) {
    const entity = this.lookup(expression.name);
    expression.entity = entity;
    expression.type = entity.type;
  }

  analyzeArrayExpression(expression, expectedType) {
    let baseType = null;
    if (expectedType && expectedType.kind === "ArrayType") {
      baseType = expectedType.baseType;
    }

    for (const element of expression.elements) {
      this.analyzeExpression(element, baseType);
      if (!baseType) {
        baseType = element.type;
      }
      this.checkAssignable(element.type, baseType);
    }

    if (!baseType) {
      expression.type =
        expectedType && expectedType.kind === "ArrayType"
          ? expectedType
          : arrayType(anyType);
    } else {
      expression.type = arrayType(baseType);
    }
  }

  analyzeOptionalExpression(expression, expectedType) {
    let innerExpected = null;
    if (expectedType && expectedType.kind === "OptionalType") {
      innerExpected = expectedType.baseType;
    }
    this.analyzeExpression(expression.expression, innerExpected);
    expression.type = optionalType(expression.expression.type);
  }

  analyzeStructExpression(expression) {
    const entity = this.structs.get(expression.name);
    if (!entity) {
      this.fail("Unknown riff " + expression.name + ".");
    }

    const usedFields = new Set();
    for (const field of expression.fields) {
      const fieldInfo = entity.fields.get(field.name);
      if (!fieldInfo) {
        this.fail(
          expression.name + " does not have a field named " + field.name + "."
        );
      }
      if (usedFields.has(field.name)) {
        this.fail("Field " + field.name + " is set twice.");
      }
      usedFields.add(field.name);
      this.analyzeExpression(field.value, fieldInfo.type);
      this.checkAssignable(field.value.type, fieldInfo.type);
    }

    for (const fieldInfo of entity.fields.values()) {
      if (!usedFields.has(fieldInfo.name)) {
        this.fail(
          "Missing field " + fieldInfo.name + " for " + expression.name + "."
        );
      }
    }

    expression.type = entity.type;
  }

  analyzeUnaryExpression(expression) {
    this.analyzeExpression(expression.operand, null);
    if (expression.op === "-") {
      this.checkAssignable(expression.operand.type, numberType);
      expression.type = numberType;
    } else {
      this.checkAssignable(expression.operand.type, booleanType);
      expression.type = booleanType;
    }
  }

  analyzeBinaryExpression(expression) {
    this.analyzeExpression(expression.left, null);
    this.analyzeExpression(expression.right, null);

    if (expression.op === "and" || expression.op === "or") {
      this.checkAssignable(expression.left.type, booleanType);
      this.checkAssignable(expression.right.type, booleanType);
      expression.type = booleanType;
    } else if (expression.op === "==" || expression.op === "!=") {
      if (
        !canAssign(expression.left.type, expression.right.type) &&
        !canAssign(expression.right.type, expression.left.type)
      ) {
        this.fail(
          "Cannot compare " +
            typeDescription(expression.left.type) +
            " and " +
            typeDescription(expression.right.type) +
            "."
        );
      }
      expression.type = booleanType;
    } else if (
      expression.op === "<" ||
      expression.op === "<=" ||
      expression.op === ">" ||
      expression.op === ">="
    ) {
      this.checkAssignable(expression.left.type, numberType);
      this.checkAssignable(expression.right.type, numberType);
      expression.type = booleanType;
    } else if (expression.op === "+") {
      this.analyzePlusExpression(expression);
    } else {
      this.checkAssignable(expression.left.type, numberType);
      this.checkAssignable(expression.right.type, numberType);
      expression.type = numberType;
    }
  }

  analyzePlusExpression(expression) {
    if (
      sameType(expression.left.type, numberType) &&
      sameType(expression.right.type, numberType)
    ) {
      expression.type = numberType;
    } else if (
      sameType(expression.left.type, stringType) &&
      sameType(expression.right.type, stringType)
    ) {
      expression.type = stringType;
    } else {
      this.fail("Operator + needs two numbers or two strings.");
    }
  }

  analyzeCallExpression(expression) {
    this.analyzeExpression(expression.callee, null);
    if (expression.callee.type.kind !== "FunctionType") {
      this.fail("Only grooves can be called.");
    }

    const paramTypes = expression.callee.type.paramTypes;
    if (expression.args.length !== paramTypes.length) {
      this.fail(
        "Expected " +
          paramTypes.length +
          " arguments but got " +
          expression.args.length +
          "."
      );
    }

    for (let i = 0; i < expression.args.length; i += 1) {
      this.analyzeExpression(expression.args[i], paramTypes[i]);
      this.checkAssignable(expression.args[i].type, paramTypes[i]);
    }

    expression.type = expression.callee.type.returnType;
  }

  analyzeFieldExpression(expression) {
    this.analyzeExpression(expression.object, null);
    if (expression.object.type.kind !== "StructType") {
      this.fail("Only riffs have fields.");
    }
    const entity = this.structs.get(expression.object.type.name);
    const field = entity.fields.get(expression.field);
    if (!field) {
      this.fail(
        expression.object.type.name +
          " does not have a field named " +
          expression.field +
          "."
      );
    }
    expression.type = field.type;
  }

  analyzeIndexExpression(expression) {
    this.analyzeExpression(expression.array, null);
    if (expression.array.type.kind !== "ArrayType") {
      this.fail("Only arrays can be indexed.");
    }
    this.analyzeExpression(expression.index, numberType);
    this.checkAssignable(expression.index.type, numberType);
    expression.type = expression.array.type.baseType;
  }

  analyzeAssignableTarget(target) {
    if (target.kind === "IdentifierExpression") {
      const entity = this.lookup(target.name);
      if (entity.kind !== "Variable") {
        this.fail(target.name + " is not a variable.");
      }
      if (!entity.mutable) {
        this.fail(target.name + " is locked.");
      }
      target.entity = entity;
      target.type = entity.type;
      return entity.type;
    }
    if (target.kind === "FieldExpression") {
      this.analyzeFieldExpression(target);
      return target.type;
    }
    if (target.kind === "IndexExpression") {
      this.analyzeIndexExpression(target);
      return target.type;
    }
    this.fail("Invalid assignment target.");
  }

  resolveType(type) {
    if (type.kind === "ArrayType") {
      return arrayType(this.resolveType(type.baseType));
    }
    if (type.kind === "OptionalType") {
      return optionalType(this.resolveType(type.baseType));
    }
    if (type.kind === "StructType") {
      if (!this.structs.has(type.name)) {
        this.fail("Unknown type " + type.name + ".");
      }
      return structType(type.name);
    }
    return type;
  }

  checkAssignable(sourceType, targetType) {
    if (!canAssign(sourceType, targetType)) {
      this.fail(
        "Cannot assign " +
          typeDescription(sourceType) +
          " to " +
          typeDescription(targetType) +
          "."
      );
    }
  }

  define(name, entity) {
    const scope = this.scopes[this.scopes.length - 1];
    if (scope.has(name)) {
      this.fail(name + " is already defined.");
    }
    scope.set(name, entity);
  }

  lookup(name) {
    for (let i = this.scopes.length - 1; i >= 0; i -= 1) {
      if (this.scopes[i].has(name)) {
        return this.scopes[i].get(name);
      }
    }
    this.fail(name + " is not defined.");
  }

  pushScope() {
    this.scopes.push(new Map());
  }

  popScope() {
    this.scopes.pop();
  }

  blockAlwaysReturns(block) {
    for (const statement of block.statements) {
      if (this.statementAlwaysReturns(statement)) {
        return true;
      }
    }
    return false;
  }

  statementAlwaysReturns(statement) {
    if (statement.kind === "ReturnStatement") {
      return true;
    }
    if (statement.kind === "BlockStatement") {
      return this.blockAlwaysReturns(statement);
    }
    if (statement.kind === "IfStatement" && statement.alternate) {
      return (
        this.blockAlwaysReturns(statement.consequent) &&
        this.blockAlwaysReturns(statement.alternate)
      );
    }
    return false;
  }

  fail(message) {
    throw new Error(message);
  }
}
