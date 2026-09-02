// One-time mechanical migration: preserve legacy specificity/import order inside
// a low-priority layer. Product components no longer compete with !important.
import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

const root = process.cwd();
if (!fs.existsSync(path.join(root, 'app/layout.tsx'))) throw new Error('Run from the application checkout.');
const layout = fs.readFileSync('app/layout.tsx', 'utf8');
const files = [...layout.matchAll(/import "\.\/([^\"]+\.css)";/g)].map(match => `app/${match[1]}`).filter(file => !file.startsWith('app/ui/'));
for (const file of files) {
  const css = postcss.parse(fs.readFileSync(file, 'utf8'), { from: file });
  if (css.nodes.some(node => node.type === 'atrule' && node.name === 'layer' && node.params === 'legacy')) continue;
  css.walkDecls(decl => { decl.important = false; });
  const layer = postcss.atRule({ name: 'layer', params: 'legacy' });
  for (const node of [...css.nodes]) {
    if (node.type === 'atrule' && ['import', 'charset'].includes(node.name)) continue;
    layer.append(node);
  }
  css.append(layer);
  fs.writeFileSync(file, css.toString());
}
console.log(`Migrated ${files.length} legacy stylesheets. No data or runtime code changed.`);
