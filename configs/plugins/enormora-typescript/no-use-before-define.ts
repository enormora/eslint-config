import typescriptPlugin from '@typescript-eslint/eslint-plugin';
import type { TSESLint, TSESTree } from '@typescript-eslint/utils';
import { findRecursiveFunctionCalls, type RecursiveFunctionCalls } from './recursive-function-calls.ts';

const upstreamRule = typescriptPlugin.rules['no-use-before-define'];
if (upstreamRule === undefined) {
    throw new Error('Expected typescript-eslint to provide the no-use-before-define rule.');
}

type RuleDiagnostic = TSESLint.ReportDescriptor<string>;
type NodeDiagnostic = Extract<RuleDiagnostic, { readonly node: TSESTree.Node | TSESTree.Token; }>;

function hasReportNode(diagnostic: RuleDiagnostic): diagnostic is NodeDiagnostic {
    return Object.hasOwn(diagnostic, 'node');
}

export const noUseBeforeDefineRule: typeof upstreamRule = {
    ...upstreamRule,
    create(context) {
        let recursiveCalls: RecursiveFunctionCalls | null = null;
        const report: typeof context.report = function (diagnostic) {
            if (recursiveCalls === null) {
                const scopes = context.sourceCode.scopeManager?.scopes ?? [];
                recursiveCalls = findRecursiveFunctionCalls(scopes);
            }
            if (!hasReportNode(diagnostic) || !recursiveCalls.includes(diagnostic.node)) {
                context.report(diagnostic);
            }
        };

        const delegatedContext = Object.create(context, {
            report: { value: report }
        }) as typeof context;

        return upstreamRule.create(delegatedContext);
    }
};
