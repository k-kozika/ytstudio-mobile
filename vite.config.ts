import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

export default defineConfig({
  build: { target: 'es2020' },
  plugins: [
    monkey({
      entry: 'src/main.ts',
      userscript: {
        name: 'YouTube Studio Mobile',
        namespace: 'youtube-studio-mobile',
        description: 'Responsive layout and touch controls for YouTube Studio',
        match: ['https://studio.youtube.com/*'],
        'run-at': 'document-start',
        noframes: true,
        grant: 'none',
      },
      build: { fileName: 'youtube-studio-mobile.user.js' },
    }),
  ],
});
