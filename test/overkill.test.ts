import { overkillPlugin } from '@overkill-dev/eslint-plugin';
import { suite, test } from 'mocha';
import { overkillConfig } from '../configs/presets/overkill/overkill.ts';
import { checkAllPluginRulesConfigured, checkAllTestRulesConfigured } from './rules-configuration.ts';

suite('overkill preset', function () {
    test('configures every Overkill rule', function () {
        checkAllPluginRulesConfigured({
            ruleConfigSet: overkillConfig.rules,
            pluginRules: overkillPlugin.rules,
            pluginName: 'overkill'
        });
    });

    test('applies the shared test rules', function () {
        checkAllTestRulesConfigured({ ruleConfigSet: overkillConfig.rules });
    });
});
