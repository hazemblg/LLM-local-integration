import { reactRouter } from '@react-router/dev/vite';
import { defineConfig, type Plugin } from 'vite';
import devtoolsJson from 'vite-plugin-devtools-json';
import tsconfigPaths from 'vite-tsconfig-paths';

import tailwindCssVitePlugin from '@qwery/tailwind-config/vite';

// Plugin to exclude Node-only extensions from import analysis
function excludeNodeExtensionsPlugin(): Plugin {
  const nodeOnlyExtensions = [
    '@qwery/extension-clickhouse-node',
    '@qwery/extension-duckdb',
    '@qwery/extension-gsheet-csv',
    '@qwery/extension-json-online',
    '@qwery/extension-mysql',
    '@qwery/extension-parquet-online',
    '@qwery/extension-postgresql',
    '@qwery/extension-youtube-data-api-v3',
    '@qwery/extension-neon',
    '@qwery/extension-supabase',
    '@qwery/extension-s3',
  ];

  return {
    name: 'exclude-node-extensions',
    enforce: 'pre',
    resolveId(id) {
      if (nodeOnlyExtensions.some((ext) => id === ext || id.startsWith(ext + '/'))) {
        return { id, external: true };
      }
      return null;
    },
  };
}

// Plugin to set correct MIME type for WASM files
function wasmMimeTypePlugin(): Plugin {
  return {
    name: 'wasm-mime-type',
    enforce: 'pre', // Run before other plugins to set headers early
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';

        // Handle WASM files with correct MIME type
        if (url.endsWith('.wasm')) {
          res.setHeader('Content-Type', 'application/wasm');
        }

        // Handle worker files with correct MIME type
        if (url.endsWith('.worker.js') || url.includes('.worker.')) {
          res.setHeader('Content-Type', 'application/javascript');
        }

        // Handle source map files
        if (url.endsWith('.map')) {
          res.setHeader('Content-Type', 'application/json');
        }

        next();
      });
    },
  };
}

const ALLOWED_HOSTS =
  process.env.NODE_ENV === 'development' ? ['host.docker.internal'] : [];

export default defineConfig(({ command }) => ({
  ssr: {
    noExternal:
      command === 'build'
        ? true
        : ['posthog-js', '@posthog/react', 'streamdown'],
    external: [
      'better-sqlite3',
      '@duckdb/node-api',
      '@duckdb/node-bindings-linux-arm64',
      '@duckdb/node-bindings-linux-x64',
      '@duckdb/node-bindings-darwin-arm64',
      '@duckdb/node-bindings-darwin-x64',
      '@duckdb/node-bindings-win32-x64',
      // Node-only extensions
      '@qwery/extension-clickhouse-node',
      '@qwery/extension-duckdb',
      '@qwery/extension-gsheet-csv',
      '@qwery/extension-json-online',
      '@qwery/extension-mysql',
      '@qwery/extension-parquet-online',
      '@qwery/extension-postgresql',
      '@qwery/extension-youtube-data-api-v3',
      '@qwery/extension-neon',
      '@qwery/extension-supabase',
      '@qwery/extension-s3',
    ],
  },
  plugins: [
    excludeNodeExtensionsPlugin(), // Must run first to exclude Node-only extensions
    wasmMimeTypePlugin(), // Must run early to set MIME types before other plugins
    devtoolsJson(),
    reactRouter(),
    tsconfigPaths(),
    ...tailwindCssVitePlugin.plugins,
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: ALLOWED_HOSTS,
    proxy: {
      // Proxy specific agent API routes to the query agent service
      //'/api': {
      //  target: process.env.VITE_LOCAL_AGENT_URL || 'http://localhost:8000',
      //  changeOrigin: true,
      //},
    },
  },
  build: {
    rollupOptions: {
      external: (id: string) => {
        if (id === 'fsevents') return true;
        if (id === 'better-sqlite3') return true;
        if (id === '@duckdb/node-api') return true;
        if (id.startsWith('@duckdb/node-bindings')) return true;
        if (id.includes('@duckdb/node-bindings') && id.endsWith('.node')) {
          return true;
        }
        if (id.startsWith('node:')) return true;
        // Exclude all extensions except -web and -wasm which are browser-only
        if (
          id.startsWith('@qwery/extension-') &&
          !id.includes('-web') &&
          !id.includes('-wasm')
        ) {
          return true;
        }
        return false;
      },
    },
  },
  optimizeDeps: {
    exclude: [
      'fsevents',
      '@electric-sql/pglite',
      '@duckdb/node-api',
      '@duckdb/duckdb-wasm',
      '@qwery/agent-factory-sdk',
      // Exclude Node-only extensions
      '@qwery/extension-clickhouse-node',
      '@qwery/extension-duckdb',
      '@qwery/extension-gsheet-csv',
      '@qwery/extension-json-online',
      '@qwery/extension-mysql',
      '@qwery/extension-parquet-online',
      '@qwery/extension-postgresql',
      '@qwery/extension-youtube-data-api-v3',
      '@qwery/extension-neon',
      '@qwery/extension-supabase',
      '@qwery/extension-s3',
    ],
    entries: [
      './app/root.tsx',
      './app/entry.server.tsx',
      './app/routes/**/*.tsx',
    ],
    worker: {
      format: 'es',
    },
  },
}));
