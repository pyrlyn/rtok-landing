import { test } from 'vitest';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
import { files, version } from '../src/lib/release.mjs';
import { siteUrl } from '../src/lib/site-url.mjs';
import { themeKey } from '../src/lib/theme.mjs';

test('SEO origin rejects preview hosts and malformed/path-based configuration', () => {
  assert.equal(siteUrl('  '),undefined);
  assert.equal(siteUrl('https://rtok.example'),'https://rtok.example/');
  for (const bad of ['http://rtok.example','https://localhost','https://127.0.0.1',
                     'https://someone@rtok.example','https://rtok.example/a','https://rtok.example/?x=1',
                     'https://rtok.example:5432','https://rtok.example/#hero',
                     'https://127.0.0.2','https://127.1','https://10.0.0.5','https://192.168.1.10',
                     'https://169.254.0.1','https://203.0.113.7','https://[::1]','https://[fd00::1]',
                     'https://rtok.local','https://rtok.localhost','https://rtok.example.',
                     'https://127.0.0.1.']) {
    assert.throws(() => siteUrl(bad),/final public HTTPS origin/,bad);
  }
});

function themeAfter(script,saved) {
  const dataset = {};
  const getItem = key => {
    assert.equal(key,themeKey);
    if (saved instanceof Error) throw saved;
    return saved;
  };
  runInNewContext(script,{document:{documentElement:{dataset}},localStorage:{getItem}});
  return dataset.theme;
}

test('static preview stays unindexed and the production SEO files match the verified build setting', async () => {
  const root = await mkdtemp(join(tmpdir(),'rtok-astro-test-'));
  try {
    for (const site of ['', 'https://rtok.example']) {
      const out = join(root,site ? 'production' : 'preview');
      const run = spawnSync(process.execPath,[fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs',import.meta.url)),'build','--outDir',out],{
        encoding:'utf8', env:{...process.env,SITE_URL:site,ASTRO_TELEMETRY_DISABLED:'1'}
      });
      assert.equal(run.status,0,(run.stdout ?? '')+'\n'+(run.stderr ?? ''));
      const html = await readFile(join(out,'index.html'),'utf8');
      assert.match(html,/<html lang="en"/);
      assert.match(html,/<title>RTOK: less tool output for AI coding agents<\/title>/);
      assert.match(html,/<meta name="description" content="Spend fewer tokens on logs/);
      assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length,1);
      assert.match(html,/Fewer tokens across your AI coding workflow\./);
      assert.match(html,/gives agents targeted code reads through MCP/);
      assert.match(html,/brew install pyrlyn\/tap\/rtok/);
      const install = html.slice(html.indexOf('id="install"')).replaceAll('&#39;',"'");
      for (const archive of [files.macos,files.linux]) {
        assert.ok(install.includes(`mise use 'github:pyrlyn/rtok[asset_pattern=${archive}]@${version}'\n`),archive);
      }
      assert.ok(install.includes(`sudo apt install ./${files.deb}`));
      assert.ok(install.includes(`sudo dnf install ./${files.rpm}`));
      assert.match(install,/curl -fsSL https:\/\/rtok\.dev\/install\.sh \| bash/);
      assert.match(install,/irm https:\/\/rtok\.dev\/install\.ps1 \| iex/);
      assert.ok(install.includes(`The stable release v${version} has archives for macOS Arm64, Linux x86‑64 and Windows x86‑64, .deb and .rpm packages`));
      assert.match(html,/Built by Pyrlyn/);
      assert.doesNotMatch(html,/<astro-island/);
      const inline = html.match(/<script>(.*?)<\/script>/s);
      assert.ok(inline,'the page has an inline theme script');
      assert.ok(inline.index < html.search(/<link[^>]+rel="stylesheet"/),'the saved theme is set before the stylesheet');
      assert.equal(themeAfter(inline[1],'dark'),'dark');
      assert.equal(themeAfter(inline[1],'light'),'light');
      assert.equal(themeAfter(inline[1],null),undefined);
      assert.equal(themeAfter(inline[1],'sepia'),undefined);
      assert.equal(themeAfter(inline[1],new Error('storage is blocked')),undefined);
      const artifacts = await readdir(join(out,'_astro'));
      assert.equal(artifacts.filter(x => x.endsWith('.js')).length, 1);
      assert.ok(artifacts.some(x => x.endsWith('.css')));
      const payload = Buffer.byteLength(gzipSync(html)) +
        (await Promise.all(artifacts.filter(x => /\.(?:js|css)$/.test(x))
          .map(async x => gzipSync(await readFile(join(out,'_astro',x))).length))).reduce((a,b) => a+b,0);
      assert.ok(payload <= 20*1024, 'initial HTML/CSS/JS gzip budget: '+payload+' bytes');
      const robots = await readFile(join(out,'robots.txt'),'utf8');
      assert.match(robots,/^User-agent: \*\nAllow: \//);
      if (site) {
        assert.match(html,/<link rel="canonical" href="https:\/\/rtok\.example\/"/);
        for (const name of ['og:title','og:description','og:url','og:image','og:image:alt']) {
          assert.ok(html.includes('property="'+name+'"'));
        }
        assert.match(html,/https:\/\/rtok\.example\/assets\/social\.jpg/);
        assert.match(html,/<meta name="twitter:card" content="summary_large_image"/);
        const software = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
        assert.equal(software.url,site+'/');
        assert.doesNotMatch(html,/\bnoindex\b/);
        assert.match(robots,/Sitemap: https:\/\/rtok\.example\/sitemap\.xml/);
        assert.match(await readFile(join(out,'sitemap.xml'),'utf8'),/<loc>https:\/\/rtok\.example\/<\/loc>/);
      } else {
        assert.match(html,/<meta name="robots" content="noindex, nofollow"/);
        assert.doesNotMatch(html,/\brel="canonical"|property="og:url"/);
        assert.doesNotMatch(robots,/Sitemap:/);
        await assert.rejects(readFile(join(out,'sitemap.xml')), {code:'ENOENT'});
      }
    }
  } finally {
    await rm(root,{recursive:true,force:true});
  }
});
