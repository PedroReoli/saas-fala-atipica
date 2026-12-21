const configuredUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, '');
const baseUrl = configuredUrl || (__DEV__ ? 'http://127.0.0.1:3001/api' : '');

if (!/^https?:\/\/(?:[\w.-]+|\[[a-f\d:]+\])(?::\d{1,5})?\/api$/i.test(baseUrl)) {
  throw new Error('Defina EXPO_PUBLIC_API_BASE_URL com a origem HTTP ou HTTPS seguida de /api.');
}

export const API_BASE_URL = baseUrl;
export const SOCKET_URL = baseUrl.slice(0, -'/api'.length);

if ((typeof __DEV__ === "undefined" || !__DEV__) && !/^https:\/\//i.test(baseUrl) && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\/api$/i.test(baseUrl)) {
  throw new Error('A API externa exige HTTPS.');
}
