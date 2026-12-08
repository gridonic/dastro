/// <reference types="vitest" />
import { getViteConfig } from 'astro/config';
import { structuredTextWhitespaceVitePlugin } from './src/integration/structured-text-whitespace.vite-plugin';

export default getViteConfig(
  {
    // Mirror what dastro.integration.ts sets up in consumer projects.
    plugins: [structuredTextWhitespaceVitePlugin()],
    test: {
      // Vitest configuration options
    },
  },
  { compressHTML: true },
);
