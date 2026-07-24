// Shared axios instance for every screen. Bearer token is persisted via
// SecureStore on iOS/Android and localStorage on web (SecureStore's native
// module isn't shimmed for web and throws getValueWithKeyAsync-is-not-a-
// function otherwise). Base URL comes from EXPO_PUBLIC_API_URL so we can
// point at a LAN backend during dev and a real VPS in prod without editing.
import axios from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5400';
const KEY = 'sidancall_token';
const isWeb = Platform.OS === 'web';

const storage = isWeb
  ? {
      get: async () => { try { return localStorage.getItem(KEY); } catch { return null; } },
      set: async (v) => { try { localStorage.setItem(KEY, v); } catch {} },
      del: async ()  => { try { localStorage.removeItem(KEY); } catch {} },
    }
  : {
      get: () => SecureStore.getItemAsync(KEY),
      set: (v) => SecureStore.setItemAsync(KEY, v),
      del: () => SecureStore.deleteItemAsync(KEY),
    };

const api = axios.create({
  baseURL: BASE_URL + '/api',
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  const token = await storage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const saveToken  = (token) => storage.set(token);
export const clearToken = ()      => storage.del();
export const readToken  = ()      => storage.get();

export default api;
