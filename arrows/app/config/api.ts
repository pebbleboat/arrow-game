import {Platform} from 'react-native';

// Base URL of the Arrows level API.
//
// During local development the emulator/simulator can't reach the host
// machine via "localhost":
//   - Android emulator maps the host loopback to 10.0.2.2
//   - iOS simulator can use localhost directly
// A real device needs your machine's LAN IP instead — set OVERRIDE_BASE_URL
// (e.g. 'http://192.168.1.20:3000') when testing on a physical device.
const DEV_PORT = 3000;
const DEV_HOST = Platform.select({android: '10.0.2.2', default: 'localhost'});

const OVERRIDE_BASE_URL = '';

export const API_BASE_URL =
  OVERRIDE_BASE_URL || `http://${DEV_HOST}:${DEV_PORT}`;

export const API_TIMEOUT_MS = 10000;
