import { createRequire } from "node:module";

import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";

export default defineConfig({
  extends: [core],
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    "**/dist/**",
    "node_modules/**",
    ".cursor/**",
    ".claude/**",
    "scripts/hooks/**",
    "tools/oxlint/anti-slop/**",
    "packages/core/src/data/**",
    "apps/web/public/**",
  ],
  jsPlugins: [
    createRequire(
      new URL("packages/core/package.json", import.meta.url)
    ).resolve("@xstate/effect/oxlint"),
    "./scripts/oxlint-plugin-effect-tests.ts",
    "./scripts/oxlint-plugin-no-comments.ts",
    {
      name: "poketeam-boundaries",
      specifier: "./scripts/oxlint-plugin-boundaries.ts",
    },
    {
      name: "poketeam-patterns",
      specifier: "./scripts/oxlint-plugin-patterns.ts",
    },
    { name: "anti-slop", specifier: "./tools/oxlint/anti-slop/index.ts" },
    {
      name: "anti-slop-effect",
      specifier: "./tools/oxlint/anti-slop/effect/index.ts",
    },
  ],
  options: {
    typeAware: true,
  },
  overrides: [
    {
      files: [
        "**/*.{test,spec,test-d,spec-d}.{ts,tsx,js,jsx,mts,cts,mjs,cjs}",
        "**/__tests__/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}",
      ],
      rules: {
        "promise/prefer-await-to-then": "off",
      },
    },
    {
      files: [
        "apps/*/src/features/**",
        "apps/*/src/client/**",
        "apps/*/src/dev/features/**",
        "apps/*/src/dev/client/**",
      ],
      rules: {
        "poketeam-boundaries/no-browser-server-imports": "error",
      },
    },
    {
      files: ["apps/*/src/features/**", "apps/*/src/dev/features/**"],
      rules: {
        "poketeam-boundaries/no-feature-transport": "error",
      },
    },
  ],
  rules: {
    "anti-slop-effect/no-manual-effect-error-tag": "error",
    "anti-slop-effect/no-manual-tag-comparison": "error",
    "anti-slop-effect/no-manual-tagged-construction": "error",
    "anti-slop-effect/no-service-constructor-imports": "error",
    "anti-slop-effect/no-manual-tagged-type": "error",
    "anti-slop-effect/prefer-effect-match": "error",
    "anti-slop-effect/prefer-tagged-error-handling": "error",
    "anti-slop-effect/require-cause-when-narrowing": "error",
    "anti-slop-effect/require-operation-span": "error",
    "anti-slop/max-ternary-depth": "error",
    "anti-slop/no-array-filter-map": "error",
    "anti-slop/no-chained-type-assertions": "error",
    "anti-slop/no-conditional-empty-object-spread": "error",
    "anti-slop/no-known-value-widening": "error",
    "anti-slop/no-module-mocking": "error",
    "anti-slop/no-object-parameters": "error",
    "anti-slop/no-reduce-accumulator-copy": "error",
    "anti-slop/no-reflect-apply": "error",
    "anti-slop/no-reflect-get": "error",
    "anti-slop/no-runtime-typeof": "error",
    "anti-slop/no-shape-in-symbol-names": "error",
    "anti-slop/no-unknown-parameters": "error",
    "anti-slop/no-unknown-returns": "error",
    "anti-slop/no-unknown-type-aliases": "error",
    "anti-slop/no-unsafe-dictionary-type": "error",
    "anti-slop/no-widen-then-assert": "error",
    "anti-slop/require-readable-spacing": "error",
    "anti-slop/require-safety-comment-for-type-assertion": "error",
    "effect-tests/no-manual-effect-runtime-in-tests": "error",
    "jsdoc/require-param-description": "off",
    "jsdoc/require-returns-description": "off",
    "no-comments/directive-reason": "error",
    "no-comments/no-comments": "error",
    "oxc/no-accumulating-spread": "error",
    "poketeam-boundaries/no-browser-globals-on-server": "error",
    "poketeam-boundaries/no-core-adapters": "error",
    "poketeam-boundaries/no-cross-layer-imports": "error",
    "poketeam-boundaries/no-devtools-in-production": "error",
    "poketeam-boundaries/no-hand-rolled-surface": "error",
    "poketeam-patterns/contract-binding-matches-name": "error",
    "poketeam-patterns/effect-try-needs-catch": "error",
    "poketeam-patterns/flag-removal-date": "error",
    "poketeam-patterns/no-module-level-mutable-state": "error",
    "poketeam-patterns/watch-effect-actors": "error",
    "promise/prefer-await-to-then": "error",
    "typescript/promise-function-async": "off",
    "unicorn/no-useless-undefined": ["error", { checkArguments: true }],
    "unicorn/throw-new-error": "off",
    "xstate-effect/no-inline-effect": "error",
  },
});
