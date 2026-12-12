import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // If port 5173 is busy, stop with an error instead of silently using another
    // port (the backend only allows requests from CLIENT_URL in its .env file)
    strictPort: true,
  },
});
