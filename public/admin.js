const form = document.querySelector('#generate-form');
const button = document.querySelector('#generate');
const status = document.querySelector('#admin-status');
const output = document.querySelector('#customer-link');
const share = document.querySelector('#share');
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  status.textContent = 'Creating your customer link.';
  document.querySelector('#generated').hidden = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('/api/create-link', {
      method: 'POST', cache: 'no-store',
      headers: { Authorization: `Bearer ${document.querySelector('#password').value}` },
      signal: controller.signal,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not create a link.');
    if (!/^[A-Za-z0-9_-]{43}$/.test(data.token)) throw new Error('Could not create a link.');
    const link = new URL('/', location.origin);
    link.searchParams.set('token', data.token);
    output.value = link.href;
    document.querySelector('#generated').hidden = false;
    share.hidden = !navigator.share;
    status.textContent = 'Your new customer link is ready.';
  } catch (error) { status.textContent = error.message || 'Connection failed. Please try again.'; }
  finally { clearTimeout(timeout); button.disabled = false; }
});
document.querySelector('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(output.value);
    status.textContent = 'Link copied. Paste it into your customer message.';
  } catch {
    output.focus();
    output.select();
    status.textContent = 'Select and copy the customer link above.';
  }
});
share.addEventListener('click', async () => {
  try { await navigator.share({ title: 'Your lucky DROPP', text: 'Your personal one-spin link from DROPP Clothings', url: output.value }); }
  catch (error) { if (error.name !== 'AbortError') status.textContent = 'Please use Copy Link to share this link.'; }
});
