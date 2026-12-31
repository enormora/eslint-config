import shellPlugin from '@eslint/shell';
import { suite, test } from 'mocha';
import { baseConfig } from '../base/base.ts';
import { baseWithPrettierConfig } from '../base-with-prettier/base-with-prettier.ts';
import {
    checkAllPluginRulesConfigured,
    checkUnknownPluginRulesAreNotConfigured,
    mergeConfigRules
} from '../../test-support/rules-configuration.ts';
import { bashConfig } from './bash.ts';

for (
    const [ name, configs ] of [
        [ 'base', baseConfig ],
        [ 'base with prettier', baseWithPrettierConfig ],
        [ 'bash', [ bashConfig ] ]
    ] as const
) {
    const rules = mergeConfigRules(configs);

    suite(`${name} preset shell rules`, function () {
        test('all shell rules are configured', function () {
            checkAllPluginRulesConfigured({
                ruleConfigSet: rules,
                pluginRules: shellPlugin.rules,
                pluginName: 'shell'
            });
        });

        test('no unknown shell rules are configured', function () {
            checkUnknownPluginRulesAreNotConfigured({
                ruleConfigSet: rules,
                pluginRules: shellPlugin.rules,
                pluginName: 'shell'
            });
        });
    });
}
