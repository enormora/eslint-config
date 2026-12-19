import assert from 'node:assert';
import { Linter } from 'eslint';
import { suite, test } from 'mocha';
import { typescriptConfig } from '../../configs/presets/typescript/typescript.ts';

const { languageOptions, plugins, rules } = typescriptConfig;
if (languageOptions === undefined || plugins === undefined || rules === undefined) {
    throw new Error('Expected the TypeScript preset to configure its parser, plugins, and rules.');
}

const declarationOrderPlugins = {
    '@typescript-eslint': plugins['@typescript-eslint'],
    'enormora-typescript': plugins['enormora-typescript']
};
const declarationOrderLanguageOptions = { parser: languageOptions.parser };
const declarationOrderRules = Object.fromEntries(
    Object.entries(rules).filter(function isDeclarationOrderRule(entry) {
        const [ name ] = entry;
        return name.endsWith('/no-use-before-define');
    })
);

function lintDeclarationOrder(code: string): readonly string[] {
    const linter = new Linter();
    const messages = linter.verify(code, {
        files: [ '**/*.ts' ],
        languageOptions: declarationOrderLanguageOptions,
        plugins: declarationOrderPlugins,
        rules: declarationOrderRules
    }, 'declaration-order.ts');

    return messages.map(function getMessage(report) {
        return report.message;
    });
}

type DeclarationOrderCase = {
    readonly name: string;
    readonly statements: readonly string[];
    readonly expectedMessages: readonly string[];
};

const declarationOrderCases: readonly DeclarationOrderCase[] = [
    {
        name: 'allows mutually recursive function declarations',
        statements: [
            'function left() { right(); }',
            'function right() { left(); }'
        ],
        expectedMessages: []
    },
    {
        name: 'allows a cycle through three functions',
        statements: [
            'function first() { second(); }',
            'function second() { third(); }',
            'function third() { first(); }'
        ],
        expectedMessages: []
    },
    {
        name: 'reports a forward call into a cycle from outside it',
        statements: [
            'function start() { left(); }',
            'function left() { right(); }',
            'function right() { left(); }'
        ],
        expectedMessages: [ "'left' was used before it was defined." ]
    },
    {
        name: 'reports a top-level forward call to a member of a cycle',
        statements: [
            'left();',
            'function left() { right(); }',
            'function right() { left(); }'
        ],
        expectedMessages: [ "'left' was used before it was defined." ]
    },
    {
        name: 'reports a forward call when a shadowed name prevents a cycle',
        statements: [
            'function left() { right(); }',
            'function right(left: () => void) { left(); }'
        ],
        expectedMessages: [ "'right' was used before it was defined." ]
    },
    {
        name: 'reports a forward call when the target binding is reassigned',
        statements: [
            'function left() { right(); }',
            'function right() { left(); }',
            'right = function () {};'
        ],
        expectedMessages: [ "'right' was used before it was defined." ]
    },
    {
        name: 'reports a forward function value reference inside a cycle',
        statements: [
            'function left() { right(); return right; }',
            'function right() { left(); }'
        ],
        expectedMessages: [ "'right' was used before it was defined." ]
    },
    {
        name: 'reports a forward call to a function assigned to a constant',
        statements: [
            'function left() { right(); }',
            'const right = () => left();'
        ],
        expectedMessages: [ "'right' was used before it was defined." ]
    }
];

suite('TypeScript declaration order', function () {
    for (const scenario of declarationOrderCases) {
        test(scenario.name, function () {
            const code = scenario.statements.join('\n');
            assert.deepStrictEqual(lintDeclarationOrder(code), scenario.expectedMessages);
        });
    }
});
