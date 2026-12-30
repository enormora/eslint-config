# `@enormora/eslint-config-overkill`

ESLint configs for Overkill test entries. Both apply the shared test rule overrides.

- `overkillConfig` enables every Overkill rule except `overkill/no-loose-assertions`, so regular tests can check stable parts of an output.
- `overkillMicrotestConfig` enables every Overkill rule, including `overkill/no-loose-assertions`.

Requires Node.js 26.9 or later within the 26.x line, ESLint 10.7 or later within the 10.x line, and TypeScript 6.0.3 or later within the 6.0.x line.

## Install & Setup

```bash
npm install --save-dev @enormora/eslint-config-base @enormora/eslint-config-overkill
```

Apply the preset after your base and language configs. Scope it to the files Overkill discovers as test entries.

```javascript
import { baseConfig } from '@enormora/eslint-config-base';
import { overkillConfig, overkillMicrotestConfig } from '@enormora/eslint-config-overkill';

export default [
    ...baseConfig,
    {
        ...overkillConfig,
        files: [ 'test/**/*.test.js' ]
    },
    {
        ...overkillMicrotestConfig,
        files: [ 'microtests/**/*.test.js' ]
    }
];
```

The preset requires a module-level `runIfMain(import.meta, testNode)` call. Set `overkill/consistent-run-if-main` to `[ 'error', 'never' ]` for entries that should run only through the test runner.
