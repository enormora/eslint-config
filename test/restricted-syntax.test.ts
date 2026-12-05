import typescriptParser from '@typescript-eslint/parser';
import { suite, test } from 'mocha';
import { RuleTester } from 'eslint';
import { builtinRules } from 'eslint/use-at-your-own-risk';
import {
    baseRestrictedSyntaxPlugin,
    createNoClassDeclarationRestriction,
    noClassDeclarationRestriction,
    noEmptyFunctionBodyRestriction,
    noInOperatorRestriction,
    noSwitchStatementRestriction
} from '../configs/rule-sets/restricted-syntax.ts';
import {
    noInlineSignatureTypeLiteralRestriction,
    noTsEnumDeclarationRestriction
} from '../configs/presets/typescript/typescript.ts';

const maybeNoRestrictedSyntaxRule = builtinRules.get('no-restricted-syntax');
if (maybeNoRestrictedSyntaxRule === undefined) {
    throw new Error('Expected eslint builtinRules to expose `no-restricted-syntax`');
}
const noRestrictedSyntaxRule = maybeNoRestrictedSyntaxRule;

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

type SyntaxRestriction = { readonly selector: string; readonly message: string; };
type InvalidCaseEntry = string | { readonly code: string; readonly count: number; };
type RuleCases = { readonly valid: readonly string[]; readonly invalid: readonly InvalidCaseEntry[]; };

function runRuleCases(ruleTester: RuleTester, restriction: SyntaxRestriction, cases: RuleCases): void {
    const valid = cases.valid.map(function attachRestrictionOption(code) {
        return { code, options: [ restriction ] };
    });
    const invalid = cases.invalid.map(function buildExpectedErrors(entry) {
        const code = typeof entry === 'string' ? entry : entry.code;
        const count = typeof entry === 'string' ? 1 : entry.count;
        return {
            code,
            options: [ restriction ],
            errors: Array.from({ length: count }, function expectRestrictionMessage() {
                return { message: restriction.message };
            })
        };
    });

    ruleTester.run('no-restricted-syntax', noRestrictedSyntaxRule, { valid, invalid });
}

