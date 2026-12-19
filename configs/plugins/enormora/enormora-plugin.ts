import type { Rule } from 'eslint';
import { noUseBeforeDefineRule } from './no-use-before-define.ts';
import { preferTernaryForValueSelectionRule } from './prefer-ternary-for-value-selection.ts';

export const enormoraPlugin = {
    rules: {
        'no-use-before-define': noUseBeforeDefineRule,
        'prefer-ternary-for-value-selection': preferTernaryForValueSelectionRule as unknown as Rule.RuleModule
    }
};
