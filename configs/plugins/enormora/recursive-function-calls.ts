import type { Rule, Scope, SourceCode } from 'eslint';

type Binding = Scope.Variable;
type ReportNode = Readonly<Extract<Rule.ReportDescriptor, { readonly node: unknown; }>['node']>;
type Identifier = Extract<Scope.Reference['identifier'], { readonly type: 'Identifier'; }>;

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
        return definition.node.type === 'FunctionDeclaration';
    });
    return declarations.length === 1 && binding.references.every(function preservesBinding(reference) {
        return !reference.isWrite();
    });
}

function areStableSiblingFunctions(caller: Readonly<Binding>, callee: Readonly<Binding>): boolean {
    return Object.is(caller.scope, callee.scope) && isStableFunctionBinding(caller) && isStableFunctionBinding(callee);
}

function findCallingDeclaration(
    sourceCode: Readonly<SourceCode>,
    scope: Readonly<Scope.Scope>,
    identifier: Readonly<Identifier>
): Binding | undefined {
    const { block } = scope.variableScope;
    if (
        block.type === 'FunctionDeclaration' &&
        sourceCode.getRange(identifier)[0] >= sourceCode.getRange(block.body)[0]
    ) {
        return sourceCode.getDeclaredVariables(block).find(function ownsDeclaration(binding) {
            return binding.defs.some(function isOwnDefinition(definition) {
                return definition.type === 'FunctionName' && Object.is(definition.node, block);
            });
        });
    }

    return undefined;
}

function hasParent(identifier: Readonly<Identifier>): identifier is Identifier & Rule.NodeParentExtension {
    return Object.hasOwn(identifier, 'parent');
}

function isDirectCall(identifier: Readonly<Identifier>): boolean {
    return hasParent(identifier) &&
        identifier.parent.type === 'CallExpression' &&
        Object.is(identifier.parent.callee, identifier);
}

function resolveDeclarationCall(
    sourceCode: Readonly<SourceCode>,
    reference: Readonly<Scope.Reference>
): Call | undefined {
    const { identifier, resolved: callee } = reference;
    if (callee === null || identifier.type !== 'Identifier' || !isDirectCall(identifier)) {
        return undefined;
    }

    const caller = findCallingDeclaration(sourceCode, reference.from, identifier);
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

export function findRecursiveFunctionCalls(sourceCode: Readonly<SourceCode>): RecursiveFunctionCalls {
    const calls = new WeakMap<ReportNode | Scope.Reference['identifier'], Call>();
    const targets = new Map<Binding, Set<Binding>>();

    function recordCall(identifier: Readonly<Scope.Reference['identifier']>, call: Call): void {
        calls.set(identifier, call);
        const destinations = targets.get(call.caller) ?? new Set<Binding>();
        destinations.add(call.callee);
        targets.set(call.caller, destinations);
    }

    for (const scope of sourceCode.scopeManager.scopes) {
        for (const reference of scope.references) {
            const call = resolveDeclarationCall(sourceCode, reference);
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