suite('restricted syntax rules', function () {
    suite('no-superfluous-factory', function () {
        const rule = baseRestrictedSyntaxPlugin.rules['no-superfluous-factory'];
        if (rule === undefined) {
            throw new Error('Expected the restricted syntax plugin to expose no-superfluous-factory');
        }

        test('reports direct wrappers and preserves factories with per-call inputs or setup', function () {
            javascriptRuleTester.run('no-superfluous-factory', rule, {
                valid: [
                    'export function createClient(transport) { return function request() { return transport.send(); }; }',
                    'function createCounter() { let count = 0; return () => count++; }',
                    'function createCache() { const cache = new Map(); return { set(key, value) { cache.set(key, value); } }; }',
                    'function createReader() { const value = Date.now(); return () => value; }',
                    'function createReader() { initialize(); return () => read(); }',
                    'function createReader() { return () => (() => this.value)(); }',
                    'function createReader() { return () => arguments[0]; }',
                    'function createReader() { return () => new.target; }',
                    'const factory = { createReader() { return () => super.read(); } };',
                    'function createReader() { return () => eval("arguments[0]"); }',
                    'const createReader = function createReader() { return () => createReader; };',
                    'function createReader() { return () => createReader; }',
                    'function createArray() { return Array.from({ length: 4000 }); }',
                    'function createArray() { return []; }',
                    'function createState() { return { values: [] }; }',
                    'function createRecord() { return { value: 0, read() { return this.value; } }; }',
                    'function createRecord() { return { [readKey()]() { return 1; } }; }',
                    'function createRecord() { return { get value() { return 1; } }; }',
                    'function createRecord() { return { ...shared }; }',
                    'function createRecord() { return {}; }',
                    'function createReader() { return decorate(function read() { return 1; }); }',
                    'async function createReader() { return () => 1; }',
                    'function* createReader() { return () => 1; }'
                ],
                invalid: [
                    'export function createFormatter() { return function format(value) { return String(value); }; }',
                    'export function createReader() { return { read() { return this.value; } }; }',
                    'const createReader = function () { return () => read(); };',
                    'const createReader = () => ({ read() { return 1; }, async load() { return 2; } });',
                    'function createReader() { return function () { return [this.value, arguments[0], new.target]; }; }',
                    'const namespace = { createReader() { return function read() { return 1; }; } };'
                ]
                    .map(function expectReport(code) {
                        return { code, errors: [ { messageId: 'superfluousFactory' } ], output: null };
                    })
            });
        });

        test('reports TypeScript wrappers and preserves generic factories', function () {
            typescriptRuleTester.run('no-superfluous-factory', rule, {
                valid: [
                    'export function createReader<Value>() { return function read(value: Value) { return value; }; }'
                ],
                invalid: [
                    {
                        code:
                            'export function createReader() { return function read(value: string) { return value; }; }',
                        errors: [ { messageId: 'superfluousFactory' } ],
                        output: null
                    }
                ]
            });
        });
    });

    test('noClassDeclarationRestriction permits Error subclasses but forbids other classes', function () {
        runRuleCases(javascriptRuleTester, noClassDeclarationRestriction, {
            valid: [
                'class FooError extends Error {}',
                'class CustomError extends Error { constructor() { super(); } }',
                'const x = 1;',
                'function noop() {}'
            ],
            invalid: [
                'class Foo {}',
                'class Foo extends Bar {}',
                'class MyStack extends Stack {}',
                'class Wrapper extends ns.Error {}'
            ]
        });
    });

    test('createNoClassDeclarationRestriction with CDK pattern permits CDK base classes', function () {
        const cdkRestriction = createNoClassDeclarationRestriction({
            allowedSuperClassNamePattern: '/(Error|Construct|Stack|Stage|App|Resource)$/',
            message: 'CDK class restriction'
        });

        runRuleCases(javascriptRuleTester, cdkRestriction, {
            valid: [
                'class FooError extends Error {}',
                'class MyConstruct extends Construct {}',
                'class MyStack extends Stack {}',
                'class MyNestedStack extends NestedStack {}',
                'class MyStage extends Stage {}',
                'class MyApp extends App {}',
                'class MyResource extends Resource {}',
                'class MyBucket extends BaseResource {}'
            ],
            invalid: [ 'class Foo {}', 'class MyBucket extends Bucket {}', 'class MyHelper extends Helper {}' ]
        });
    });

    test('noSwitchStatementRestriction forbids switch statements', function () {
        runRuleCases(javascriptRuleTester, noSwitchStatementRestriction, {
            valid: [ 'if (x === 1) { a(); } else { b(); }', 'const result = x === 1 ? a() : b();' ],
            invalid: [
                'switch (x) { case 1: break; default: break; }',
                'function pick(x) { switch (x) { case "a": return 1; default: return 0; } }'
            ]
        });
    });

    test('noEmptyFunctionBodyRestriction forbids empty bodies even with comments', function () {
        runRuleCases(javascriptRuleTester, noEmptyFunctionBodyRestriction, {
            valid: [
                'function foo() { return 1; }',
                'const arrow = () => { return 1; };',
                'const expr = function () { return 1; };',
                'const lambda = () => 1;'
            ],
            invalid: [
                'function foo() {}',
                'function foo() { /* intentionally empty */ }',
                'const arrow = () => {};',
                'const arrow = () => { /* noop */ };',
                'const expr = function () {};'
            ]
        });
    });

    test('noInOperatorRestriction forbids the in operator but permits for-in loops', function () {
        runRuleCases(javascriptRuleTester, noInOperatorRestriction, {
            valid: [
                'if (Object.hasOwn(bar, "foo")) {}',
                'for (const key in bar) {}',
                'const x = a < b;'
            ],
            invalid: [
                'if ("foo" in bar) {}',
                'const has = "foo" in bar;',
                'function check(obj) { return "key" in obj; }'
            ]
        });
    });

    test('noTsEnumDeclarationRestriction forbids TS enum declarations', function () {
        runRuleCases(typescriptRuleTester, noTsEnumDeclarationRestriction, {
            valid: [
                'type Color = "red" | "green" | "blue";',
                'const Color = { red: "red", green: "green" } as const;'
            ],
            invalid: [ 'enum Color { Red, Green, Blue }', 'const enum Status { Active, Inactive }' ]
        });
    });

    test('noInlineSignatureTypeLiteralRestriction forbids inline object types in function signatures', function () {
        runRuleCases(typescriptRuleTester, noInlineSignatureTypeLiteralRestriction, {
            valid: [
                'function foo(x: NamedType): NamedType { return x; }',
                'function foo(x: string | number): boolean { return true; }',
                'const arrow = (x: NamedType): NamedType => x;',
                'type Handler = (event: NamedEvent) => NamedResult;',
                'function foo(): void {}',
                'const obj: { a: number } = { a: 1 };',
                'function foo(): NamedType { const inner: { b: string } = { b: "x" }; return inner as unknown as NamedType; }'
            ],
            invalid: [
                'function foo(x: { a: number }): void {}',
                'function foo(): { b: string } { return { b: "x" }; }',
                { code: 'const arrow = (x: { a: number }): { b: string } => ({ b: "x" });', count: 2 },
                'function foo(x: { a: number } = { a: 1 }): void {}',
                'function foo({ x }: { x: number }): void {}',
                'type Handler = (event: { id: string }) => void;',
                'declare function foo(x: { a: number }): void;'
            ]
        });
    });
});
