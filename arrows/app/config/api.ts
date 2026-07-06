const PROD_API_URL = 'https://arrow-game-production.up.railway.app';

// Optional: point at a local server while developing, e.g.
//   Android emulator: 'http://10.0.2.2:3000'
//   iOS simulator:    'http://localhost:3000'
//   Physical device:  'http://192.168.x.x:3000'
const OVERRIDE_BASE_URL = '';

// Dev builds use the deployed API by default (matches release on a real device).
// Set OVERRIDE_BASE_URL when you want to test against a local server instead.
export const API_BASE_URL = __DEV__
  ? OVERRIDE_BASE_URL || PROD_API_URL
  : PROD_API_URL;

export const API_TIMEOUT_MS = 10000;
