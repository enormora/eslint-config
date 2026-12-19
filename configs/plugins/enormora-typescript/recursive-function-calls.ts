import { AST_NODE_TYPES, type TSESLint, type TSESTree } from '@typescript-eslint/utils';

type Binding = TSESLint.Scope.Variable;
type ReportNode = TSESTree.Node | TSESTree.Token;

type Call = {
    readonly caller: Binding;
    readonly callee: Binding;
};

type CallTargets = ReadonlyMap<Binding, ReadonlySet<Binding>>;

export type RecursiveFunctionCalls = {
    readonly includes: (node: ReportNode) => boolean;
};

function isStableFunctionBinding(binding: Readonly<Binding>): boolean {
    const declarations = binding.defs.filter(function isFunctionDeclaration(definition) {
        return definition.node.type === AST_NODE_TYPES.FunctionDeclaration;
    });
    return declarations.length === 1 && binding.references.every(function preservesBinding(reference) {
        return !reference.isWrite();
    });
}

function areStableSiblingFunctions(caller: Readonly<Binding>, callee: Readonly<Binding>): boolean {
    return Object.is(caller.scope, callee.scope) && isStableFunctionBinding(caller) && isStableFunctionBinding(callee);
}

function findCallingDeclaration(
    scope: Readonly<TSESLint.Scope.Scope>,
    identifier: Readonly<TSESLint.Scope.Reference['identifier']>
): Binding | undefined {
    const { block, upper } = scope.variableScope;
    if (
        block.type === AST_NODE_TYPES.FunctionDeclaration &&
        block.id !== null &&
        identifier.range[0] >= block.body.range[0]
    ) {
        return upper?.set.get(block.id.name);
    }

    return undefined;
}

function resolveDeclarationCall(
    scope: Readonly<TSESLint.Scope.Scope>,
    reference: Readonly<TSESLint.Scope.Reference>
): Call | undefined {
    const { identifier, resolved: callee } = reference;
    const invocation = identifier.parent;
    if (
        callee === null ||
        invocation.type !== AST_NODE_TYPES.CallExpression ||
        !Object.is(invocation.callee, identifier)
    ) {
        return undefined;
    }

    const caller = findCallingDeclaration(scope, identifier);
    return caller !== undefined && areStableSiblingFunctions(caller, callee) ? { caller, callee } : undefined;
}

function canReach(targets: CallTargets, source: Readonly<Binding>, destination: Readonly<Binding>): boolean {
    const visited = new Set([ source ]);
    const pending = [ source ];

    for (let binding = pending.pop(); binding !== undefined; binding = pending.pop()) {
        if (Object.is(binding, destination)) {
            return true;
        }

        targets.get(binding)?.forEach(function queueUnvisited(target) {
            if (!visited.has(target)) {
                visited.add(target);
                pending.push(target);
            }
        });
    }

    return false;
}

export function findRecursiveFunctionCalls(scopes: readonly TSESLint.Scope.Scope[]): RecursiveFunctionCalls {
    const calls = new WeakMap<ReportNode, Call>();
    const targets = new Map<Binding, Set<Binding>>();

    function recordCall(identifier: ReportNode, call: Call): void {
        calls.set(identifier, call);
        const destinations = targets.get(call.caller) ?? new Set<Binding>();
        destinations.add(call.callee);
        targets.set(call.caller, destinations);
    }

    for (const scope of scopes) {
        for (const reference of scope.references) {
            const call = resolveDeclarationCall(scope, reference);
            if (call !== undefined) {
                recordCall(reference.identifier, call);
            }
        }
    }

    return {
        includes(node) {
            const call = calls.get(node);
            return call !== undefined && canReach(targets, call.callee, call.caller);
        }
    };
}
