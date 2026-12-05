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

function findLexicalBindingScope(scope: TSESLint.Scope.Scope): TSESLint.Scope.Scope {
    const { variableScope } = scope;
    return variableScope.block.type === AST_NODE_TYPES.ArrowFunctionExpression && variableScope.upper !== null
        ? findLexicalBindingScope(variableScope.upper)
        : variableScope;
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
                const scope = sourceCode.getScope(factory);
                if (expression === null || !isFunctionOrMethodObject(expression) || scopesWithCaptures.has(scope)) {
                    return;
                }

                const capturesFactory = [ ...scope.variables, ...sourceCode.getDeclaredVariables(factory) ]
                    .some(function isReferencedByResult(variable) {
                        return variable.references.some(function isInsideResult(reference) {
                            return reference.identifier.range[0] >= expression.range[0] &&
                                reference.identifier.range[1] <= expression.range[1];
                        });
                    });
                if (!capturesFactory) {
                    context.report({ node: factory, messageId: 'superfluousFactory' });
                }
            }
        };
    }
});
