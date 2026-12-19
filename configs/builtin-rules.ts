import type { Rule } from 'eslint';
import { builtinRules } from 'eslint/use-at-your-own-risk';

export const eslintBuiltinRules: ReadonlyMap<string, Rule.RuleModule> = builtinRules;
