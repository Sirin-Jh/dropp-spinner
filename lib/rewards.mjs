import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new HttpError(503, 'The reward service has not been configured. Please contact the shop.');
  const response = await fetch(url, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command), signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new HttpError(503, 'The reward service is temporarily unavailable. Please try again.');
  const data = await response.json();
  if (data.error) throw new HttpError(503, 'The reward service is temporarily unavailable. Please try again.');
  return data.result;
}
const hash = value => createHash('sha256').update(value).digest('hex');
function rewardKey(token) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw new HttpError(400, 'Please use the personal spin link sent by the shop.');
  return `dropp:link:${hash(token)}`;
}
export async function createLink(command = redis) {
  const token = randomBytes(32).toString('base64url');
  const record = JSON.stringify({ prize: null, createdAt: new Date().toISOString() });
  if (await command(['SET', rewardKey(token), record, 'NX']) !== 'OK') throw new HttpError(503, 'Could not create a link. Please try again.');
  return token;
}
export async function getReward(token, command = redis) {
  const raw = await command(['GET', rewardKey(token)]);
  if (!raw) throw new HttpError(404, 'This link is invalid. Please ask the shop for your personal spin link.');
  const record = JSON.parse(raw);
  return { prize: record.prize, used: record.prize !== null };
}
// Redis executes this transaction atomically, including simultaneous requests.
export const claimScript = `
local raw = redis.call('GET', KEYS[1])
if not raw then return nil end
local record = cjson.decode(raw)
if record.prize ~= cjson.null then
  return cjson.encode({prize=record.prize, used=true})
end
record.prize = tonumber(ARGV[1])
record.spunAt = ARGV[2]
redis.call('SET', KEYS[1], cjson.encode(record))
return cjson.encode({prize=record.prize, used=false})
`;
export async function claimReward(token, command = redis) {
  const key = rewardKey(token);
  const result = await command(['EVAL', claimScript, '1', key, String(randomInt(5)), new Date().toISOString()]);
  if (!result) throw new HttpError(404, 'This link is invalid. Please ask the shop for your personal spin link.');
  return JSON.parse(result);
}
const limitScript = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], 60) end
return count
`;
export async function requireAdmin(req, command = redis) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 16) throw new HttpError(503, 'Set an ADMIN_PASSWORD of at least 16 characters in Vercel first.');
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const attempts = await command(['EVAL', limitScript, '1', `dropp:admin-attempt:${hash(ip)}`]);
  if (Number(attempts) > 20) throw new HttpError(429, 'Too many attempts. Wait one minute and try again.');
  const provided = String(req.headers.authorization || '').replace(/^Bearer /, '');
  if (!timingSafeEqual(createHash('sha256').update(password).digest(), createHash('sha256').update(provided).digest())) throw new HttpError(401, 'Incorrect admin password.');
}
export function endpoint(method, action) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      if (req.method !== method) {
        res.setHeader('Allow', method);
        throw new HttpError(405, 'Method not allowed.');
      }
      const data = await action(req);
      res.statusCode = 200;
      res.end(JSON.stringify(data));
    } catch (error) {
      res.statusCode = error instanceof HttpError ? error.status : 503;
      res.end(JSON.stringify({ error: error instanceof HttpError ? error.message : 'The reward service is temporarily unavailable. Please reopen your link to check your saved spin.' }));
    }
  };
}
export function requestToken(req) {
  return new URL(req.url, 'http://localhost').searchParams.get('token');
}
