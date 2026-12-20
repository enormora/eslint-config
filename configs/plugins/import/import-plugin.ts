import { extname } from 'node:path';
import { AST_NODE_TYPES } from '@typescript-eslint/utils';
import importPlugin, { createNodeResolver, rules as importRules } from 'eslint-plugin-import-x';
import { isExternalLookingName, isExternalModule, parsePath, resolve } from 'eslint-plugin-import-x/utils';

const upstreamRule = importRules.extensions;
type ExtensionRuleContext = Parameters<typeof upstreamRule.create>[0];
type ExtensionDiagnostic = Readonly<Parameters<ExtensionRuleContext['report']>[0]>;
type NodeDiagnostic = Extract<ExtensionDiagnostic, { readonly node: unknown; }>;

const packageResolver = createNodeResolver({
    conditionNames: [ 'node-addons', 'node', 'import', 'module-sync', 'default' ],
    extensions: [],
    fullySpecified: true,
    mainFields: [ 'main' ]
});

const esmSpecifierParents = new Set<AST_NODE_TYPES>([
    AST_NODE_TYPES.ImportDeclaration,
    AST_NODE_TYPES.ImportExpression,
    AST_NODE_TYPES.ExportNamedDeclaration,
    AST_NODE_TYPES.ExportAllDeclaration
]);

function resolveExternalPackageImport(context: ExtensionRuleContext, pathname: string): string | null {
    if (!isExternalLookingName(pathname)) {
        return null;
    }

    const target = packageResolver.resolve(pathname, context.physicalFilename);
    if (!target.found || target.path === null) {
        return null;
    }

    const configuredPath = resolve(pathname, context) ?? target.path;
    return isExternalModule(pathname, configuredPath, context) ? target.path : null;
}

function isPackageExtensionRequired(context: ExtensionRuleContext, specifier: string): boolean {
    const { pathname } = parsePath(specifier);
    const original = resolveExternalPackageImport(context, pathname);
    if (original === null) {
        return false;
    }

    const withoutExtension = pathname.slice(0, -extname(pathname).length);
    const shortened = packageResolver.resolve(withoutExtension, context.physicalFilename);
    return !shortened.found || shortened.path !== original;
}

function hasReportNode(diagnostic: ExtensionDiagnostic): diagnostic is NodeDiagnostic {
    return Object.hasOwn(diagnostic, 'node');
}

function getEsmSpecifier(diagnostic: ExtensionDiagnostic): string | null {
    if (!hasReportNode(diagnostic) || diagnostic.node.type !== AST_NODE_TYPES.Literal) {
        return null;
    }

    const { parent, value } = diagnostic.node;
    return typeof value === 'string' && esmSpecifierParents.has(parent.type) ? value : null;
}

const extensionsRule: typeof upstreamRule = {
    ...upstreamRule,
    create(context) {
        const report: typeof context.report = function (diagnostic) {
            const specifier = diagnostic.messageId === 'unexpected' ? getEsmSpecifier(diagnostic) : null;
            if (specifier === null || !isPackageExtensionRequired(context, specifier)) {
                context.report(diagnostic);
            }
        };
        const delegatedContext = Object.create(context, { report: { value: report } }) as ExtensionRuleContext;
        return upstreamRule.create(delegatedContext);
    }
};

export const packageImportPlugin = {
    ...importPlugin,
    rules: { ...importRules, extensions: extensionsRule }
};
