const button = document.querySelector('#spin');
const status = document.querySelector('#status');
const wheel = document.querySelector('#wheel');
const offers = ['\u20b9100 OFF', '\u20b950 OFF', '1 SHIRT FREE', '2 SHIRTS FREE', '\u20b9500 OFF'];
// One spin for this shop in this browser, regardless of URL parameters.
const storageKey = 'dropp-clothings-reward-v1';
const cookieKey = 'dropp_clothings_reward_v1';
let busy = false;
let currentReward = null;

function parseReward(value) {
  const reward = JSON.parse(value);
  if (!reward || !Number.isInteger(reward.prize) || reward.prize < 0 || reward.prize >= offers.length) throw new Error('Invalid saved reward');
  return reward;
}
function readCookie() {
  const entry = document.cookie.split(';').map(value => value.trim()).find(value => value.startsWith(`${cookieKey}=`));
  return entry ? decodeURIComponent(entry.slice(cookieKey.length + 1)) : null;
}
function writeCookie(value) {
  document.cookie = `${cookieKey}=${encodeURIComponent(value)}; Max-Age=31536000; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
}
function saveReward(reward) {
  const value = JSON.stringify(reward);
  let saved = false;
  try {
    localStorage.setItem(storageKey, value);
    saved = localStorage.getItem(storageKey) === value;
  } catch { /* Try the first-party cookie if localStorage is unavailable. */ }
  try {
    writeCookie(value);
    saved = readCookie() === value || saved;
  } catch { /* A verified localStorage write is also sufficient. */ }
  if (!saved) throw new Error('Reward could not be saved');
  currentReward = reward;
}
function readReward() {
  if (currentReward) return currentReward;
  let invalid = false;
  // Keep the original key so rewards saved before this update remain valid.
  for (const read of [() => localStorage.getItem(storageKey), readCookie]) {
    let value;
    try { value = read(); } catch { continue; }
    if (value === null) continue;
    try { currentReward = parseReward(value); return currentReward; }
    catch { invalid = true; }
  }
  // A damaged record must never silently grant another spin.
  if (invalid) throw new Error('Invalid saved reward');
  return null;
}
function canSaveReward() {
  let available = false;
  const probeKey = `${storageKey}-check`;
  try {
    localStorage.setItem(probeKey, '1');
    available = localStorage.getItem(probeKey) === '1';
    localStorage.removeItem(probeKey);
  } catch { /* Check cookies below. */ }
  try {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${probeKey}=1; Max-Age=60; Path=/; SameSite=Lax${secure}`;
    available = document.cookie.split(';').some(value => value.trim() === `${probeKey}=1`) || available;
    document.cookie = `${probeKey}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
  } catch { /* Keep the result of the localStorage check. */ }
  return available;
}
function showReward(reward) {
  button.disabled = true;
  button.textContent = 'ALREADY SPUN';
  document.querySelector('#result').hidden = false;
  document.querySelector('#offer').textContent = offers[reward.prize];
  status.textContent = 'You have used your one spin. Your reward is saved.';
}
function restoreReward(reward) {
  wheel.style.transition = 'none';
  wheel.style.transform = `rotate(${-reward.prize * 72}deg)`;
  showReward(reward);
}
function storageError() {
  button.disabled = true;
  button.textContent = 'SPIN UNAVAILABLE';
  status.textContent = 'Your saved spin could not be accessed. Enable browser storage and reopen this page.';
}
function checkSavedReward() {
  if (busy) return;
  try {
    const reward = readReward();
    if (reward) {
      // Repair either missing copy without hiding a reward if storage is blocked.
      try { saveReward(reward); } catch { /* The known reward still consumes this spin. */ }
      restoreReward(reward);
    } else {
      if (!canSaveReward()) throw new Error('Browser storage unavailable');
      button.disabled = false;
      button.textContent = 'SPIN NOW';
      status.textContent = 'One spin. A surprise just for you.';
    }
  } catch { storageError(); }
}
checkSavedReward();

async function spinOnce() {
  const previous = readReward();
  if (previous) { restoreReward(previous); return; }
  const random = new Uint32Array(1);
  crypto.getRandomValues(random);
  const reward = { prize: Math.floor(random[0] / 4294967296 * offers.length) };
  // Persist before animation: closing or refreshing still consumes the spin.
  saveReward(reward);
  button.textContent = 'SPINNING…';
  status.textContent = 'Finding your lucky DROPP…';
  wheel.style.transform = `rotate(${1800 + (360 - reward.prize * 72) % 360}deg)`;
  await new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 5100));
  showReward(reward);
}
button.addEventListener('click', async () => {
  if (busy || button.disabled) return;
  busy = true;
  button.disabled = true;
  try {
    if (navigator.locks) await navigator.locks.request(storageKey, spinOnce);
    else await spinOnce();
  } catch { storageError(); }
  finally { busy = false; }
});
window.addEventListener('storage', event => {
  if (event.key !== storageKey || busy) return;
  checkSavedReward();
});
// Safari can restore a page from its back/forward cache without rerunning scripts.
window.addEventListener('pageshow', checkSavedReward);
window.addEventListener('focus', checkSavedReward);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkSavedReward();
});
