import type { Rule } from 'eslint';
import { eslintBuiltinRules } from '../builtin-rules.ts';

type RestrictedImportsPlugin = {
    readonly rules: Readonly<Record<string, Rule.RuleModule | undefined>>;
};

const noRestrictedImportsRule = eslintBuiltinRules.get('no-restricted-imports');

export function createRestrictedImportsPlugin(ruleNames: readonly string[]): RestrictedImportsPlugin {
    const wrapperEntries = Object.fromEntries(
        ruleNames.map(function toRuleEntry(ruleName: string) {
            return [ ruleName, noRestrictedImportsRule ];
        })
    );
    return {
        rules: wrapperEntries
    };
}
