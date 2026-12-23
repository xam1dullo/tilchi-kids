/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: { rolldownOptions: { input: ["index.html", "privacy.html", "pilot.html"] } },
  server: {
    port: 5176,
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
