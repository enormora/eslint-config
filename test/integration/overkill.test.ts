import assert from 'node:assert';
import stylisticPlugin from '@stylistic/eslint-plugin';
import { Linter } from 'eslint';
import { suite, test } from 'mocha';
import { overkillConfig, overkillMicrotestConfig } from '../../configs/presets/overkill/overkill.ts';

function lintOverkillTest(config: Linter.Config): readonly (string | null)[] {
    const linter = new Linter();
    const reports = linter.verify(
        [
            "import { test } from '@overkill-dev/test';",
            "test('escapes', scope => scope.assert);",
            "test('loose assertion', scope => scope.assert.includes(output, 'ready'));"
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
    test('allows loose assertions in regular tests', function () {
        assert.deepStrictEqual(
            lintOverkillTest(overkillConfig),
            [ 'overkill/consistent-run-if-main', 'overkill/no-scope-escape' ],
            'Regular tests must allow loose assertions'
        );
    });

    test('reports loose assertions in microtests', function () {
        assert.deepStrictEqual(
            lintOverkillTest(overkillMicrotestConfig),
            [ 'overkill/consistent-run-if-main', 'overkill/no-scope-escape', 'overkill/no-loose-assertions' ],
            'Microtests must report loose assertions'
        );
    });
});
