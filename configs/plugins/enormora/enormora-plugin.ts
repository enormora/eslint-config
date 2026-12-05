import type { Rule } from 'eslint';
import { noSuperfluousFactoryRule } from './no-superfluous-factory.ts';
import { preferTernaryForValueSelectionRule } from './prefer-ternary-for-value-selection.ts';

export const enormoraPlugin = {
    rules: {
        'no-superfluous-factory': noSuperfluousFactoryRule as unknown as Rule.RuleModule,
        'prefer-ternary-for-value-selection': preferTernaryForValueSelectionRule as unknown as Rule.RuleModule
    }
};
