import assert from 'node:assert';
import path from 'node:path';
import { suite, test } from 'mocha';
import { packageImportPlugin } from '../../configs/plugins/import/import-plugin.ts';
import { nodeConfigFileConfig } from '../../configs/presets/node/node.ts';
import { lintSource } from './lint-fixture.ts';

const toolConfiguration = 'prettier.config.js';
const source = 'export default {};';
const importRules = {
    plugins: { import: packageImportPlugin },
    rules: { 'import/no-unused-modules': [ 'error', { unusedExports: true, src: [ toolConfiguration ] } ] }
};

suite('node config file exports', function () {
    test('accepts a config export loaded by a tool', function () {
        const toolPreset = { ...nodeConfigFileConfig, files: [ toolConfiguration ] };
        const reports = lintSource([ importRules, toolPreset ], source, path.resolve(toolConfiguration));

        assert.deepStrictEqual(reports, []);
    });
});
