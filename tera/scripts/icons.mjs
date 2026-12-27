// Régénère `tera/static/icons.json` à partir du composant Svelte `Papicon` (`bun tera/scripts/icons.mjs`).
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const read = (file) => readFileSync(`src/lib/icons/${file}`, 'utf8');
const server = await createServer({
  configFile: false,
  plugins: [svelte({ configFile: false })],
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
  ssr: { noExternal: ['lucide-svelte'] },
  logLevel: 'error',
});

const { iconAliases } = await server.ssrLoadModule('/src/lib/icons/papicons.ts');
const { render } = await server.ssrLoadModule('svelte/server');
const Papicon = (await server.ssrLoadModule('/src/lib/icons/Papicon.svelte')).default;

const imported = (file) =>
  [...read(file).matchAll(/import\s*\{([^}]*)\}\s*from\s*'(?:lucide-svelte|@getpapillon\/papicons)[^']*'/g)]
    .flatMap((match) => match[1].split(','))
    .map((name) => name.trim().split(/\s+as\s+/)[0])
    .filter(Boolean);
const kebab = (name) => name.replace(/([a-z0-9])([A-Z])|([a-zA-Z])(\d)/g, '$1$3-$2$4').toLowerCase();

const keys = new Set([
  ...Object.keys(iconAliases),
  ...[...imported('lucide.ts'), ...imported('papiconComponents.ts')].map(kebab),
]);
const svgs = [];
const names = {};
for (const key of [...keys].sort()) {
  const svg = render(Papicon, { props: { icon: key, size: 24 } }).body.replace(/<!--.*?-->/gs, '');
  let index = svgs.indexOf(svg);
  if (index < 0) index = svgs.push(svg) - 1;
  names[key] = index;
}
writeFileSync('tera/static/icons.json', JSON.stringify({ names, svgs }) + '\n');
console.log(`${Object.keys(names).length} noms, ${svgs.length} dessins`);
await server.close();
