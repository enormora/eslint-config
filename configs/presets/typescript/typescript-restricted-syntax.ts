import type { Rule } from 'eslint';
import { createPublicClassPropertyRule } from '../../plugins/restricted-syntax/no-public-class-property.ts';
import { createRestrictedSyntaxPlugin, type RestrictedSyntaxPlugin } from '../../rule-sets/restricted-syntax.ts';

export function createTypescriptRestrictedSyntaxPlugin(
    publicClassPropertySelector: string
): RestrictedSyntaxPlugin {
    const publicClassPropertyRule = createPublicClassPropertyRule(publicClassPropertySelector);
    return createRestrictedSyntaxPlugin(
        [ 'no-ts-enum-declaration', 'no-inline-signature-type-literal' ],
        { 'no-public-class-property': publicClassPropertyRule as unknown as Rule.RuleModule }
    );
}
