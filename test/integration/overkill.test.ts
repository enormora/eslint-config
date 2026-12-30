import assert from 'node:assert';
import stylisticPlugin from '@stylistic/eslint-plugin';
import { Linter } from 'eslint';
import { suite, test } from 'mocha';
import { overkillConfig, overkillMicrotestConfig } from '../../configs/presets/overkill/overkill.ts';

function lintOverkillTest(config: Linter.Config): readonly (string | null)[] {
    const linter = new Linter();
    const reports = linter.verify(
        [
            "import { runIfMain, test } from '@overkill-dev/test';",
            "export const testNode = test('escapes', scope => scope.assert);",
            "test('loose assertion', scope => scope.assert.includes(output, 'ready'));",
            'await runIfMain(import.meta, testNode);'
        ]
            .join('\n'),
        [ { plugins: { '@stylistic': stylisticPlugin } }, config ],
        'sample.test.js'
    );
    return reports.map(function (report) {
        return report.ruleId;
    });
}

suite('overkill integration', function () {
    test('rejects direct execution and allows loose assertions in regular tests', function () {
        assert.deepStrictEqual(
            lintOverkillTest(overkillConfig),
            [ 'overkill/no-scope-escape', 'overkill/consistent-run-if-main' ],
            'Regular tests must reject direct execution and allow loose assertions'
        );
    });

    test('rejects direct execution and loose assertions in microtests', function () {
        assert.deepStrictEqual(
            lintOverkillTest(overkillMicrotestConfig),
            [ 'overkill/no-scope-escape', 'overkill/no-loose-assertions', 'overkill/consistent-run-if-main' ],
            'Microtests must reject direct execution and loose assertions'
        );
    });
});
