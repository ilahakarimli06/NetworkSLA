export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  appName: 'Slice Control Panel',
  version: '1.0.0',
  environment: import.meta.env.MODE || 'development',
}

export default config 