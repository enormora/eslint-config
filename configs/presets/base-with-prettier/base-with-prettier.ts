import type { Linter } from 'eslint';
import prettierPlugin from 'eslint-plugin-prettier';
import { baseSharedConfig } from '../base/base-shared.ts';
import { markdownLintPlugins, markdownLintRules } from '../base/markdown-lint-rules.ts';
import { packageJsonConfig } from '../base/package-json.ts';
import { plainTextLanguagePlugin } from '../base/plain-text-language.ts';
import { shellConfig } from '../base/shell.ts';
import { disable } from '../../rule-severity.ts';

const baseJsConfig = {
    files: [ '**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx,vue}' ],
    ...baseSharedConfig,
    plugins: {
        ...baseSharedConfig.plugins,
        prettier: prettierPlugin
    },
    rules: {
        ...baseSharedConfig.rules,

        'prettier/prettier': 'error',

        // Prettier owns TypeScript member delimiter formatting; the stylistic rule would only fight it.
        '@stylistic/member-delimiter-style': disable<
            'Conflicts with the active formatter over type member delimiters'
        >()
    }
};

const prettierJsonConfig = {
    files: [ '**/*.json' ],
    ignores: [ '**/package.json' ],
    language: 'plain-text/any',
    plugins: { 'plain-text': plainTextLanguagePlugin, prettier: prettierPlugin },
    rules: { 'prettier/prettier': 'error' }
};

const prettierPackageJsonConfig = {
    files: [ '**/package.json' ],
    plugins: { prettier: prettierPlugin },
    rules: { 'prettier/prettier': 'error' }
};

const prettierYamlConfig = {
    files: [ '**/*.{yml,yaml}' ],
    language: 'plain-text/any',
    plugins: { 'plain-text': plainTextLanguagePlugin, prettier: prettierPlugin },
    rules: { 'prettier/prettier': 'error' }
};

const markdownConfig = {
    files: [ '**/*.md' ],
    plugins: {
        ...markdownLintPlugins,
        prettier: prettierPlugin
    },
    // See ../base/markdown.js for why this is pinned to commonmark instead of gfm.
    language: 'markdown/commonmark',
    rules: {
        'prettier/prettier': 'error',

        ...markdownLintRules
    }
};

export const baseWithPrettierConfig = [
    baseJsConfig,
    prettierJsonConfig,
    packageJsonConfig,
    prettierPackageJsonConfig,
    markdownConfig,
    prettierYamlConfig,
    shellConfig
] as unknown as Linter.Config[];

export { withCspellWords } from '../base/cspell-config.ts';
