// Flat config format (ESLint 9+). Replaces the legacy `.eslintrc.json`.
//
// `eslint-config-next` is still authored in the legacy eslintrc format, so we
// use `@eslint/eslintrc`'s FlatCompat shim to import it into the flat world.
// Once the Next.js team ships a native flat-config preset we can drop the
// FlatCompat bridge and import their config directly.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

export default [
  ...compat.extends("next/core-web-vitals"),
];