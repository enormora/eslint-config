import assert from 'node:assert';
import path from 'node:path';
import type { Linter } from 'eslint';
import { createNodeResolver } from 'eslint-plugin-import-x';
import { suite, test } from 'mocha';
import { baseSharedConfig } from '../../configs/presets/base/base-shared.ts';
import { typescriptConfig } from '../../configs/presets/typescript/typescript.ts';
import { lintSource, resolveFixture } from './lint-fixture.ts';

async function lintImportExtensions(
    specifier: string,
    extraConfigs: readonly Linter.Config[]
): Promise<readonly (string | undefined)[]> {
    const { filePath } = await resolveFixture('base-typescript', 'package-imports.ts');
    const extensionConfig = {
        files: [ '**/*.ts' ],
        plugins: { import: baseSharedConfig.plugins.import },
        settings: typescriptConfig.settings,
        rules: { 'import/extensions': typescriptConfig.rules?.['import/extensions'] }
    };
    const messages = lintSource([ extensionConfig, ...extraConfigs ], `import '${specifier}';`, filePath);
    return messages.map(function readMessageId(message) {
        return message.messageId;
    });
}

suite('base+typescript package subpath extensions', function () {
    test('accepts a JavaScript extension required by a package subpath', async function () {
        const reports = await lintImportExtensions('typescript/lib/typescript.js', []);

        assert.deepStrictEqual(reports, []);
    });

    test('reports an unnecessary extension on a package subpath', async function () {
        const reports = await lintImportExtensions('prettier/parser-babel.js', []);

        assert.deepStrictEqual(reports, [ 'unexpected' ]);
    });

    test('checks extensions on local aliases that shadow package subpaths', async function () {
        const subpath = 'typescript/lib/typescript.js';
        const localModule = path.resolve('prettier.config.js');
        const resolver = createNodeResolver({
            alias: {
                [subpath]: [ localModule ],
                'typescript/lib/typescript': [ localModule ]
            }
        });
        const aliasConfig = { settings: { 'import-x/resolver-next': [ resolver ] } };
        const reports = await lintImportExtensions(subpath, [ aliasConfig ]);

        assert.deepStrictEqual(reports, [ 'unexpected' ]);
    });
});
