import { createLink, endpoint, requireAdmin } from '../lib/rewards.mjs';

export default endpoint('POST', async req => {
  await requireAdmin(req);
  return { token: await createLink() };
});
