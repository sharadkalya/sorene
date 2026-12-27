import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const formGuardrailRules = {
  "no-restricted-syntax": [
    "error",
    {
      selector: "JSXOpeningElement[name.name=/^(input|select|textarea)$/]",
      message:
        "Use shared form controls from src/frontend/components instead of raw input/select/textarea.",
    },
    {
      selector: "JSXAttribute[name.name='className'][value.value=/(?:^|\\s)label(?:\\s|$)/]",
      message:
        "Do not hand-roll form rows with daisyUI `label` (inline-flex, nowrap). Use shared Checkbox/Radio or a block-level `flex` row.",
    },
  ],
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/frontend/**/*.tsx", "src/app/**/*.tsx"],
    rules: formGuardrailRules,
  },
  {
    files: [
      "src/frontend/components/Checkbox.tsx",
      "src/frontend/components/ColorInput.tsx",
      "src/frontend/components/FileInput.tsx",
      "src/frontend/components/Radio.tsx",
      "src/frontend/components/RangeInput.tsx",
      "src/frontend/components/Select.tsx",
      "src/frontend/components/Switch.tsx",
      "src/frontend/components/Textarea.tsx",
      "src/frontend/components/TextInput.tsx",
    ],
    rules: { "no-restricted-syntax": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated test coverage output:
    "coverage/**",
    // Reference landing-page source and assets copied into the app:
    "sorvene-website/**",
  ]),
]);

export default eslintConfig;
