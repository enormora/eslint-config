import assert from 'node:assert';
import path from 'node:path';
import type { Linter } from 'eslint';
import { suite, test } from 'mocha';
import ts from 'typescript';
import { typescriptConfig } from '../../configs/presets/typescript/typescript.ts';
import { lintSource } from './lint-fixture.ts';

const ruleId = 'restricted-syntax-typescript/no-public-class-property';
const filePath = path.resolve('error-properties-probe.ts');

function createProgram(code: string): ts.Program {
    const options = { lib: [ 'lib.es5.d.ts' ], types: [] };
    const host = ts.createCompilerHost(options);
    const sourceFile = ts.createSourceFile(filePath, code, ts.ScriptTarget.Latest);
    return ts.createProgram([ filePath ], options, {
        ...host,
        getSourceFile(name, languageVersion, onError, shouldCreateNewSourceFile) {
            return name === filePath
                ? sourceFile
                : host.getSourceFile(name, languageVersion, onError, shouldCreateNewSourceFile);
        }
    });
}

function lintErrorProperties(code: string): readonly Linter.LintMessage[] {
    const config = {
        files: [ '**/*.ts' ],
        plugins: typescriptConfig.plugins,
        rules: { [ruleId]: typescriptConfig.rules?.[ruleId] },
        languageOptions: {
            parser: typescriptConfig.languageOptions?.parser,
            parserOptions: { programs: [ createProgram(code) ] }
        }
    };
    return lintSource([ config ], code, filePath);
}

const acceptedCases = [
    {
        name: 'readonly field on an Error subclass',
        code: 'class RequestError extends Error { public readonly code = 404; }'
    },
    {
        name: 'getter on an Error subclass',
        code: 'class RequestError extends Error { public get code() { return 404; } }'
    },
    {
        name: 'public getter with a protected setter',
        code:
            'class RequestError extends Error { public get code() { return 404; } protected set code(value: number) {} }'
    },
    {
        name: 'readonly field on an indirect Error subclass',
        code:
            'class RequestError extends Error {} class MissingError extends RequestError { public readonly code = 404; }'
    }
];

const rejectedCases = [
    {
        name: 'mutable field on an Error subclass',
        code: 'class RequestError extends Error { public code = 404; }',
        count: 1
    },
    {
        name: 'static readonly field on an Error subclass',
        code: 'class RequestError extends Error { public static readonly code = 404; }',
        count: 1
    },
    {
        name: 'getter paired with a public setter with the same key',
        code:
            'class RequestError extends Error { public get code() { return 404; } public set ["code"](value: number) {} }',
        count: 2
    },
    {
        name: 'getter paired with an implicitly public setter',
        code: 'class RequestError extends Error { public get code() { return 404; } set code(value: number) {} }',
        count: 1
    },
    { name: 'getter on an ordinary class', code: 'class Request { public get code() { return 404; } }', count: 1 },
    {
        name: 'readonly field on a subclass of a shadowed Error',
        code: 'export {}; class Error {} class RequestError extends Error { public readonly code = 404; }',
        count: 1
    }
];

suite('TypeScript preset public error properties', function () {
    for (const { name, code } of acceptedCases) {
        test(`accepts a ${name}`, function () {
            assert.deepStrictEqual(lintErrorProperties(code), []);
        });
    }

    for (const { name, code, count } of rejectedCases) {
        test(`reports a ${name}`, function () {
            const reports = lintErrorProperties(code).map(function readRuleId(message) {
                return message.ruleId;
            });
            const expected = Array.from({ length: count }, function expectedRule() {
                return ruleId;
            });
            assert.deepStrictEqual(reports, expected);
        });
    }
});
