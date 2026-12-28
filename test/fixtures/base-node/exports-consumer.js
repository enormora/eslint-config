import { greet } from './clean.js';
import * as globalConstants from './number-constants-global.js';
import * as namespacedConstants from './number-constants-namespaced.js';

export const examples = {
    greeting: greet('reader'),
    globalConstants,
    namespacedConstants
};
