import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

// Complete the surface migration for the former role-specific palette aliases.
// CSS variables used for both backgrounds and text cannot be aliased globally:
// resolve their old paint once, then assign a paired semantic surface/text role.
function files(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() && entry.name !== 'ui' ? files(path.join(dir, entry.name)) : entry.isFile() && entry.name.endsWith('.css') ? [path.join(dir, entry.name)] : []); }
const sheets = files('app').map(file => ({ file, css: postcss.parse(fs.readFileSync(file, 'utf8')) }));
const palette = new Map();
for (const { css } of sheets) css.walkDecls(decl => {
  // The initial (light) definition establishes a surface's role; later dark
  // overrides must not reclassify an ordinary card as an inverse surface.
  if (decl.prop.startsWith('--') && !decl.prop.startsWith('--qv-') && !palette.has(decl.prop) && /#|rgba?\(|\bwhite\b|\bblack\b/.test(decl.value)) palette.set(decl.prop, decl.value);
});
function resolvePalette(value) {
  let changed = false;
  const resolved = value.replace(/var\((--[\w-]+)\)/g, (match, key) => {
    if (!palette.has(key)) return match;
    changed = true;
    return palette.get(key);
  });
  return changed ? resolved : null;
}
function dark(value) {
  const first = value.match(/#[\da-f]{3,8}\b|rgba?\([^)]+\)|\bwhite\b|\bblack\b/i)?.[0];
  if (!first) return null;
  let channels;
  if (first.startsWith('#')) {
    const hex = first.slice(1), full = hex.length <= 4 ? [...hex].map(x => x + x).join('') : hex;
    channels = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
  } else if (first === 'white' || first === 'black') channels = Array(3).fill(first === 'white' ? 255 : 0);
  else channels = first.match(/[\d.]+/g).slice(0, 3).map(Number);
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722 < 110;
}
let declarations = 0;
for (const { file, css } of sheets) {
  let changed = false;
  css.walkDecls(decl => {
    if (decl.prop.startsWith('--')) return;
    const value = resolvePalette(decl.value);
    if (!value || /url\(/.test(value)) return;
    if (['background', 'background-color'].includes(decl.prop)) {
      const inverse = dark(value);
      if (inverse === null) return;
      decl.value = inverse ? 'var(--qv-inverse-surface)' : 'var(--qv-surface)';
      decl.cloneAfter({ prop: '--qv-local-text', value: inverse ? 'var(--qv-inverse-text)' : 'var(--qv-text)' });
      decl.cloneAfter({ prop: '--qv-local-muted', value: inverse ? 'var(--qv-inverse-muted)' : 'var(--qv-text-soft)' });
    } else if (decl.prop === 'color') decl.value = 'var(--qv-local-text, var(--qv-text))';
    else if (decl.prop.startsWith('border') && !/radius|width|style/.test(decl.prop)) decl.value = decl.value.replace(/var\((--[\w-]+)\)/g, (match, key) => palette.has(key) ? 'var(--qv-border)' : match);
    else return;
    changed = true;
    declarations++;
  });
  if (changed) fs.writeFileSync(file, css.toString());
}
console.log(`Migrated ${declarations} legacy palette references to paired semantic tokens.`);
