import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Public code reads the CMS through lib/cms, which only ever returns published content.
    files: ["src/app/(site)/**", "src/components/**"],
    rules: {
      "no-restricted-imports": ["error", { paths: ["payload", "@payload-config"].map((name) => ({ name, message: "Use @/lib/cms/queries instead." })) }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
