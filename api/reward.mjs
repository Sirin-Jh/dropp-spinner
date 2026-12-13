import { endpoint, getReward, requestToken } from '../lib/rewards.mjs';

export default endpoint('GET', req => getReward(requestToken(req)));
