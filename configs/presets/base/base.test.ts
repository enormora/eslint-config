import { suite, test } from 'mocha';
import { basePluginRuleSet } from '../../test-support/base-plugin-rule-set.ts';
import {
    checkAllCoreRulesConfigured,
    checkAllPluginRulesConfigured,
    assertConfigToHaveNoValidationIssues,
    checkUnknownCoreRulesAreNotConfigured,
    checkUnknownPluginRulesAreNotConfigured,
    mergeConfigRules
} from '../../test-support/rules-configuration.ts';
import { baseConfig } from './base.ts';

const baseConfigRules = mergeConfigRules(baseConfig);

function pluginCoverageSuite(pluginName: string, pluginRules: Readonly<Record<string, unknown>> | undefined): void {
    suite(pluginName, function () {
        test('all rules are configured', function () {
            checkAllPluginRulesConfigured({ ruleConfigSet: baseConfigRules, pluginRules, pluginName });
        });

        test('no unknown rules are configured', function () {
            checkUnknownPluginRulesAreNotConfigured({ ruleConfigSet: baseConfigRules, pluginRules, pluginName });
        });
    });
}

suite('base preset', function () {
    test('all core rules are configured', function () {
        checkAllCoreRulesConfigured({ ruleConfigSet: baseConfigRules });
    });

    test('does not contain removed core rules', function () {
        checkUnknownCoreRulesAreNotConfigured({ ruleConfigSet: baseConfigRules });
    });

    for (const [ pluginName, pluginRules ] of Object.entries(basePluginRuleSet)) {
        pluginCoverageSuite(pluginName, pluginRules);
    }

    test('base preset config has no validation errors', function () {
        assertConfigToHaveNoValidationIssues(baseConfig);
    });
});
