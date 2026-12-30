# `@enormora/eslint-config-overkill`

- Use `overkillConfig` for regular Overkill tests, including integration tests.
- Use `overkillMicrotestConfig` for focused microtests that cover a small unit of behavior.

Requires Node.js 26.9 or later within the 26.x line, ESLint 10.7 or later within the 10.x line, and TypeScript 6.0.3 or later within the 6.0.x line.

## Install & Setup

```bash
npm install --save-dev @enormora/eslint-config-base @enormora/eslint-config-overkill
```

Apply the configs after your base and language configs. Scope each one to the corresponding Overkill test entries.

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
