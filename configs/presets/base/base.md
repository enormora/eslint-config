# `@enormora/eslint-config-base`

[![npm](https://img.shields.io/npm/v/@enormora/eslint-config-base?label=)](https://www.npmjs.com/package/@enormora/eslint-config-base)

Base ESLint config preset, agnostic to any environment, framework, or library. Targets ESM-only projects.

`unicorn/consistent-function-scoping` requires nested functions that do not depend on their enclosing scope
to move to an outer scope.

`enormora/no-superfluous-factory` reports parameterless factories that directly return a function or a
nonempty object literal containing only methods when every local call immediately invokes the function or a method.
The rule allows exported factories, callback contracts, and results whose identity can be observed.

Variable declarations require initializers. The existing `no-undef-init` check remains enabled.

`unicorn/prefer-top-level-await` prefers top-level `await` for module initialization.
`array-func/prefer-array-from` remains enabled. The conflicting `unicorn/prefer-spread` rule stays disabled.

`unicorn/consistent-destructuring` requires reusing existing destructured bindings.
`unicorn/prefer-string-raw` prefers `String.raw` where it avoids escaped backslashes.

Array `.join()` calls require a separator, and number `.toFixed()` calls require a precision argument.
Arguments matching a local function's declared defaults should be omitted.

Borrowed built-in methods use explicit prototype references. Independent declarations belong after guard clauses
that can exit before those declarations are needed.

Regular expressions require Unicode mode (`u` or `v`) through the core `require-unicode-regexp` rule.

`enormora/no-use-before-define` extends ESLint's core rule for JavaScript and TypeScript.
It allows direct calls between hoisted function declarations in a cycle within the same lexical scope.

Nested function and constructor calls are limited to three levels by `unicorn/max-nested-calls`.

Namespace imports and wildcard re-exports are prohibited by `sonarjs/no-wildcard-import`.

`import/extensions` preserves an extension on an external package subpath when removing it would change
the target or make the import fail under Node's ESM resolution. Relative imports and local aliases
follow the preset's extension policy.

Named exports called `then` are prohibited by `no-restricted-exports` because dynamic `import()` treats a callable
`then` export as a promise-like method and invokes it.

The local `enormora/prefer-ternary-for-value-selection` rule reports simple `if/else` returns,
assignments to the same variable, and an initialized `let` followed by a conditional reassignment.
Guard returns followed by a fallback return remain allowed. The rule skips multiline or nested
expressions, complex branches, property assignments, and commented decisions. Conditional reassignment
checks also exclude initializers or conditions with potential side effects and reads of the selected
variable. It reports diagnostics without autofixes. `unicorn/prefer-ternary` is disabled.

Multiline TypeScript unions and intersections place `|` and `&` at the end of the preceding line,
matching `@stylistic/operator-linebreak`.

Code formatting is handled by [dprint](https://dprint.dev/), wired into ESLint via the
[`@ben_12/eslint-plugin-dprint`](https://www.npmjs.com/package/@ben_12/eslint-plugin-dprint) plugin. TypeScript/JavaScript
files are formatted via the `dprint/typescript` rule, and JSON, Markdown, YAML, and TOML files are formatted via their
respective `dprint/*` rules. A single `eslint --fix` covers everything and there is no need for a separate
formatter step. The dprint configuration ships inline with this preset, so no `dprint.json` is required at the consumer
project root. Markdown list formatting uses dprint's `pythonMarkdown` indentation style, with nested list items indented
by four spaces. If you'd rather use prettier, use [`@enormora/eslint-config-base-with-prettier`](../base-with-prettier/base-with-prettier.md)
instead. It is an alternative base preset and is not meant to be combined with this one.

`package.json` files get dedicated semantic linting through two plugins, parsed by
[`jsonc-eslint-parser`](https://github.com/ota-meshi/jsonc-eslint-parser):

- **[`eslint-plugin-package-json`](https://github.com/JoshuaKGoldberg/eslint-plugin-package-json)** (`package-json/*`):
    validates the shape of every field that is present (author, repository, engines, exports, scripts, peers, etc.),
    catches duplicate dependencies across `dependencies`/`devDependencies`/`peerDependencies`, sorts collections, and
    enforces `repository` shorthand and version-qualified npm override selectors. Package naming scopes remain unrestricted.
    The metadata `require-*` rules (which would demand every package declare e.g.
    `funding` or `cpu`) and `order-properties` are off; opt in by overriding individual rules in your own config.
    For the same reason, dprint's `packageJson.applyConventions` sorting is disabled in `jsonDprintConfig`.
- **[`eslint-plugin-json-schema-validator`](https://github.com/ota-meshi/eslint-plugin-json-schema-validator)**
    (`json-schema-validator/no-invalid`): validates the file against [schemastore.org](https://www.schemastore.org/)'s
    `package.json` schema, catching invalid values that the field-shape rules above can't see (e.g. unknown
    `engines.node` operators, malformed `exports` conditions).

Markdown files additionally get semantic linting through four language-aware plugins, all riding on
[`@eslint/markdown`](https://github.com/eslint/markdown)'s `language: "markdown/commonmark"`:

- **`@eslint/markdown`** (`markdown/*`): heading order, missing alt text, broken link fragments, fenced-code
    language, duplicate definitions, etc. (the official ESLint markdown plugin).
- **[`eslint-plugin-markdown-links`](https://github.com/ota-meshi/eslint-plugin-markdown-links)** (`markdown-links/*`)
    checks local file paths in markdown links/images exist on disk, that same-file `#fragment` targets exist, and
    flags self-destination links. The network-based `no-dead-urls` is off by default to keep CI deterministic; flip it
    on locally if you want it.
- **[`eslint-plugin-markdown-preferences`](https://github.com/ota-meshi/eslint-plugin-markdown-preferences)**
    (`markdown-preferences/*`): only the 8 rules from this plugin's `recommended` config are on (blockquote alignment,
    hard-linebreak style, no-laziness blockquotes, prefer-autolinks, prefer-fenced-code-blocks, etc.). The other 45 are
    off because they overlap with dprint formatting; flip on individually if a stricter style fits your project.
- **[`eslint-plugin-unicorn`](https://github.com/sindresorhus/eslint-plugin-unicorn)** (`unicorn/*`): the three
    Markdown-aware rules `no-empty-link-text`, `no-javascript-url`, and `no-leading-empty-lines`.

`@eslint/markdown` declares `language: "markdown/commonmark"` for `.md` files, so the AST root becomes an mdast
`root` node rather than an ESTree `Program`; a small in-repo adapter wraps `dprint/markdown` so it fires on the mdast
`root` selector and runs in the same pass as the linters. The published rule is `dprint-markdown/markdown` with the
same behavior and config, just adapted to the markdown language.

(Why commonmark and not gfm? `@eslint/markdown@9.0.0`'s GFM language splits autolink literals into text nodes without
position info, so rules like `markdown/no-invalid-label-refs` crash ESLint on input such as `(text)[https://example.com]`.
This is pinned to `commonmark` until upstream ships a fix. The GFM-only rules `markdown/no-bare-urls` and
`markdown/table-column-count` are therefore off.)

Because `language: "markdown/commonmark"` overrides parsing for `.md` files, any later config block that targets all
files with JS-only rules (e.g. `eslint-plugin-n`) will try to run on `.md` and crash. When layering additional presets,
scope them to JS/TS files explicitly:

```javascript
import { baseConfig } from '@enormora/eslint-config-base';
import { nodeConfig } from '@enormora/eslint-config-node';

export default [
    ...baseConfig,
    { ...nodeConfig, files: [ '**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}' ] }
];
```

## Install & Setup

Install the `@enormora/eslint-config-base` package via npm:

```bash
npm install --save-dev @enormora/eslint-config-base
```

Create an ESLint configuration file (e.g., `eslint.config.js`) in your project and spread the base config into the
configuration array:

```javascript
import { baseConfig } from '@enormora/eslint-config-base';

export default [
    {
        ignores: [ 'dist/**/*' ]
    },
    ...baseConfig
];
```

`baseConfig` is an array of flat config blocks. The first block targets `**/*.{js,mjs,cjs}` and carries the lint rules.
The remaining blocks each enable one formatter or linter scoped to a default file glob:

| Block         | Files                                      | Rule(s)                                                                                             |
| :------------ | :----------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| JavaScript/TS | `**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx,vue}` | `dprint/typescript`                                                                                 |
| JSON          | `**/*.json`                                | `dprint/json`                                                                                       |
| package.json  | `**/package.json`                          | `package-json/*`, `json-schema-validator/no-invalid`                                                |
| Markdown      | `**/*.md`                                  | `dprint-markdown/markdown`, `markdown/*`, `markdown-links/*`, `markdown-preferences/*`, `unicorn/*` |
| YAML          | `**/*.{yml,yaml}`                          | `dprint/yaml`                                                                                       |
| Shell         | `**/*.sh`                                  | `shell/*` (POSIX)                                                                                   |
| TOML          | `**/*.toml`                                | `dprint/toml`                                                                                       |

### Shell scripts

`.sh` files are linted as POSIX shell with explicitly configured rules from
[`@eslint/shell`](https://github.com/eslint/shell). These catch unquoted expansions, unused variables, unsafe `read`,
unguarded `cd`, and other common mistakes. All shell rules report errors. Shell formatting is not included, and these
rules do not replace the full ShellCheck rule set.

The configured dialect controls parsing, regardless of the shebang. For Bash scripts, apply
[`@enormora/eslint-config-bash`](../bash/bash.md) after base. It switches `.sh` to Bash and adds `.bash` files.
Narrow its `files` patterns when mixing POSIX and Bash scripts. Extensionless scripts require an explicit `files` pattern.

### Linting hidden directories

ESLint's CLI walker skips dot-directories such as `.github/` when you run `eslint .`. Because the dprint formatter
blocks above match against file paths, they will silently _not_ run on files inside `.github/` (CI workflows, issue
templates, dependabot/renovate configs) unless you pass that path to ESLint explicitly. The recommended lint script is
therefore:

```json
{
    "scripts": {
        "lint": "eslint . .github"
    }
}
```

### Customizing or disabling a formatter

Because the formatter blocks are plain flat config, you override them the same way as any other ESLint config by
adding a later block whose `files` glob overlaps the one you want to change. Later blocks win.

Disable a formatter entirely:

```javascript
export default [
    ...baseConfig,
    { files: [ '**/*.json' ], rules: { 'dprint/json': 'off' } }
];
```

Scope a formatter to a different path (turn the default off, then re-enable on your paths):

```javascript
export default [
    ...baseConfig,
    { files: [ '**/*.json' ], rules: { 'dprint/json': 'off' } },
    { files: [ 'src/**/*.json' ], rules: { 'dprint/json': 'error' } }
];
```

Ignore specific paths from formatting:

```javascript
export default [
    ...baseConfig,
    { ignores: [ 'vendor/**/*.json', 'fixtures/**/*.md' ] }
];
```

### Tweaking markdown lint rules

To override any markdown rule (from `@eslint/markdown`, `markdown-links`, or `markdown-preferences`), add a later block
with the same pattern as for any other ESLint rule:

```javascript
export default [
    ...baseConfig,
    {
        files: [ '**/*.md' ],
        rules: {
            'markdown/no-html': 'off',
            'markdown/fenced-code-language': [ 'error', { required: [ 'js', 'ts' ] } ],
            // Turn the opt-in network-based dead-link check on locally:
            'markdown-links/no-dead-urls': 'error',
            // Opt into a stricter formatting rule from markdown-preferences:
            'markdown-preferences/heading-casing': [ 'error', { style: 'Sentence case' } ]
        }
    }
];
```

### Tweaking dprint options

To override an individual dprint option (e.g. line width, quote style), add a later block that re-configures the rule
with your own `config`:

```javascript
import { baseConfig, typescriptDprintConfig } from '@enormora/eslint-config-base';

export default [
    ...baseConfig,
    {
        files: [ '**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx,vue}' ],
        rules: {
            'dprint/typescript': [ 'error', { config: { ...typescriptDprintConfig, lineWidth: 100 } } ]
        }
    }
];
```
