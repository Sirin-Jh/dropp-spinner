import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createLink, getReward, claimReward, requireAdmin, endpoint, redis, claimScript } from '../lib/rewards.mjs';

// A Redis protocol stub for service unit tests; the optional live test below
// exercises the actual Lua script against a separately configured database.
function database() {
  const records = new Map();
  const command = async ([op, ...args]) => {
    if (op === 'SET') {
      if (args[2] === 'NX' && records.has(args[0])) return null;
      records.set(args[0], args[1]);
      return 'OK';
    }
    if (op === 'GET') return records.get(args[0]) ?? null;
    assert.equal(op, 'EVAL');
    assert.equal(args[0], claimScript);
    const raw = records.get(args[2]);
    if (!raw) return null;
    const record = JSON.parse(raw);
    const used = record.prize !== null;
    if (!used) {
      record.prize = Number(args[3]);
      records.set(args[2], JSON.stringify(record));
    }
    return JSON.stringify({ prize: record.prize, used });
  };
  return { command, records };
}

test('issued links are unique; previews leave them unused; edits cannot mint a link', async () => {
  const db = database();
  const first = await createLink(db.command);
  const second = await createLink(db.command);
  assert.notEqual(first, second);
  assert.match(first, /^[A-Za-z0-9_-]{43}$/);
  assert.deepEqual(await getReward(first, db.command), { prize: null, used: false });
  assert.deepEqual(await getReward(first, db.command), { prize: null, used: false });
  await assert.rejects(getReward('x'.repeat(43), db.command), { status: 404 });
  await assert.rejects(claimReward('invalid', db.command), { status: 400 });
});

test('claims and retries return one persistent prize using an atomic Redis command', async () => {
  const db = database();
  const token = await createLink(db.command);
  const claims = await Promise.all(Array.from({ length: 20 }, () => claimReward(token, db.command)));
  assert.equal(claims.filter(result => !result.used).length, 1);
  assert.ok(claims.every(result => result.prize === claims[0].prize));
  assert.deepEqual(await getReward(token, db.command), { prize: claims[0].prize, used: true });
  assert.equal((await getReward(await createLink(db.command), db.command)).used, false);
});

test('zero is a valid consumed prize', async () => {
  const db = database();
  const token = await createLink(db.command);
  const key = [...db.records.keys()][0];
  db.records.set(key, '{"prize":0}');
  assert.deepEqual(await claimReward(token, db.command), { prize: 0, used: true });
});

test('admin requires a strong configured password and rate limits attempts', async () => {
  const previous = process.env.ADMIN_PASSWORD;
  try {
    process.env.ADMIN_PASSWORD = 'test-password-at-least-16';
    const req = { headers: { authorization: 'Bearer wrong' } };
    await assert.rejects(requireAdmin(req, async () => 1), { status: 401 });
    req.headers.authorization = `Bearer ${process.env.ADMIN_PASSWORD}`;
    await requireAdmin(req, async () => 1);
    await assert.rejects(requireAdmin(req, async () => 21), { status: 429 });
    process.env.ADMIN_PASSWORD = 'short';
    await assert.rejects(requireAdmin(req, async () => 1), { status: 503 });
  } finally {
    if (previous === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previous;
  }
});

test('API forbids GET claims, disables caching, and hides internal errors', async () => {
  let called = false;
  const handler = endpoint('POST', async () => { called = true; throw Error('secret database token'); });
  const response = () => ({ headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(value) { this.data = JSON.parse(value); } });
  const get = response();
  await handler({ method: 'GET' }, get);
  assert.equal(get.statusCode, 405);
  assert.equal(called, false);
  assert.equal(get.headers['Cache-Control'], 'no-store');
  const post = response();
  await handler({ method: 'POST' }, post);
  assert.equal(post.statusCode, 503);
  assert.ok(!post.data.error.includes('secret'));
});

const source = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
async function page(token, service) {
  const events = {};
  const nodes = Object.fromEntries(['spin', 'status', 'wheel', 'result', 'offer'].map(id => [id, {
    disabled: true, hidden: true, textContent: '', style: {},
    addEventListener(name, fn) { events[`${id}:${name}`] = fn; },
  }]));
  runInNewContext(source, {
    document: {
      visibilityState: 'visible', querySelector: selector => nodes[selector.slice(1)],
      addEventListener(name, fn) { events[name] = fn; },
    },
    location: { search: token ? `?token=${token}` : '' }, URLSearchParams,
    fetch: async (url, options) => {
      const data = await service(url.includes('/spin?'), options);
      return { ok: true, json: async () => data };
    }, AbortController, clearTimeout,
    window: { addEventListener(name, fn) { events[name] = fn; } },
    setTimeout: (fn, ms) => ms === 15000 ? setTimeout(fn, ms) : (fn(), undefined), matchMedia: () => ({ matches: true }),
  });
  await new Promise(resolve => setImmediate(resolve));
  return { nodes, events, spin: () => events['spin:click']() };
}

test('fresh browser contexts with no cookies or localStorage restore the server prize', async () => {
  const db = database();
  const token = await createLink(db.command);
  const service = spin => spin ? claimReward(token, db.command) : getReward(token, db.command);
  const first = await page(token, service);
  assert.equal(first.nodes.spin.disabled, false);
  await first.spin();
  const reopened = await page(token, service);
  assert.equal(reopened.nodes.spin.textContent, 'ALREADY SPUN');
  assert.equal(reopened.nodes.offer.textContent, first.nodes.offer.textContent);
});

test('missing links and network failure never enable a spin', async () => {
  const missing = await page(null, () => assert.fail('must not request without a token'));
  assert.equal(missing.nodes.spin.disabled, true);
  const offline = await page('x'.repeat(43), () => { throw Error('Offline'); });
  assert.equal(offline.nodes.spin.disabled, true);
});

test('lost claim response is recovered from the server on reopen', async () => {
  const db = database();
  const token = await createLink(db.command);
  const first = await page(token, async spin => {
    if (!spin) return getReward(token, db.command);
    await claimReward(token, db.command);
    throw Error('Connection lost after commit');
  });
  await first.spin();
  assert.equal(first.nodes.spin.disabled, true);
  const reopened = await page(token, () => getReward(token, db.command));
  assert.equal(reopened.nodes.spin.textContent, 'ALREADY SPUN');
});

test('live Redis: actual Lua serializes simultaneous claims', {
  skip: process.env.RUN_REDIS_INTEGRATION !== '1',
}, async () => {
  const token = await createLink();
  try {
    const claims = await Promise.all(Array.from({ length: 10 }, () => claimReward(token)));
    assert.equal(claims.filter(result => !result.used).length, 1);
    assert.ok(claims.every(result => result.prize === claims[0].prize));
  } finally {
    const { createHash } = await import('node:crypto');
    await redis(['DEL', `dropp:link:${createHash('sha256').update(token).digest('hex')}`]);
  }
});
