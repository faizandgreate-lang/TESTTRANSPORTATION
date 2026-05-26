import { defineConfig } from 'vite';
import { resolve } from 'path';
import { APP_CONFIG } from './config.js';

const { SHEET_ID, DRIVER_TAB_GID, TRIP_TAB_GID } = APP_CONFIG;

export default defineConfig({
  root: '.',
  publicDir: false,
  server: {
    port: 8080,
    open: '/index.html',
    proxy: {
      '/api/sheets/driver': {
        target: 'https://docs.google.com',
        changeOrigin: true,
        secure: true,
        rewrite: () => `/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=${DRIVER_TAB_GID}`
      },
      '/api/sheets/trips': {
        target: 'https://docs.google.com',
        changeOrigin: true,
        secure: true,
        rewrite: () => `/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=${TRIP_TAB_GID}`
      },
      '/api/nominatim': {
        target: 'https://nominatim.openstreetmap.org',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/nominatim/, '')
      },
      '/api/osrm': {
        target: 'https://router.project-osrm.org',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/osrm/, '')
      }
    }
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        login: resolve(__dirname, 'login.html'),
        driver: resolve(__dirname, 'driver.html'),
        admin: resolve(__dirname, 'admin.html')
      }
    }
  }
});
