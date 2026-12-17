// ESLint "flat config". Next's presets give us React + Next + TypeScript rules.
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts"] },
  // We want "no any" enforced as an error, not a warning.
  { rules: { "@typescript-eslint/no-explicit-any": "error" } },
];

export default config;
