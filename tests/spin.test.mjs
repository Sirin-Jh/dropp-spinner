import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const key = 'dropp-clothings-reward-v1';
const cookieKey = 'dropp_clothings_reward_v1';

function browser({ storage = new Map(), cookies = new Map(), blockLocal = false, blockCookies = false } = {}) {
  const events = {};
  const nodes = Object.fromEntries(['spin', 'status', 'wheel', 'result', 'offer'].map(id => [id, {
    disabled: true, hidden: true, textContent: '', style: {},
    addEventListener(name, fn) { events[`${id}:${name}`] = fn; },
  }]));
  let draws = 0;
  const document = {
    visibilityState: 'visible',
    querySelector: selector => nodes[selector.slice(1)],
    addEventListener(name, fn) { events[name] = fn; },
    get cookie() { return blockCookies ? '' : [...cookies].map(([k, v]) => `${k}=${v}`).join('; '); },
    set cookie(value) {
      if (blockCookies) return;
      const [pair] = value.split(';');
      const split = pair.indexOf('=');
      const name = pair.slice(0, split);
      if (value.includes('Max-Age=0')) cookies.delete(name);
      else cookies.set(name, pair.slice(split + 1));
    },
  };
  runInNewContext(source, {
    document, location: { protocol: 'https:' },
    localStorage: {
      getItem(k) { if (blockLocal) throw Error('blocked'); return storage.get(k) ?? null; },
      setItem(k, v) { if (blockLocal) throw Error('blocked'); storage.set(k, v); },
      removeItem(k) { if (blockLocal) throw Error('blocked'); storage.delete(k); },
    },
    window: { addEventListener(name, fn) { events[name] = fn; } },
    navigator: {}, crypto: { getRandomValues(array) { draws++; array[0] = 123; } },
    setTimeout: fn => fn(), matchMedia: () => ({ matches: true }),
  });
  return { nodes, events, draws: () => draws, spin: () => events['spin:click']() };
}

test('a spin persists before reopening and never draws a second reward', async () => {
  const storage = new Map();
  const cookies = new Map();
  const first = browser({ storage, cookies });
  assert.equal(first.nodes.spin.disabled, false);
  await first.spin();
  assert.equal(first.draws(), 1);
  assert.ok(storage.has(key));
  assert.ok(cookies.has(cookieKey));
  const reopened = browser({ storage, cookies });
  assert.equal(reopened.nodes.spin.textContent, 'ALREADY SPUN');
  await reopened.spin();
  assert.equal(reopened.draws(), 0);
});

test('existing rewards migrate to a cookie and recover a missing local copy', () => {
  const storage = new Map([[key, '{"prize":3}']]);
  const cookies = new Map();
  browser({ storage, cookies });
  storage.clear();
  const reopened = browser({ storage, cookies });
  assert.equal(reopened.nodes.offer.textContent, '2 SHIRTS FREE');
  assert.equal(reopened.nodes.spin.disabled, true);
  assert.ok(storage.has(key));
});

test('cookie persistence works when localStorage is blocked', async () => {
  const cookies = new Map();
  await browser({ cookies, blockLocal: true }).spin();
  const reopened = browser({ cookies, blockLocal: true });
  assert.equal(reopened.nodes.spin.textContent, 'ALREADY SPUN');
});

test('localStorage works when cookies are blocked', async () => {
  const storage = new Map();
  await browser({ storage, blockCookies: true }).spin();
  assert.equal(browser({ storage, blockCookies: true }).nodes.spin.textContent, 'ALREADY SPUN');
});

test('blocked storage and damaged rewards cannot grant a spin', () => {
  for (const options of [
    { blockLocal: true, blockCookies: true },
    { storage: new Map([[key, '{broken']]) },
    { cookies: new Map([[cookieKey, encodeURIComponent('{"prize":99}')]]) },
  ]) {
    const page = browser(options);
    assert.equal(page.nodes.spin.disabled, true);
    assert.equal(page.nodes.spin.textContent, 'SPIN UNAVAILABLE');
  }
});

test('returning to an old page detects a spin performed in another tab', () => {
  for (const event of ['pageshow', 'focus', 'visibilitychange', 'storage']) {
    const storage = new Map();
    const page = browser({ storage });
    storage.set(key, '{"prize":2}');
    page.events[event]({ key });
    assert.equal(page.nodes.spin.textContent, 'ALREADY SPUN', event);
    assert.equal(page.nodes.offer.textContent, '1 SHIRT FREE');
  }
});
