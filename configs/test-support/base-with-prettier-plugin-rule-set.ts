import prettierPlugin from 'eslint-plugin-prettier';
import { basePluginRuleSet, type PluginRuleSet } from './base-plugin-rule-set.ts';

export const baseWithPrettierPluginRuleSet: PluginRuleSet = {
    ...basePluginRuleSet,
    'eslint-plugin-prettier': prettierPlugin.rules
};
