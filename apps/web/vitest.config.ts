import { defineConfig } from "vitest/config";

import { effectUiPlugin } from "./effect-ui.js";

export default defineConfig({
  plugins: [effectUiPlugin()],
  test: {
    projects: [
      {
        extends: true,
        test: {
          environment: "jsdom",
          environmentOptions: {
            jsdom: {
              url: "https://pokeplanner.icaro.fr/",
            },
          },
          include: ["test/planner.scene.test.ts"],
          name: "browser",
        },
      },
      {
        extends: true,
        test: {
          environment: "node",
          exclude: ["test/planner.scene.test.ts"],
          include: ["test/**/*.test.ts"],
          name: "server",
        },
      },
    ],
  },
});
