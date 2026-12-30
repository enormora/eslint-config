import { suite, test } from 'mocha';
import { typescriptConfig } from '../../presets/typescript/typescript.ts';
import {
    checkAllPluginRulesConfigured,
    checkUnknownPluginRulesAreNotConfigured
} from '../../test-support/rules-configuration.ts';
import {
    enormoraTypescriptPlugin
} from './enormora-typescript-plugin.ts';

suite('enormora-typescript plugin', function () {
    test('all enormora-typescript rules are configured', function () {
        checkAllPluginRulesConfigured({
            ruleConfigSet: typescriptConfig.rules,
            pluginRules: enormoraTypescriptPlugin.rules,
            pluginName: 'enormora-typescript'
        });
    });

    test('no unknown enormora-typescript rules are configured', function () {
        checkUnknownPluginRulesAreNotConfigured({
            ruleConfigSet: typescriptConfig.rules,
            pluginRules: enormoraTypescriptPlugin.rules,
            pluginName: 'enormora-typescript'
        });
    });
});
