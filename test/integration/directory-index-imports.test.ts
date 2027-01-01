import assert from 'node:assert';
import path from 'node:path';
import { suite, test } from 'mocha';
import { baseSharedConfig } from '../../configs/presets/base/base-shared.ts';
import { typescriptConfig } from '../../configs/presets/typescript/typescript.ts';
import { lintSource } from './lint-fixture.ts';

const pathSegmentRules = {
    files: [ '**/*.ts' ],
    plugins: { import: baseSharedConfig.plugins.import },
    settings: typescriptConfig.settings,
    rules: { 'import/no-useless-path-segments': baseSharedConfig.rules['import/no-useless-path-segments'] }
};

const importingFile = path.resolve('test/fixtures/directory-index/index.test.ts');

function reportPathSegments(specifier: string): readonly (string | undefined)[] {
    const messages = lintSource([ pathSegmentRules ], `import '${specifier}';`, importingFile);
    return messages.map(function readMessageId(message) {
        return message.messageId;
    });
}

suite('directory index imports', function () {
    test('accepts the index file name that ES modules require', function () {
        assert.deepStrictEqual(reportPathSegments('./index.ts'), []);
    });

    test('reports a segment that leads back to the same directory', function () {
        assert.deepStrictEqual(reportPathSegments('./../directory-index/index.ts'), [ 'useless' ]);
    });
});
