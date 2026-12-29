import { fileURLToPath } from "node:url"
import js from "@eslint/js"
import prettierRecommended from "eslint-plugin-prettier/recommended"
import svelte from "eslint-plugin-svelte"
import { defineConfig, includeIgnoreFile } from "eslint/config"
import globals from "globals"
import ts from "typescript-eslint"

const gitignorePath = fileURLToPath(new URL("./.gitignore", import.meta.url))

const lucideRoot = {
  name: "@lucide/svelte",
  message: "Import icons from @lucide/svelte/icons/... instead.",
}

const forbiddenImports = {
  "src/lib/*": ["keyboard", "keycodes", "components", "configurator"],
  "src/lib/libhmk/**": [
    "keyboard",
    "keycodes/.*",
    "components",
    "configurator",
  ],
  "src/lib/keyboard/**": ["keycodes", "components", "configurator"],
  "src/lib/keycodes/**": ["components", "configurator"],
  "src/lib/components/**": ["configurator"],
  "src/lib/components/ui/**": [
    "configurator",
    "keyboard",
    "keycodes",
    "libhmk",
  ],
}

const importDirections = Object.entries(forbiddenImports).map(
  ([files, forbidden]) => ({
    files: [files],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [lucideRoot],
          patterns: [
            {
              regex: `^(#lib|\\.{1,2}(/\\.\\.)*)/(${forbidden.join("|")})(/|$)`,
              message: "Imports must be strictly bottom-up.",
            },
          ],
        },
      ],
    },
  }),
)

export default defineConfig(
  includeIgnoreFile(gitignorePath),
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs.recommended,
  prettierRecommended,
  ...svelte.configs.prettier,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      // typescript-eslint strongly recommend that you do not use the no-undef lint rule on TypeScript projects.
      // see: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
      "no-undef": "off",
      "svelte/no-navigation-without-resolve": "off",
      "no-restricted-imports": ["error", { paths: [lucideRoot] }],
    },
  },
  importDirections,
  {
    files: ["**/*.ts", "**/*.svelte"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        extraFileExtensions: [".svelte"],
      },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
    },
  },
  {
    files: ["**/*.svelte", "**/*.svelte.ts", "**/*.svelte.js"],
    languageOptions: {
      parserOptions: { parser: ts.parser },
    },
  },
)
