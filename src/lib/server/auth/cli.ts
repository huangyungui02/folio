import { getAuth } from './index';

// The Better Auth CLI requires an exported auth instance. Runtime code should use getAuth().
export const auth = getAuth();
