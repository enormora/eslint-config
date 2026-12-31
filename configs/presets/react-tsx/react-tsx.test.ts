import { suite, test } from 'mocha';
import { checkConfigLanguageOptions } from '../../test-support/rules-configuration.ts';
import { reactTsxConfig } from './react-tsx.ts';

suite('react-tsx preset', function () {
    test('react-tsx preset config has the correct language options defined', function () {
        checkConfigLanguageOptions({
            configLanguageOptions: reactTsxConfig.languageOptions,
            languageOptions: {
                parserOptions: {
                    ecmaFeatures: {
                        jsx: true
                    }
                }
            }
        });
    });
});
