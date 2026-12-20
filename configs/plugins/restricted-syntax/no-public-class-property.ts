import { AST_NODE_TYPES, ASTUtils, type TSESLint, type TSESTree } from '@typescript-eslint/utils';
import type { Program, Symbol as TypeSymbol, Type } from 'typescript';
import { eslintBuiltinRules } from '../../builtin-rules.ts';

type SyntaxRule = TSESLint.RuleModule<string, readonly unknown[]>;

function isBuiltinErrorSymbol(symbol: Readonly<TypeSymbol> | undefined, program: Readonly<Program>): boolean {
    if (symbol?.getName() !== 'Error') {
        return false;
    }

    return (symbol.getDeclarations() ?? []).some(function isFromStandardLibrary(declaration) {
        return program.isSourceFileDefaultLibrary(declaration.getSourceFile());
    });
}

function inheritsBuiltinError(type: Readonly<Type>, program: Readonly<Program>): boolean {
    return isBuiltinErrorSymbol(type.getSymbol(), program) ||
        (type.getBaseTypes() ?? []).some(function extendsBuiltinError(baseType) {
            return inheritsBuiltinError(baseType, program);
        });
}

function directlyExtendsBuiltinError(
    owner: TSESTree.ClassDeclaration | TSESTree.ClassExpression,
    source: TSESLint.SourceCode
): boolean {
    const { superClass } = owner;
    if (superClass?.type !== AST_NODE_TYPES.Identifier || superClass.name !== 'Error') {
        return false;
    }

    const binding = ASTUtils.findVariable(source.getScope(superClass), superClass);
    return (binding?.defs.length ?? 0) === 0;
}

function isErrorSubclass(
    owner: TSESTree.ClassDeclaration | TSESTree.ClassExpression,
    source: TSESLint.SourceCode
): boolean {
    const { program, esTreeNodeToTSNodeMap } = source.parserServices ?? {};
    if (program === null || program === undefined || esTreeNodeToTSNodeMap === undefined) {
        return directlyExtendsBuiltinError(owner, source);
    }

    const declaration = esTreeNodeToTSNodeMap.get(owner);
    const type = program.getTypeChecker().getTypeAtLocation(declaration);
    return inheritsBuiltinError(type, program);
}

function isPublicSetter(member: TSESTree.ClassElement): member is TSESTree.MethodDefinition {
    return member.type === AST_NODE_TYPES.MethodDefinition && member.kind === 'set' &&
        (member.accessibility === 'public' || member.accessibility === undefined);
}

function hasPublicSetter(getter: TSESTree.MethodDefinition, source: TSESLint.SourceCode): boolean {
    const scope = source.getScope(getter.parent);
    const name = ASTUtils.getPropertyName(getter, scope);
    return getter.parent.body.some(function settersShareProperty(member) {
        if (!isPublicSetter(member) || member.static !== getter.static) {
            return false;
        }

        const setterName = ASTUtils.getPropertyName(member, scope);
        return name === null || setterName === null || name === setterName;
    });
}

type InstanceProperty = TSESTree.MethodDefinition | TSESTree.PropertyDefinition;

function isReadonlyInstanceProperty(node: TSESTree.Node, source: TSESLint.SourceCode): node is InstanceProperty {
    if (node.type === AST_NODE_TYPES.PropertyDefinition) {
        return !node.static && node.readonly;
    }

    return node.type === AST_NODE_TYPES.MethodDefinition && !node.static &&
        node.kind === 'get' && !hasPublicSetter(node, source);
}

export function createPublicClassPropertyRule(selector: string): SyntaxRule {
    const upstreamRule = eslintBuiltinRules.get('no-restricted-syntax') as unknown as SyntaxRule | undefined;
    if (upstreamRule === undefined) {
        throw new Error('Expected ESLint to provide the no-restricted-syntax rule.');
    }

    return {
        ...upstreamRule,
        create(context) {
            const listeners = upstreamRule.create(context);
            const reportMember = listeners[selector] as TSESLint.RuleFunction<TSESTree.Node> | undefined;
            if (reportMember === undefined) {
                return listeners;
            }

            return {
                ...listeners,
                [selector](node: TSESTree.Node) {
                    if (
                        !isReadonlyInstanceProperty(node, context.sourceCode) ||
                        !isErrorSubclass(node.parent.parent, context.sourceCode)
                    ) {
                        reportMember(node);
                    }
                }
            };
        }
    };
}
