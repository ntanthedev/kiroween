import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The React plugin makes the JSX pipeline an explicit choice (design,
// "Library versions"). `npm run build` writes the static game to dist/.
export default defineConfig({
  plugins: [react()],
});
