const button = document.querySelector('#spin');
const status = document.querySelector('#status');
const wheel = document.querySelector('#wheel');
const offers = ['\u20b9100 OFF', '\u20b950 OFF', '1 SHIRT FREE', '2 SHIRTS FREE', '\u20b9500 OFF'];
// One spin for this shop in this browser, regardless of URL parameters.
const storageKey = 'dropp-clothings-reward-v1';
let busy = false;

function readReward() {
  const value = localStorage.getItem(storageKey);
  if (value === null) return null;
  const reward = JSON.parse(value);
  if (!Number.isInteger(reward.prize) || reward.prize < 0 || reward.prize >= offers.length) throw new Error('Invalid saved reward');
  return reward;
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
try {
  const reward = readReward();
  if (reward) restoreReward(reward);
  else {
    localStorage.setItem(`${storageKey}-check`, '1');
    localStorage.removeItem(`${storageKey}-check`);
    button.disabled = false;
    button.textContent = 'SPIN NOW';
    status.textContent = 'One spin. A surprise just for you.';
  }
} catch { storageError(); }

async function spinOnce() {
  const previous = readReward();
  if (previous) { restoreReward(previous); return; }
  const random = new Uint32Array(1);
  crypto.getRandomValues(random);
  const reward = { prize: Math.floor(random[0] / 4294967296 * offers.length) };
  // Persist before animation: closing or refreshing still consumes the spin.
  localStorage.setItem(storageKey, JSON.stringify(reward));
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
  try { const reward = readReward(); if (reward) restoreReward(reward); }
  catch { storageError(); }
});
