import { AST_NODE_TYPES, ESLintUtils, type TSESLint, type TSESTree } from '@typescript-eslint/utils';

const { RuleCreator: ruleCreator } = ESLintUtils;
const buildRule = ruleCreator(function ruleUrl(name: string): string {
    return `https://github.com/enormora/eslint-config/blob/main/configs/plugins/enormora/${name}.ts`;
});

type Factory = TSESTree.ArrowFunctionExpression | TSESTree.FunctionDeclaration | TSESTree.FunctionExpression;

function isSynchronousWithNoParameters(factory: Factory): boolean {
    return factory.params.length === 0 && factory.typeParameters === undefined && !factory.async && !factory.generator;
}

function findReturnedExpression(factory: Factory): TSESTree.Expression | null {
    if (factory.body.type !== AST_NODE_TYPES.BlockStatement) {
        return factory.body;
    }

    const [ statement ] = factory.body.body;
    return factory.body.body.length === 1 && statement?.type === AST_NODE_TYPES.ReturnStatement
        ? statement.argument
        : null;
}

function isFunctionOrMethodObject(expression: TSESTree.Expression): boolean {
    if (expression.type !== AST_NODE_TYPES.ObjectExpression) {
        return expression.type === AST_NODE_TYPES.FunctionExpression ||
            expression.type === AST_NODE_TYPES.ArrowFunctionExpression;
    }

    return expression.properties.length > 0 && expression.properties.every(function isPlainMethod(property) {
        return property.type === AST_NODE_TYPES.Property && property.method && !property.computed;
    });
}

function isLocalConstant(node: TSESTree.Node): node is TSESTree.VariableDeclarator {
    return node.type === AST_NODE_TYPES.VariableDeclarator && node.id.type === AST_NODE_TYPES.Identifier &&
        node.parent.kind === 'const' && node.parent.parent.type !== AST_NODE_TYPES.ExportNamedDeclaration;
}

function findLocalFactoryBinding(
    sourceCode: TSESLint.SourceCode,
    factory: Factory
): TSESLint.Scope.Variable | undefined {
    const { parent } = factory;
    if (
        parent.type === AST_NODE_TYPES.ExportNamedDeclaration ||
        parent.type === AST_NODE_TYPES.ExportDefaultDeclaration
    ) {
        return undefined;
    }

    if (factory.type === AST_NODE_TYPES.FunctionDeclaration) {
        return sourceCode.getDeclaredVariables(factory).find(function (variable) {
            return variable.name === factory.id?.name;
        });
    }

    return isLocalConstant(parent)
        ? sourceCode.getDeclaredVariables(parent).at(0)
        : undefined;
}

function findDirectCall(callee: TSESTree.Node): TSESTree.CallExpression | null {
    const { parent } = callee;
    return parent?.type === AST_NODE_TYPES.CallExpression && parent.callee === callee && !parent.optional
        ? parent
        : null;
}

function isInvokedMember(node: TSESTree.Node): node is TSESTree.MemberExpression {
    return node.type === AST_NODE_TYPES.MemberExpression && !node.computed && !node.optional &&
        findDirectCall(node) !== null;
}

function isImmediatelyUsed(call: TSESTree.CallExpression, result: TSESTree.Expression): boolean {
    if (result.type !== AST_NODE_TYPES.ObjectExpression) {
        return findDirectCall(call) !== null;
    }

    const { parent } = call;
    if (!isInvokedMember(parent) || parent.object !== call || parent.property.type !== AST_NODE_TYPES.Identifier) {
        return false;
    }

    const { name } = parent.property;
    return result.properties.some(function (property) {
        return property.type === AST_NODE_TYPES.Property &&
            property.key.type === AST_NODE_TYPES.Identifier && property.key.name === name;
    });
}

