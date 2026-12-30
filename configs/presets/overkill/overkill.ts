import { overkillPlugin } from '@overkill-dev/eslint-plugin';
import type { Linter } from 'eslint';
import { testRuleSet } from '../test-base/test-base.ts';
import { disable } from '../../rule-severity.ts';

export const overkillConfig = {
    plugins: {
        overkill: overkillPlugin
    },
    rules: {
        ...testRuleSet.rules,

        'overkill/consistent-run-if-main': [ 'error', 'always' ],
        'overkill/no-conditional-assertions': 'error',
        'overkill/no-constant-actual-assert': 'error',
        'overkill/no-duplicate-assertions': 'error',
        'overkill/no-loose-assertions': disable<'Regular tests may assert only the stable parts of an output'>(),
        'overkill/no-reexported-test-node': 'error',
        'overkill/no-scope-escape': 'error',
        'overkill/no-self-comparison': 'error',
        'overkill/no-setup-in-error-assertion': 'error',
        'overkill/no-shared-mutable-test-state': 'error',
        'overkill/no-single-use-trivial-assertion': 'error',
        'overkill/prefer-semantic-assertions': 'error',
        'overkill/prefer-table': 'error'
    }
} as unknown as Linter.Config;

export const overkillMicrotestConfig: Linter.Config = {
    ...overkillConfig,
    rules: {
        ...overkillConfig.rules,
        'overkill/no-loose-assertions': 'error'
    }
};
