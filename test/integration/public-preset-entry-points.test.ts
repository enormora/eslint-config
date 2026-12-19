import assert from 'node:assert';
import { ESLint } from 'eslint';
import { suite, test } from 'mocha';

const barrelRule = 'no-barrel-files/no-barrel-files';

const barrelLintOptions: ESLint.Options = {
    overrideConfig: [
        { linterOptions: { noInlineConfig: true } },
        { files: [ '**/*.ts' ], languageOptions: { parserOptions: { projectService: false } } }
    ],
    ruleFilter(rule) {
        return rule.ruleId === barrelRule;
    }
};

suite('public preset re-exports', function () {
    test('allows the re-exports at the five public preset entry points', async function () {
        const eslint = new ESLint(barrelLintOptions);
        const results = await eslint.lintFiles([
            'configs/presets/ava/ava.ts',
            'configs/presets/base-with-prettier/base-with-prettier.ts',
            'configs/presets/base/base.ts',
            'configs/presets/mocha/mocha.ts',
            'configs/presets/vitest/vitest.ts'
        ]);

        assert.deepStrictEqual(
            results.flatMap(function getMessages(result) {
                return result.messages;
            }),
            []
        );
    });

    test('reports re-exports in an internal module', async function () {
        const eslint = new ESLint(barrelLintOptions);
        const results = await eslint.lintText("export { config } from './leaf.js';", {
            filePath: 'configs/presets/internal-barrel.js'
        });

        const ruleIds = results.flatMap(function getRuleIds(result) {
            return result.messages.map(function getRuleId(message) {
                return message.ruleId;
            });
        });
        assert.deepStrictEqual(ruleIds, [ barrelRule ]);
    });
});
