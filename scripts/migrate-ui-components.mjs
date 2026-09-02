import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// Preserve the existing navigation content; move it rather than maintaining a
// second copy for mobile. This is a bounded, one-time source transformation.
const adminPath = 'app/components/AdminNavigation.tsx';
let admin = fs.readFileSync(adminPath, 'utf8');
if (!fs.existsSync('lib/ui-navigation-admin.ts')) {
  const start = admin.indexOf('type NavItem');
  const end = admin.indexOf('function NavLink');
  if (start < 0 || end < start) throw new Error('Unexpected admin navigation source');
  const data = admin.slice(start, end).replaceAll('type Nav', 'export type Nav').replace('const primary:', 'export const primary:').replace('const groups:', 'export const groups:');
  fs.writeFileSync('lib/ui-navigation-admin.ts', data);
  admin = admin.slice(0, start) + 'import { primary, groups, type NavItem } from "@/lib/ui-navigation-admin";\n\n' + admin.slice(end);
  fs.writeFileSync(adminPath, admin);
}
if (!fs.existsSync('lib/ui-navigation-provider.ts')) {
  const provider = fs.readFileSync('app/provider/page.tsx', 'utf8');
  const items = [...provider.matchAll(/<a className="provider-nav-link[^"\n]*" href="([^"\n]+)"[^\n]*?\{ar \? "([^"\n]+)" : "([^"\n]+)"\}/g)].map(([, href, ar, en]) => ({ href, ar, en, icon: '›' }));
  if (items.length < 30) throw new Error('Provider navigation extraction incomplete');
  fs.writeFileSync('lib/ui-navigation-provider.ts', `// Existing provider destinations, shared by desktop and mobile navigation.\nexport const providerNavigation = ${JSON.stringify(items, null, 2)} as const;\n`);
}

function files(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(path.join(dir, entry.name)) : entry.name.endsWith('.tsx') ? [path.join(dir, entry.name)] : []); }
let count = 0;
for (const file of files('app')) {
  if (file.includes(`${path.sep}api${path.sep}`) || file.endsWith('ModalLayer.tsx')) continue;
  let text = fs.readFileSync(file, 'utf8');
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = [];
  function visit(node) {
    if (ts.isJsxElement(node) && ['div', 'section'].includes(node.openingElement.tagName.getText(source))) {
      const attr = node.openingElement.attributes.properties.find(prop => ts.isJsxAttribute(prop) && prop.name.getText(source) === 'className');
      const classes = attr?.initializer && ts.isStringLiteral(attr.initializer) ? attr.initializer.text.split(/\s+/) : [];
      if (classes.some(name => name.endsWith('-layer'))) {
        edits.push([node.openingElement.tagName.getStart(source), node.openingElement.tagName.end, 'ModalLayer'], [node.closingElement.tagName.getStart(source), node.closingElement.tagName.end, 'ModalLayer']);
        count++;
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  if (!edits.length) continue;
  for (const [start, end, value] of edits.sort((a, b) => b[0] - a[0])) text = text.slice(0, start) + value + text.slice(end);
  const firstImport = source.statements.find(ts.isImportDeclaration);
  if (!firstImport) throw new Error(`Missing import insertion point: ${file}`);
  const position = firstImport.getStart(source);
  text = text.slice(0, position) + 'import ModalLayer from "@/app/ui/ModalLayer";\n' + text.slice(position);
  fs.writeFileSync(file, text);
}
console.log(`Moved navigation registries; migrated ${count} modal layers to the shared native-dialog component.`);
