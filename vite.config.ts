import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  // Root base path for custom domain https://hs.geri.io/
  base: '/',
  build: isSsrBuild
    ? undefined
    : {
        rollupOptions: {
          output: {
            manualChunks(id) {
              if (id.includes('node_modules/three')) {
                return 'three-vendor';
              }
              if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
                return 'react-vendor';
              }
              return undefined;
            },
          },
        },
      },
  server: {
    port: 5173,
    strictPort: false,
  },
}));
