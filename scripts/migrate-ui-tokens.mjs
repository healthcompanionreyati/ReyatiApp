import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

// Mechanical compatibility migration for the inherited CSS palette. Explicit
// per-surface foreground tokens avoid guessing whether a descendant is light.
function files(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() && entry.name !== 'ui' ? files(path.join(dir, entry.name)) : entry.isFile() && entry.name.endsWith('.css') ? [path.join(dir, entry.name)] : []); }
function rgb(value) {
  const hex = value.match(/^#([\da-f]{3,8})$/i)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map(char => char + char).join('') : hex;
    return [0, 2, 4].map(index => parseInt(full.slice(index, index + 2), 16));
  }
  if (/^white$/i.test(value)) return [255, 255, 255];
  if (/^black$/i.test(value)) return [0, 0, 0];
  const match = value.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  return match ? match.slice(1, 4).map(Number) : null;
}
function dark(value) { const channels = rgb(value); return channels && (channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722) < 110; }
let count = 0;
for (const file of files('app')) {
  if (file.includes(`${path.sep}ui${path.sep}`)) continue;
  const css = postcss.parse(fs.readFileSync(file, 'utf8'), { from: file });
  if (css.toString().includes('qv-token-migrated')) continue;
  css.walkDecls(decl => {
    decl.important = false;
    const value = decl.value.trim();
    if (decl.prop.startsWith('--')) return;
    if (['background', 'background-color'].includes(decl.prop) && !/url\(|var\(|transparent|inherit|none|currentColor/i.test(value)) {
      const firstColor = value.match(/#[\da-f]{3,8}\b|rgba?\([^)]+\)|\bwhite\b|\bblack\b/i)?.[0];
      if (!firstColor) return;
      const inverse = dark(firstColor);
      const selector = decl.parent.selector || '';
      const tone = /error|danger|declined|cancelled|restricted/.test(selector) ? 'danger' : /success|confirmed|published/.test(selector) ? 'success' : /warning|pending/.test(selector) ? 'warning' : null;
      decl.value = tone ? `var(--qv-${tone}-soft)` : inverse ? 'var(--qv-inverse-surface)' : 'var(--qv-surface)';
      // Every painted surface owns its own text pair, including nested cards.
      decl.cloneAfter({ prop: '--qv-local-text', value: tone ? `var(--qv-${tone})` : inverse ? 'var(--qv-inverse-text)' : 'var(--qv-text)' });
      decl.cloneAfter({ prop: '--qv-local-muted', value: tone ? `var(--qv-${tone})` : inverse ? 'var(--qv-inverse-muted)' : 'var(--qv-text-soft)' });
    } else if (decl.prop === 'color' && rgb(value)) {
      decl.value = 'var(--qv-local-text, var(--qv-text))';
    } else if (/^border(?:-(?:top|right|bottom|left|inline-start|inline-end|block-start|block-end))?-color$/.test(decl.prop) && rgb(value)) {
      decl.value = 'var(--qv-border)';
    } else if (/^border(?:-(?:top|right|bottom|left|inline-start|inline-end|block-start|block-end))?$/.test(decl.prop)) {
      decl.value = value.replace(/#[\da-f]{3,8}\b|rgba?\([^)]+\)|\bwhite\b|\bblack\b/gi, 'var(--qv-border)');
    } else if (decl.prop === 'box-shadow' && /#[\da-f]|rgba?\(/i.test(value)) {
      decl.value = 'var(--qv-shadow-sm)';
    } else if (decl.prop === 'font-size' && /^\d+(\.\d+)?px$/.test(value) && parseFloat(value) < 12) {
      decl.value = 'var(--qv-font-xs)';
    }
  });
  if (!css.nodes.some(node => node.type === 'atrule' && node.name === 'layer' && node.params === 'legacy')) {
    const layer = postcss.atRule({ name: 'layer', params: 'legacy' });
    for (const node of [...css.nodes]) if (!(node.type === 'atrule' && ['import', 'charset'].includes(node.name))) layer.append(node);
    css.append(layer);
  }
  css.prepend(postcss.comment({ text: 'qv-token-migrated: legacy component surfaces use the shared theme contract.' }));
  fs.writeFileSync(file, css.toString());
  count++;
}
console.log(`Connected ${count} stylesheets to shared surface/text tokens.`);
