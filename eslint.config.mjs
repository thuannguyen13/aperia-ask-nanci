import js from "@eslint/js"
import tseslint from "typescript-eslint"
import reactHooks from "eslint-plugin-react-hooks"
import { APERIA_APP_SYNTAX, STUDIO_FILES } from "./eslint.aperia-app.mjs"

// Flat config (ESLint 9). typescript-eslint drives TS/TSX; react-hooks guards
// hook usage. eslint-config-next isn't flat-compatible here, so this is a direct,
// pragmatic setup rather than the Next preset.
export default tseslint.config(
  { ignores: [".next/**", "node_modules/**", "wiki/**", "demo-context/**", "docs/**", "*.config.*"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { "react-hooks": reactHooks },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", {
        argsIgnorePattern: "^_",
        varsIgnorePattern: "^_",
        caughtErrorsIgnorePattern: "^_",
      }],
      ...reactHooks.configs.recommended.rules,
      // The concept context deliberately uses [] deps with stable setters/refs;
      // keep this informational rather than blocking.
      "react-hooks/exhaustive-deps": "warn",
      // react-hooks 7 flags the legitimate "reset state when an input changes"
      // pattern used across these panels/effects — informational, not a bug here.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  // The aperia-ds5 app guidance, on Demo Studio only. Read-when **building Aperia app UI**.
  // A panel is half of a desktop window, so a screen breakpoint lays it out for room it does not have.
  { files: ["components/ask-nanci/concept/*Panel.tsx", "components/ask-nanci/concept/offer-shared.tsx"], rules: { "no-restricted-syntax": ["error", {
    selector: "Literal[value=/(^|[\\s:])(max-)?(sm|md|lg|xl):[^\\s]*(grid-(cols|rows|flow)|col-span|flex-row|inline|block)/]",
    message: "Lay a panel out by its own width: use StatGrid for tiles, or @md/panel: in place of sm:.",
  }] } },
  { files: STUDIO_FILES, rules: { "no-restricted-syntax": ["error", ...APERIA_APP_SYNTAX] } },
)
