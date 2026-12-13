import { claimReward, endpoint, requestToken } from '../lib/rewards.mjs';

export default endpoint('POST', req => claimReward(requestToken(req)));
