import type { Rule } from 'eslint';
import { noSuperfluousFactoryRule } from './no-superfluous-factory.ts';
import { noUseBeforeDefineRule } from './no-use-before-define.ts';
import { preferTernaryForValueSelectionRule } from './prefer-ternary-for-value-selection.ts';

export const enormoraPlugin = {
    rules: {
        'no-superfluous-factory': noSuperfluousFactoryRule as unknown as Rule.RuleModule,
        'no-use-before-define': noUseBeforeDefineRule,
        'prefer-ternary-for-value-selection': preferTernaryForValueSelectionRule as unknown as Rule.RuleModule
    }
};
