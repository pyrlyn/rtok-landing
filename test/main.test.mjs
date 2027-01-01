import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { themeKey } from '../src/lib/theme.mjs';

// A minimal page: what main.mjs looks up, with listeners that the tests call themselves.
function element(props = {}) {
  const listeners = {};
  return Object.assign({
    hidden:true,
    dataset:{},
    addEventListener:(type,listener) => { listeners[type] = listener; },
    emit:type => listeners[type](),
  },props);
}

let page;

beforeEach(() => {
  vi.resetModules();
  const label = element();
  const code = element({textContent:'brew install pyrlyn/tap/rtok'});
  page = {
    root:element(),
    label,
    theme:element({closest:() => label}),
    // No 2D context: the backdrop has its own tests in landing.test.mjs.
    field:element({querySelector:() => ({getContext:() => null})}),
    motion:element(),
    status:element({textContent:''}),
    copy:element({dataset:{copy:'brew'}}),
    orphan:element({dataset:{copy:'missing'}}),
    code,
    events:[],
    selected:[],
    stored:new Map(),
    copied:[],
  };
  const bySelector = {
    '#theme':page.theme,'[data-context-field]':page.field,'#motion':page.motion,'#copy-status':page.status,
  };
  vi.stubGlobal('document',{
    documentElement:page.root,
    querySelector:selector => bySelector[selector],
    querySelectorAll:() => [page.copy,page.orphan],
    getElementById:id => id === 'brew' ? code : null,
    dispatchEvent:event => page.events.push(event.type),
    createRange:() => ({selectNodeContents(node) { this.node = node; }}),
  });
  vi.stubGlobal('localStorage',{
    getItem:key => page.stored.get(key) ?? null,
    setItem:(key,value) => page.stored.set(key,value),
  });
  vi.stubGlobal('navigator',{clipboard:{writeText:async text => { page.copied.push(text); }}});
  vi.stubGlobal('window',{getSelection:() => ({
    removeAllRanges:() => { page.selected = []; },
    addRange:range => page.selected.push(range.node),
  })});
});

afterEach(() => vi.unstubAllGlobals());

const load = () => import('../src/main.mjs');

test('the page script shows the saved theme in the picker', async () => {
  page.stored.set(themeKey,'dark');
  await load();
  assert.equal(page.root.dataset.theme,'dark');
  assert.equal(page.theme.value,'dark');
  assert.equal(page.label.hidden,false);
  assert.deepEqual(page.events,['rtok-theme-change']);
});

test('an unknown saved theme falls back to the system theme', async () => {
  page.stored.set(themeKey,'sepia');
  page.root.dataset.theme = 'light';
  await load();
  assert.equal('theme' in page.root.dataset,false);
  assert.equal(page.theme.value,'system');
});

test('a picked theme is applied and saved under the key that the inline script reads', async () => {
  await load();
  page.theme.value = 'light';
  page.theme.emit('change');
  assert.equal(page.root.dataset.theme,'light');
  assert.equal(page.stored.get(themeKey),'light');
  page.theme.value = 'system';
  page.theme.emit('change');
  assert.equal('theme' in page.root.dataset,false);
  assert.equal(page.stored.get(themeKey),'system');
});

test('the theme picker works when storage is blocked', async () => {
  const blocked = () => { throw new Error('storage is blocked'); };
  vi.stubGlobal('localStorage',{getItem:blocked,setItem:blocked});
  await load();
  assert.equal(page.theme.value,'system');
  page.theme.value = 'dark';
  page.theme.emit('change');
  assert.equal(page.root.dataset.theme,'dark');
});

test('copy buttons appear only for existing commands and report the result', async () => {
  await load();
  assert.equal(page.copy.hidden,false);
  assert.equal(page.orphan.hidden,true);
  await page.copy.emit('click');
  assert.deepEqual(page.copied,[page.code.textContent]);
  assert.equal(page.status.textContent,'Commands copied.');
});

test('a blocked clipboard selects the commands for manual copying', async () => {
  vi.stubGlobal('navigator',{});
  await load();
  await page.copy.emit('click');
  assert.deepEqual(page.selected,[page.code]);
  assert.match(page.status.textContent,/Select and copy the commands manually/);
});
