import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const site = resolve(process.argv[2] ?? 'site');
const policy = JSON.parse(readFileSync(process.argv[3] ?? 'pages-policy.json', 'utf8'));
const origin = 'https://jvmarcelos.github.io';
if (policy.syntheticPreview) {
  assert.deepEqual([...policy.slugs].sort(), Array.from({length:18}, (_, i) => 'demonstracao-' + String(i + 1).padStart(2, '0')));
  assert.ok(policy.media.every(file => /^\/projetos\/quickstart\/marketing-hd\/(pt|en)\/[\w.-]+\.webp$/.test(file)));
}
const cases = new Set(policy.slugs.flatMap(slug => [
  `projetos/${slug}/index.html`, `en/projects/${slug}/index.html`,
  `social/pt/${slug}.png`, `social/en/${slug}.png`,
]));
const media = new Set(policy.media.map(file => file.slice(1)));
const common = /^(?:index\.html|404\.html|(?:en\/|v2\/|en\/v2\/)index\.html|favicon\.(?:svg|png)|robots\.txt|sitemap\.xml|social\/(?:pt|en)\.jpg|marcas\/[\w.-]+\.svg|_astro\/[\w.-]+\.(?:mjs|js|css|svg|png|webp|woff2))$/;
const files = readdirSync(site, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile()).map(entry => relative(site, join(entry.parentPath, entry.name)).replaceAll('\\', '/'));
const inventory = new Set(files);
for (const path of [...cases, ...media]) assert.ok(inventory.has(path), 'Ausente: ' + path);
for (const path of files) {
  assert.ok(common.test(path) || cases.has(path) || media.has(path), 'Arquivo não autorizado: ' + path);
  if (!/\.(?:html|css)$/.test(path)) continue;
  const content = readFileSync(join(site, path), 'utf8');
  assert.doesNotMatch(content, /\/jvms-pages-preview\//, path);
  if (!policy.syntheticPreview) assert.doesNotMatch(content, /\bdemonstracao-\d{2}\b/, path);
  if (path.endsWith('.html')) assert.match(content, /name="robots" content="noindex\b/, path);
  if (path.endsWith('index.html')) {
    const canonical = path.replace(/index\.html$/, '');
    const base = canonical.replace(/v2\/$/, '');
    assert.ok([canonical, base].some(route => content.includes(`rel="canonical" href="${origin}/${route}"`)), path);
  }
  for (const [, url] of content.matchAll(/(?:\b(?:href|src|poster|data-video-src|data-qs-shot)=["']|url\(["']?)(\/(?!\/)[^"'\s)#]+)/g)) {
    const target = url.split('?')[0].slice(1);
    assert.ok(inventory.has(target) || inventory.has(target + (target.endsWith('/') || !target ? '' : '/') + 'index.html'), `${path} → ${url}`);
  }
}
console.log(`${files.length} arquivos autorizados, ${policy.slugs.length} projetos e ${media.size} mídias/documentos permitidos.`);
