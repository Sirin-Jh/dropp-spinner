const button = document.querySelector('#spin');
const status = document.querySelector('#status');
const wheel = document.querySelector('#wheel');
const offers = ['\u20b9100 OFF', '\u20b950 OFF', '1 SHIRT FREE', '2 SHIRTS FREE', '\u20b9500 OFF'];
const token = new URLSearchParams(location.search).get('token');
let busy = false;
let checking = false;
let consumed = false;

function unavailable(message) {
  button.disabled = true;
  button.textContent = 'SPIN UNAVAILABLE';
  status.textContent = message;
}
async function request(path, method = 'GET') {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let response;
  let data;
  try {
    response = await fetch(`/api/${path}?token=${encodeURIComponent(token)}`, {
      method, cache: 'no-store', signal: controller.signal,
    });
    data = await response.json();
  } finally { clearTimeout(timeout); }
  if (!response.ok) throw new Error(data.error || 'Unable to check your spin. Please reopen this link.');
  if (data.prize !== null && (!Number.isInteger(data.prize) || data.prize < 0 || data.prize >= offers.length)) {
    throw new Error('Unable to check your spin. Please reopen this link.');
  }
  return data;
}
function showReward(reward) {
  consumed = true;
  button.disabled = true;
  button.textContent = 'ALREADY SPUN';
  document.querySelector('#result').hidden = false;
  document.querySelector('#offer').textContent = offers[reward.prize];
  status.textContent = 'This link has already been used. Your reward is saved.';
}
function restoreReward(reward) {
  wheel.style.transition = 'none';
  wheel.style.transform = `rotate(${-reward.prize * 72}deg)`;
  showReward(reward);
}
async function checkSavedReward() {
  if (busy || checking || consumed) return;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    unavailable('Please open the personal spin link sent by DROPP Clothings.');
    return;
  }
  checking = true;
  button.disabled = true;
  button.textContent = 'CHECKING.';
  try {
    const reward = await request('reward');
    if (reward.prize !== null) restoreReward(reward);
    else {
      button.disabled = false;
      button.textContent = 'SPIN NOW';
      status.textContent = 'One spin. A surprise just for you.';
    }
  } catch (error) { unavailable(error.message); }
  finally { checking = false; }
}
button.addEventListener('click', async () => {
  if (busy || checking || consumed || button.disabled) return;
  busy = true;
  button.disabled = true;
  button.textContent = 'SAVING YOUR SPIN.';
  try {
    const reward = await request('spin', 'POST');
    if (reward.used) { restoreReward(reward); return; }
    consumed = true;
    button.textContent = 'SPINNING.';
    status.textContent = 'Finding your lucky DROPP.';
    wheel.style.transition = '';
    wheel.style.transform = `rotate(${1800 + (360 - reward.prize * 72) % 360}deg)`;
    await new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 5100));
    showReward(reward);
  } catch (error) { unavailable(`${error.message} Reopen this link to check your saved spin.`); }
  finally { busy = false; }
});
window.addEventListener('pageshow', checkSavedReward);
window.addEventListener('focus', checkSavedReward);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkSavedReward();
});
checkSavedReward();