function hasOnlyImmediateUses(
    sourceCode: TSESLint.SourceCode,
    factory: Factory,
    result: TSESTree.Expression
): boolean {
    const binding = findLocalFactoryBinding(sourceCode, factory);
    const references = binding?.references.filter(function (reference) {
        return reference.init !== true;
    }) ?? [];
    return references.length > 0 && references.every(function usesFreshResult(reference) {
        const call = findDirectCall(reference.identifier);
        return reference.isReadOnly() && call !== null && isImmediatelyUsed(call, result);
    });
}

function findLexicalBindingScope(scope: TSESLint.Scope.Scope): TSESLint.Scope.Scope {
    const { variableScope } = scope;
    return variableScope.block.type === AST_NODE_TYPES.ArrowFunctionExpression && variableScope.upper !== null
        ? findLexicalBindingScope(variableScope.upper)
        : variableScope;
}

function resultRetainsIdentity(
    sourceCode: TSESLint.SourceCode,
    scopesWithCaptures: WeakSet<TSESLint.Scope.Scope>,
    result: TSESTree.Expression
): boolean {
    if (result.type === AST_NODE_TYPES.ObjectExpression) {
        return result.properties.some(function (property) {
            return property.type === AST_NODE_TYPES.Property &&
                scopesWithCaptures.has(sourceCode.getScope(property.value));
        });
    }

    return result.type === AST_NODE_TYPES.FunctionExpression && result.id !== null &&
        sourceCode.getScope(result).upper?.variables.some(function (variable) {
            return variable.name === result.id?.name &&
                variable.references.length > 0;
        }) === true;
}

function capturesFactoryScope(
    sourceCode: TSESLint.SourceCode,
    factory: Factory,
    expression: TSESTree.Expression
): boolean {
    const scope = sourceCode.getScope(factory);
    return [ ...scope.variables, ...sourceCode.getDeclaredVariables(factory) ].some(function (variable) {
        return variable.references.some(function (reference) {
            return reference.identifier.range[0] >= expression.range[0] &&
                reference.identifier.range[1] <= expression.range[1];
        });
    });
}

const unnecessaryFactoryMessage = 'Use the returned value directly. This factory only wraps a function or methods.';

export const noSuperfluousFactoryRule = buildRule({
    name: 'no-superfluous-factory',
    meta: {
        type: 'suggestion',
        docs: { description: unnecessaryFactoryMessage },
        messages: { superfluousFactory: unnecessaryFactoryMessage },
        schema: []
    },
    defaultOptions: [],
    create(context) {
        const { sourceCode } = context;
        const scopesWithCaptures = new WeakSet<TSESLint.Scope.Scope>();

        function recordLexicalBinding(node: TSESTree.Node): void {
            scopesWithCaptures.add(findLexicalBindingScope(sourceCode.getScope(node)));
        }

        function canUseResultDirectly(factory: Factory, expression: TSESTree.Expression): boolean {
            return !scopesWithCaptures.has(sourceCode.getScope(factory)) &&
                !capturesFactoryScope(sourceCode, factory, expression) &&
                !resultRetainsIdentity(sourceCode, scopesWithCaptures, expression);
        }

        return {
            ThisExpression: recordLexicalBinding,
            Super: recordLexicalBinding,
            'MetaProperty[meta.name="new"]': recordLexicalBinding,
            'CallExpression[callee.name="eval"][optional=false]'(node: TSESTree.CallExpression) {
                for (
                    let scope: TSESLint.Scope.Scope | null = sourceCode.getScope(node);
                    scope !== null;
                    scope = scope.upper
                ) {
                    scopesWithCaptures.add(scope);
                }
            },
            ':matches(FunctionDeclaration, FunctionExpression, ArrowFunctionExpression):exit'(factory: Factory) {
                if (!isSynchronousWithNoParameters(factory)) {
                    return;
                }

                const expression = findReturnedExpression(factory);
                if (
                    expression === null || !isFunctionOrMethodObject(expression) ||
                    !hasOnlyImmediateUses(sourceCode, factory, expression)
                ) {
                    return;
                }

                if (canUseResultDirectly(factory, expression)) {
                    context.report({ node: factory, messageId: 'superfluousFactory' });
                }
            }
        };
    }
});
