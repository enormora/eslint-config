import type { Rule } from 'eslint';
import { eslintBuiltinRules } from '../../builtin-rules.ts';
import { findRecursiveFunctionCalls, type RecursiveFunctionCalls } from './recursive-function-calls.ts';

const upstreamRule = eslintBuiltinRules.get('no-use-before-define');
if (upstreamRule === undefined) {
    throw new Error('Expected ESLint to provide the no-use-before-define rule.');
}

type RuleDiagnostic = Rule.ReportDescriptor;
type NodeDiagnostic = Extract<RuleDiagnostic, { readonly node: unknown; }>;

function hasReportNode(diagnostic: RuleDiagnostic): diagnostic is NodeDiagnostic {
    return Object.hasOwn(diagnostic, 'node');
}

export const noUseBeforeDefineRule: typeof upstreamRule = {
    ...upstreamRule,
    create(context) {
        let recursiveCalls: RecursiveFunctionCalls | null = null;
        const report: typeof context.report = function (diagnostic) {
            if (recursiveCalls === null) {
                recursiveCalls = findRecursiveFunctionCalls(context.sourceCode);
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
