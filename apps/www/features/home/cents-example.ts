import implementation from "../../../../packages/pud/.examples/cents.ts?raw";
import property from "../../../../packages/pud/.examples/cents.proof.ts?raw";
import toolchain from "../../../../packages/pud/.examples/lean-toolchain?raw";

export const npmPackage = "https://www.npmjs.com/package/pud.dev";
export const proofSource = "https://github.com/PudHQ/pud/blob/main/packages/pud/.examples/cents.proof.ts";
export const leanVersion = toolchain.trim().split(":v")[1];
export const checkCommand = "bunx pud.dev check cents.proof.ts";

const config = `import { defineConfig } from "pud.dev";
import { leanAdapter } from "pud.dev/lean";

export default defineConfig({ adapter: leanAdapter({ replay: true }) });
`;

export const starterFiles = [
  { name: "lean-toolchain", source: toolchain },
  { name: "pud.config.ts", source: config },
  { name: "cents.ts", source: implementation },
  { name: "cents.proof.ts", source: property },
];

// An existing pud-cents directory stops the subshell before it can overwrite a file.
export const quickstart = [
  "(",
  "set -e",
  "mkdir pud-cents",
  "cd pud-cents",
  "bun add -d pud.dev",
  ...starterFiles.map(({ name, source }) => `cat > ${name} <<'PUD_FILE'\n${source.trimEnd()}\nPUD_FILE`),
  checkCommand,
  ")",
].join("\n");

export const authoringGuide = "https://github.com/PudHQ/pud/blob/main/packages/pud/guide.md";
export const agentTask = `Add pud.dev as a dev dependency using this repo’s package manager. Configure the Lean adapter with Bun and Lean ${leanVersion}. Write one *.proof.ts property for a small, pure TypeScript function over its input domain.`;
export const agentCheck = "Run npx pud.dev check on the proof file. Report the verdict and any counterexample. Keep the existing tests.";
export const agentInstructions = `${agentTask}\n\nFollow ${authoringGuide}. ${agentCheck}`;
