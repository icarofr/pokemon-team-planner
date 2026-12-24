import { defineConfig } from "vitest/config";

import { effectUiPlugin } from "./effect-ui.js";

export default defineConfig({
  plugins: [effectUiPlugin()],
  test: {
    include: ["test/**/*.test.ts"],
  },
});
