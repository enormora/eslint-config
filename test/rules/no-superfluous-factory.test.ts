import typescriptParser from '@typescript-eslint/parser';
import { suite, test } from 'mocha';
import { RuleTester } from 'eslint';
import { enormoraPlugin } from '../../configs/plugins/enormora/enormora-plugin.ts';

const previousDescribe = RuleTester.describe;
const previousIt = RuleTester.it;
RuleTester.describe = function registerSuite(name: string, defineSuite: () => void): void {
    suite(name, defineSuite);
};
RuleTester.it = function registerTest(name: string, runTest: () => void): void {
    test(name, runTest);
};

const rule = enormoraPlugin.rules['no-superfluous-factory'];
const javascriptRuleTester = new RuleTester({
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' }
});
const typescriptRuleTester = new RuleTester({
    languageOptions: {
        parser: typescriptParser,
        ecmaVersion: 'latest',
        sourceType: 'module'
    }
});

try {
    javascriptRuleTester.run('no-superfluous-factory (JavaScript)', rule, {
        valid: [
            'export function createClient(transport) { return function request() { return transport.send(); }; }',
            'function createReader(value = 1) { return () => 1; }',
            'function createReader({ value }) { return () => 1; }',
            'function createReader(...values) { return () => 1; }',
            'async function createReader() { return () => 1; }',
            'function* createReader() { return () => 1; }',
            'const createReader = async () => () => 1;',
            'function createCounter() { let count = 0; return () => count++; }',
            'function createCache() { const cache = new Map(); return { set(key, value) { cache.set(key, value); } }; }',
            'function createReader() { const value = Date.now(); return () => value; }',
            'function createReader() { initialize(); return () => read(); }',
            'function createReader() { if (ready) return () => 1; return () => 2; }',
            'function createReader() { function read() { return 1; } return read; }',
            'function createReader() { return () => (() => this.value)(); }',
            'function createReader() { return () => arguments[0]; }',
            'function createReader() { return () => new.target; }',
            'const factory = { createReader() { return () => super.read(); } };',
            'function createReader() { return () => eval("arguments[0]"); }',
            'const createReader = function createReader() { return () => createReader; };',
            'function createReader() { return () => createReader; }',
            'function createReader() { return { read() { return createReader; } }; }',
            'function createArray() { return Array.from({ length: 4000 }); }',
            'function createArray() { return []; }',
            'function createState() { return { values: [] }; }',
            'function createRecord() { return { value: 0, read() { return this.value; } }; }',
            'function createRecord() { return { read: function () { return 1; } }; }',
            'function createRecord() { return { [readKey()]() { return 1; } }; }',
            'function createRecord() { return { get value() { return 1; } }; }',
            'function createRecord() { return { set value(next) { save(next); } }; }',
            'function createRecord() { return { ...shared }; }',
            'function createRecord() { return {}; }',
            'function createReader() { return decorate(function read() { return 1; }); }',
            'function createReader() { return new Reader(); }',
            'function createReader() { return ready ? () => 1 : () => 2; }',
            'function createReader() { return read; }',
            'function createReader() { return class Reader {}; }',
            'function createReader() { return; }',
            'function createReader() {}'
        ],
        invalid: [
            'export function createFormatter() { return function format(value) { return String(value); }; }',
            'export default function () { return () => 1; }',
            'export function createReader() { return { read() { return this.value; } }; }',
            'const createReader = function () { return () => read(); };',
            'const createReader = () => ({ read() { return 1; }, async load() { return 2; } });',
            'const createReader = () => { return () => 1; };',
            'function createReader() { return function () { return [this.value, arguments[0], new.target]; }; }',
            'function createReader() { return { read() { return (() => this.value)(); } }; }',
            'function createReader() { return { *read() { yield 1; } }; }',
            'const namespace = { createReader() { return function read() { return 1; }; } };',
            'const value = 2; function createReader() { return () => value; }',
            'function createReader() { return function createReader() { return createReader; }; }',
            'function createReader() { return () => eval?.("globalThis.value"); }',
            'function createReader() { return () => (0, eval)("globalThis.value"); }',
            'function createReader() { return async function read() { return 1; }; }',
            'function createReader() { return function* read() { yield 1; }; }'
        ]
            .map(function expectReport(code) {
                return { code, errors: [ { messageId: 'superfluousFactory' } ], output: null };
            })
    });

    typescriptRuleTester.run('no-superfluous-factory (TypeScript)', rule, {
        valid: [
            'export function createReader<Value>() { return function read(value: Value) { return value; }; }',
            'const createReader = <Value,>() => (value: Value) => value;',
            'function createReader(this: { value: number }) { return () => this.value; }',
            'function createRecord() { return { read() { return 1; } } as const; }',
            'function createRecord() { return { read() { return 1; } } satisfies { read(): number }; }',
            'declare function createReader(): () => string;'
        ],
        invalid: [
            'export function createReader() { return function read(value: string) { return value; }; }',
            'function createReader() { return <Value,>(value: Value) => value; }',
            'export function createReader(): () => string { return () => "ready"; }',
            'type Reader = { read(): string }; export function createReader(): Reader { return { read() {} }; }'
        ]
            .map(function expectReport(code) {
                return { code, errors: [ { messageId: 'superfluousFactory' } ], output: null };
            })
    });
} finally {
    RuleTester.describe = previousDescribe;
    RuleTester.it = previousIt;
}
