import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
const root=resolve('site');
const origin='https://jvmarcelos.github.io';
const files=readdirSync(root,{recursive:true,withFileTypes:true}).filter(e=>e.isFile());
const routes=files.map(f=>relative(root,join(f.parentPath,f.name)).replaceAll('\\','/'));
for(const path of routes) {
  assert.match(path,/^(?:index\.html|404\.html|favicon\.(?:svg|png)|robots\.txt|sitemap\.xml|en\/(?:index\.html|v2\/index\.html|projects\/demonstracao-\d{2}\/index\.html)|v2\/index\.html|projetos\/demonstracao-\d{2}\/index\.html|social\/(?:pt\.jpg|en\.jpg|(?:pt|en)\/demonstracao-\d{2}\.png)|marcas\/[A-Za-z0-9_.-]+\.svg|_astro\/[A-Za-z0-9_.-]+\.(?:mjs|js|css|svg|png|webp|woff2))$/,path);
  if(!/\.(?:html|css)$/.test(path)) continue;
  const data=readFileSync(join(root,path),'utf8');
  assert.ok(!data.includes('/jvms-pages-preview/'),path);
  if(path.endsWith('.html')) assert.ok(data.includes('noindex,nofollow'),path);
  for(const match of data.matchAll(/(?:\b(?:href|src|poster|data-video-src)=["']|url\(["']?)(\/(?!\/)[^"'\s)#]+)/g)){
    const url=match[1];
    assert.ok(existsSync(join(root,url.slice(1).split('?')[0])),path+' '+url);
  }
}
for(const p of ['index.html','en/index.html']){
  const html=readFileSync(join(root,p),'utf8');
  for(const id of ['inicio','sobre-mim','projetos','quickstart','trajetoria','contato']) assert.ok(html.includes('id="'+id+'"'));
  assert.ok(html.includes('data-entry="demonstracao-18"'));
  const canonical=origin+(p==='index.html'?'/':'/en/');
  assert.ok(html.includes('rel="canonical" href="'+canonical+'"'),p);
}
assert.equal(routes.filter(r=>/^projetos\/demonstracao-/.test(r)).length,18);
assert.equal(routes.filter(r=>/^en\/projects\/demonstracao-/.test(r)).length,18);
console.log('Public files validated:',routes.length);

