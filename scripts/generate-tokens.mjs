// Generates the app's token stylesheets from src/theme/tokens.json (the design system's tokens).
//
//   npm run tokens:sync    write src/theme/tokens.css and src/theme/typography.scss
//   npm run tokens:check   fail if either file is out of date or was edited by hand
//
// See docs/architecture.md §6.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const themeDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'theme');
const tokens = JSON.parse(readFileSync(join(themeDir, 'tokens.json'), 'utf8'));

const HEADER = (file) =>
  `/* ${file}: GENERATED from tokens.json by \`npm run tokens:sync\`. Do not edit by hand. */\n`;

const themes = tokens.color.themes.map((t) => t.id);
const [lightTheme, darkTheme] = themes;
if (lightTheme !== 'light' || (darkTheme !== undefined && darkTheme !== 'dark')) {
  throw new Error(`Expected themes "light" then "dark", got ${JSON.stringify(themes)}.`);
}

/** A token's value for one theme; plain strings apply to every theme, missing themes use the first. */
function valueFor(token, theme) {
  if (typeof token.value === 'string') return token.value;
  return token.value[theme] ?? token.value[lightTheme];
}

/** "{other-token}" aliases become var(--other-token). */
function cssValue(value) {
  const alias = /^\{([A-Za-z0-9_.-]+)\}$/.exec(value);
  return alias ? `var(--${alias[1]})` : value;
}

/** "#rrggbb" → "r, g, b" for Ionic's *-rgb variables. Other formats get no -rgb variable. */
function rgbTriplet(value) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (!hex) return null;
  const digits =
    hex[1].length === 3
      ? [...hex[1]].map((d) => d + d)
      : [hex[1].slice(0, 2), hex[1].slice(2, 4), hex[1].slice(4, 6)];
  return digits.map((d) => parseInt(d, 16)).join(', ');
}

function colorDeclarations(theme) {
  return tokens.color.tokens.flatMap((token) => {
    const value = valueFor(token, theme);
    const rgb = rgbTriplet(value);
    return [
      `--${token.name}: ${cssValue(value)};`,
      ...(rgb ? [`--${token.name}-rgb: ${rgb};`] : []),
    ];
  });
}

function familyDeclarations(familyKey) {
  const family = tokens[familyKey];
  if (!family) return [];
  return family.tokens.map((token) => `--${token.name}: ${valueFor(token, lightTheme)};`);
}

function themedDeclarations(familyKey, theme) {
  const family = tokens[familyKey];
  if (!family) return [];
  return family.tokens.map((token) => `--${token.name}: ${valueFor(token, theme)};`);
}

function block(selector, declarations, indent = '') {
  const body = declarations.map((d) => `${indent}  ${d}`).join('\n');
  return `${indent}${selector} {\n${body}\n${indent}}\n`;
}

function tokensCss() {
  const fontDeclarations = Object.entries(tokens.type.families).map(
    ([key, stack]) => `--font-${key}: ${stack};`,
  );
  const root = [
    'color-scheme: light;',
    ...colorDeclarations(lightTheme),
    ...themedDeclarations('shadow', lightTheme),
    ...familyDeclarations('spacing'),
    ...familyDeclarations('radius'),
    ...familyDeclarations('border'),
    ...familyDeclarations('size'),
    ...familyDeclarations('weight'),
    ...familyDeclarations('tilt'),
    ...fontDeclarations,
  ];
  let css = HEADER('tokens.css') + '\n' + block(':root', root);
  if (darkTheme) {
    const dark = [
      'color-scheme: dark;',
      ...colorDeclarations(darkTheme),
      ...themedDeclarations('shadow', darkTheme),
    ];
    // Match phone by default; a .light or .dark class on <html> (Settings → Appearance) wins.
    css +=
      '\n@media (prefers-color-scheme: dark) {\n' + block(':root:not(.light)', dark, '  ') + '}\n';
    css += '\n' + block(':root.dark', dark);
  }
  return css;
}

function typographyScss() {
  const styles = tokens.type.groups.flatMap((group) =>
    group.styles.map((style) => ({ ...style, family: style.family ?? group.family })),
  );
  const mixins = styles.map((s) => {
    const lines = [
      `font-family: var(--font-${s.family});`,
      `font-size: ${s.fontSize};`,
      `line-height: ${s.lineHeight};`,
      `font-weight: ${s.fontWeight};`,
      ...(s.letterSpacing ? [`letter-spacing: ${s.letterSpacing};`] : []),
      ...(s.name === 'label' ? ['text-transform: uppercase;'] : []),
    ];
    return `/* ${s.usage} */\n` + block(`@mixin text-${s.name}`, lines);
  });
  const classes = styles.map((s) => block(`.text-${s.name}`, [`@include text-${s.name};`]));
  return [HEADER('typography.scss'), ...mixins, ...classes].join('\n');
}

const outputs = { 'tokens.css': tokensCss(), 'typography.scss': typographyScss() };

if (process.argv.includes('--check')) {
  const stale = Object.entries(outputs).filter(([file, content]) => {
    try {
      return readFileSync(join(themeDir, file), 'utf8') !== content;
    } catch {
      return true;
    }
  });
  if (stale.length > 0) {
    console.error(
      `Out of date: ${stale.map(([f]) => `src/theme/${f}`).join(', ')}. Run \`npm run tokens:sync\`.`,
    );
    process.exit(1);
  }
  console.log('Token files are up to date.');
} else {
  for (const [file, content] of Object.entries(outputs)) {
    writeFileSync(join(themeDir, file), content);
    console.log(`Wrote src/theme/${file}`);
  }
}
