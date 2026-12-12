import ts from 'typescript';
import { resolve, relative } from 'node:path';
import { readFileSync } from 'node:fs';
export function walk(node, visit) {
  visit(node);
  ts.forEachChild(node, (c) => walk(c, visit));
}
const rel = (root, path) => relative(root, path).replaceAll('\\', '/');
export function analyze(root, paths) {
  const configFile = ts.readConfigFile(resolve(root, 'tsconfig.json'), ts.sys.readFile);
  if (configFile.error)
    throw new Error(ts.flattenDiagnosticMessageText(configFile.error.messageText, ' '));
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, root);
  const options = { ...parsed.options, allowJs: true, checkJs: false, noEmit: true };
  const program = ts.createProgram(
    paths.map((p) => resolve(root, p)),
    options,
  );
  const checker = program.getTypeChecker();
  const imports = [],
    declarations = new Map(),
    sourceFiles = new Map();
  const resolveModule = (specifier, from) => {
    const r = ts.resolveModuleName(specifier, resolve(root, from), options, ts.sys).resolvedModule;
    if (!r) return null;
    const path = rel(root, r.resolvedFileName);
    return path.startsWith('..') || path.includes('node_modules') ? null : path;
  };
  for (const path of paths) {
    const sf = program.getSourceFile(resolve(root, path));
    if (!sf) continue;
    sourceFiles.set(path, sf);
    const names = new Set();
    walk(sf, (node) => {
      if (
        (ts.isFunctionDeclaration(node) ||
          ts.isClassDeclaration(node) ||
          ts.isInterfaceDeclaration(node) ||
          ts.isTypeAliasDeclaration(node) ||
          ts.isEnumDeclaration(node) ||
          ts.isVariableDeclaration(node) ||
          ts.isMethodDeclaration(node) ||
          ts.isPropertyDeclaration(node)) &&
        node.name
      )
        names.add(node.name.getText(sf));
      let specifier, kind;
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        specifier = node.moduleSpecifier.text;
        const clause = node.importClause;
        if (!clause) kind = 'side-effect';
        else if (clause.isTypeOnly) kind = 'type';
        else if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
          const a = clause.namedBindings.elements;
          const types = a.filter((x) => x.isTypeOnly).length;
          kind = types === a.length && !clause.name ? 'type' : types ? 'mixed' : 'value';
        } else kind = 'value';
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        specifier = node.moduleSpecifier.text;
        const els =
          node.exportClause && ts.isNamedExports(node.exportClause)
            ? node.exportClause.elements
            : [];
        kind =
          node.isTypeOnly || (els.length && els.every((x) => x.isTypeOnly))
            ? 'type-re-export'
            : els.some((x) => x.isTypeOnly)
              ? 'mixed-re-export'
              : 're-export';
      } else if (
        ts.isCallExpression(node) &&
        node.expression.kind === ts.SyntaxKind.ImportKeyword
      ) {
        const arg = node.arguments[0];
        specifier = arg && ts.isStringLiteralLike(arg) ? arg.text : node.getText(sf);
        kind = arg && ts.isStringLiteralLike(arg) ? 'dynamic-literal' : 'dynamic-unresolved';
      }
      if (kind) {
        const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
        imports.push({
          id: `${path}:${line}:${imports.length}`,
          from: path,
          to: kind === 'dynamic-unresolved' ? null : resolveModule(specifier, path),
          specifier,
          kind,
          line,
          excerpt: node.getText(sf),
          resolution:
            kind === 'dynamic-unresolved'
              ? 'unknown'
              : resolveModule(specifier, path)
                ? 'internal'
                : specifier.startsWith('.')
                  ? 'unresolved'
                  : 'external',
        });
      }
    });
    declarations.set(path, names);
  }
  function exportsFor(path) {
    const sf = program.getSourceFile(resolve(root, path));
    if (!sf) return [];
    const symbol = checker.getSymbolAtLocation(sf);
    if (!symbol) return [];
    return checker
      .getExportsOfModule(symbol)
      .map((s) => {
        let target = s;
        const visited = new Set();
        while (target.flags & ts.SymbolFlags.Alias && !visited.has(target)) {
          visited.add(target);
          target = checker.getAliasedSymbol(target);
        }
        const d = target.declarations?.[0];
        return {
          name: s.name,
          origin: d ? rel(root, d.getSourceFile().fileName) : null,
          // TS的模块symbol.name包含绝对磁盘路径；身份由origin承担，不能带进便携摘要。
          declaredName: d && ts.isSourceFile(d) ? '<module>' : target.name,
          kind: target.flags & ts.SymbolFlags.Value ? 'value' : 'type',
          line: d ? d.getSourceFile().getLineAndCharacterOfPosition(d.getStart()).line + 1 : null,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  return { root, program, checker, imports, declarations, sourceFiles, exportsFor };
}
function callRoot(node) {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isPropertyAccessExpression(node) || ts.isCallExpression(node))
    return callRoot(node.expression);
  return '';
}
export function testCases(sf) {
  const result = [];
  walk(sf, (node) => {
    if (ts.isCallExpression(node) && ['it', 'test'].includes(callRoot(node.expression))) {
      const title = node.arguments[0],
        callback = node.arguments[1];
      if (
        title &&
        ts.isStringLiteralLike(title) &&
        callback &&
        (ts.isArrowFunction(callback) || ts.isFunctionExpression(callback))
      )
        result.push({ title: title.text, node: callback });
    }
  });
  return result;
}
export function inspectEvidence(analysis, e) {
  if (e.relation === 'none') return e.reason ? [] : ['missing-none-reason'];
  const sf = analysis.sourceFiles.get(e.path);
  if (!sf) return ['missing-test'];
  const cases = testCases(sf).filter((c) => c.title === e.caseTitle);
  if (!cases.length) return ['missing-case'];
  const selected = cases.find((c) => {
    let matched = false;
    walk(c.node, (n) => {
      if (!ts.isCallExpression(n) || !['expect', 'assert'].includes(callRoot(n.expression))) return;
      const statement = ts.findAncestor(n, ts.isExpressionStatement);
      const raw = (statement ?? n).getText(sf),
        needle = e.assertionExcerpt ?? '\u0000';
      const scanner = ts.createScanner(
        ts.ScriptTarget.Latest,
        false,
        ts.LanguageVariant.Standard,
        raw,
      );
      const trivia = [];
      for (
        let token = scanner.scan();
        token !== ts.SyntaxKind.EndOfFileToken;
        token = scanner.scan()
      ) {
        if (
          [
            ts.SyntaxKind.SingleLineCommentTrivia,
            ts.SyntaxKind.MultiLineCommentTrivia,
            ts.SyntaxKind.StringLiteral,
            ts.SyntaxKind.NoSubstitutionTemplateLiteral,
          ].includes(token)
        )
          trivia.push([scanner.getTokenPos(), scanner.getTextPos()]);
      }
      let start = raw.indexOf(needle);
      while (start >= 0) {
        // 断言片段必须位于真实断言调用内，不能完全藏在字符串或注释中。
        if (!trivia.some(([a, b]) => start >= a && start + needle.length <= b)) matched = true;
        start = raw.indexOf(needle, start + 1);
      }
    });
    return matched;
  });
  if (!selected) return ['assertion-outside-case'];
  let hasAssertion = false,
    hasAnchor = false,
    direct = false;
  // AST只核验断言归属与符号绑定；人工assertedBehavior仍是有界审阅，绝不生成运行结果。
  walk(selected.node, (n) => {
    if (ts.isCallExpression(n) && ['expect', 'assert'].includes(callRoot(n.expression)))
      hasAssertion = true;
    if (ts.isIdentifier(n) && n.text === e.anchorSymbol.split('.').at(-1)) hasAnchor = true;
    if (ts.isIdentifier(n)) {
      const s = analysis.checker.getSymbolAtLocation(n);
      if (!s) return;
      let target = s;
      if (s.flags & ts.SymbolFlags.Alias) target = analysis.checker.getAliasedSymbol(s);
      const declarations = target.declarations ?? [];
      const outside = declarations.some((d) => d.getSourceFile() !== sf);
      const called =
        (ts.isCallExpression(n.parent) && n.parent.expression === n) ||
        (ts.isNewExpression(n.parent) && n.parent.expression === n) ||
        (ts.isPropertyAccessExpression(n.parent) &&
          ts.isCallExpression(n.parent.parent) &&
          n.parent.parent.expression === n.parent);
      if (outside && called && [n.text, target.name].includes(e.anchorSymbol.split('.').at(-1)))
        direct = true;
      // 变量位于case或beforeEach，但实际调用的方法声明必须绑定到另一个源码文件。
      if (
        n.text === e.anchorSymbol.split('.').at(-1) &&
        ts.isPropertyAccessExpression(n.parent) &&
        n.parent.expression === n &&
        ts.isCallExpression(n.parent.parent) &&
        n.parent.parent.expression === n.parent
      ) {
        const method = analysis.checker.getSymbolAtLocation(n.parent.name);
        if (method?.declarations?.some((d) => d.getSourceFile() !== sf)) direct = true;
      }
    }
  });
  const errors = [];
  if (!hasAssertion) errors.push('no-assertion-call');
  if (e.relation === 'direct' && !direct) errors.push('no-direct-bound-call');
  // 间接链可以从文件级fixture/import接入，但必须有真实AST标识符而不是注释。
  if (e.relation === 'indirect' && !hasAnchor) {
    walk(sf, (n) => {
      if (ts.isIdentifier(n) && n.text === e.anchorSymbol.split('.').at(-1)) hasAnchor = true;
    });
    if (!hasAnchor) errors.push('missing-indirect-anchor');
  }
  return errors;
}
// 除了文件存在，还要求摘录属于所声明owner；门面再导出单独按公开绑定核对。
export function inspectSourceAnchor(analysis, anchor) {
  const sf = analysis.sourceFiles.get(anchor.path);
  if (!sf) return ['source-not-parsed'];
  if (anchor.symbol === '<module>')
    return sf.text.includes(anchor.excerpt) ? [] : ['source-excerpt'];
  let matched = false;
  walk(sf, (node) => {
    if (node.name?.getText(sf) === anchor.symbol && node.getText(sf).includes(anchor.excerpt))
      matched = true;
    if (
      ts.isExportDeclaration(node) &&
      node.getText(sf).includes(anchor.excerpt) &&
      analysis.exportsFor(anchor.path).some((e) => e.name === anchor.symbol)
    )
      matched = true;
  });
  return matched ? [] : ['source-excerpt-outside-owner'];
}

// 只为 F0 已选的模块关系提取绑定。用同一个 Checker 的符号身份消除同名局部变量、
// 字符串和注释误命中。导入语句本身不是一次业务调用，返回的是可查证的引用位置。
export function addImportSites(analysis, selections) {
  const { checker, sourceFiles, imports, root } = analysis;
  const byFile = new Map();
  for (const edge of imports) {
    if (!edge.to || !selections.some((paths) => paths.has(edge.from) && paths.has(edge.to)))
      continue;
    if (!byFile.has(edge.from)) byFile.set(edge.from, []);
    byFile.get(edge.from).push(edge);
  }
  for (const [file, edges] of byFile) {
    const sf = sourceFiles.get(file);
    const listed = new Map();
    const lines = sf.text.split(/\r?\n/);
    const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
    for (const node of sf.statements) {
      const input = ts.isImportDeclaration(node);
      if (!input && !ts.isExportDeclaration(node)) continue;
      const edge = edges.find((e) => e.line === lineOf(node) && e.excerpt === node.getText(sf));
      if (!edge) continue;
      const bindings = [];
      const record = (id, imported, explicitType) => {
        const symbol = checker.getSymbolAtLocation(id);
        if (!symbol) return;
        const target =
          symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
        const declaration = target.valueDeclaration ?? target.declarations?.[0];
        const binding = { name: imported, local: id.text, typeOnly: !!explicitType, sites: [] };
        if (declaration) {
          const path = rel(root, declaration.getSourceFile().fileName);
          // 只链接正式库存内的声明，外部库和编译产物不伪装成可读项目源码。
          if (sourceFiles.has(path)) {
            // 仅展示单一短常量的完整声明，不把类体、模块全文或截断 JSON 当作定义。
            const statement =
              ts.isVariableDeclaration(declaration) &&
              ts.isVariableDeclarationList(declaration.parent) &&
              declaration.parent.declarations.length === 1 &&
              ts.isVariableStatement(declaration.parent.parent)
                ? declaration.parent.parent
                : null;
            const excerpt =
              statement && statement.getWidth() <= 260 ? statement.getText() : undefined;
            binding.definition = {
              path,
              ...(excerpt ? { excerpt } : {}),
              line:
                declaration.getSourceFile().getLineAndCharacterOfPosition(declaration.getStart())
                  .line + 1,
            };
          }
        }
        bindings.push(binding);
        if (input) listed.set(symbol, binding);
      };
      const clause = input ? node.importClause : node.exportClause;
      if (!clause) continue;
      const names = input ? clause.namedBindings : clause;
      const typeOnly = input ? clause.isTypeOnly : node.isTypeOnly;
      if (input && clause.name) record(clause.name, 'default', typeOnly);
      if (names) {
        if (ts.isNamedExports(names) || ts.isNamedImports(names)) {
          for (const spec of names.elements)
            record(spec.name, (spec.propertyName ?? spec.name).text, typeOnly || spec.isTypeOnly);
        } else record(names.name, '*', typeOnly);
      }
      if (bindings.length) edge.bindings = bindings;
    }
    if (!listed.size) continue;
    walk(sf, (node) => {
      if (!ts.isIdentifier(node) || ts.findAncestor(node, ts.isImportDeclaration)) return;
      // 局部简写属性和本地再导出引用的是值符号，属性名、别名声明与其分开处理。
      let symbol;
      if (ts.isShorthandPropertyAssignment(node.parent))
        symbol = checker.getShorthandAssignmentValueSymbol(node.parent);
      else if (ts.isExportSpecifier(node.parent)) {
        if (
          node !== (node.parent.propertyName ?? node.parent.name) ||
          node.parent.parent.parent.moduleSpecifier
        )
          return;
        symbol = checker.getExportSpecifierLocalTargetSymbol(node.parent);
      } else symbol = checker.getSymbolAtLocation(node);
      const binding = listed.get(symbol);
      if (!binding) return;
      const scope = ts.findAncestor(
        node,
        (p) =>
          ts.isMethodDeclaration(p) ||
          ts.isFunctionDeclaration(p) ||
          ts.isConstructorDeclaration(p),
      );
      const owner =
        scope ??
        ts.findAncestor(
          node,
          (p) =>
            !!p.name &&
            (ts.isVariableDeclaration(p) ||
              ts.isPropertyDeclaration(p) ||
              ts.isInterfaceDeclaration(p) ||
              ts.isTypeAliasDeclaration(p) ||
              ts.isClassDeclaration(p)),
        );
      const line = lineOf(node);
      const name =
        scope && ts.isConstructorDeclaration(scope) ? 'constructor' : owner?.name?.getText(sf);
      const parent = scope && ts.findAncestor(scope, ts.isClassDeclaration)?.name?.getText(sf);
      // 多行调用只看参数所在行常丢掉方法名。短调用同时保留原始上下文，引用行仍指向标识符。
      const call = ts.findAncestor(node, (p) => ts.isCallExpression(p) || ts.isNewExpression(p));
      const callText = call?.getText(sf);
      const excerpt =
        callText && callText.length <= 240 && callText.includes('\n')
          ? callText
          : lines[line - 1].trim();
      if (binding.sites.at(-1)?.line !== line)
        binding.sites.push({
          line,
          owner: [parent, name].filter(Boolean).join('.') || '<module>',
          excerpt,
        });
    });
  }
  return analysis;
}
// 行号只从当前指纹匹配的原文派生。遇到同一摘录在文件内重复，不猜其中某一处。
export function withExactLines(doc, analysis, freshness) {
  if (freshness !== 'matched') return { ...doc, freshness };
  const attach = (record, excerpt) => {
    const sf = analysis.sourceFiles.get(record.path);
    if (!sf || !excerpt) return record;
    const offset = sf.text.indexOf(excerpt);
    if (offset < 0 || sf.text.lastIndexOf(excerpt) !== offset) return record;
    return { ...record, line: sf.getLineAndCharacterOfPosition(offset).line + 1 };
  };
  return {
    ...doc,
    freshness,
    diagrams: doc.diagrams.map((g) => ({
      ...g,
      edges: g.edges.map((e) => ({
        ...e,
        source: attach(e.source, e.source.excerpt),
        test: attach(e.test, e.test.assertionExcerpt),
      })),
    })),
  };
}
