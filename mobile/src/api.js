// Shared axios instance for every screen. Bearer token is read from
// SecureStore (survives app restarts). Base URL comes from EXPO_PUBLIC_API_URL
// so we can point at a LAN backend during dev and a real VPS in prod without
// touching code.
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5400';

const api = axios.create({
  baseURL: BASE_URL + '/api',
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('sidancall_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const saveToken = (token) => SecureStore.setItemAsync('sidancall_token', token);
export const clearToken = () => SecureStore.deleteItemAsync('sidancall_token');
export const readToken = () => SecureStore.getItemAsync('sidancall_token');

export default api;
