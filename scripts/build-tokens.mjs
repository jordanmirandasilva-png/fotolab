// Gera src/styles/tokens.css a partir de design/tokens.json.
// Rodar: node scripts/build-tokens.mjs  (rodar de novo após /replica-brand)
import { readFileSync, writeFileSync } from "node:fs";
const t = JSON.parse(readFileSync(new URL("../design/tokens.json", import.meta.url)));
const root = [], theme = [];
for (const [k, v] of Object.entries(t.color)) {
  root.push(`  --c-${k}: ${v};`);
  theme.push(`  --color-${k}: var(--c-${k});`);
}
for (const [k, v] of Object.entries(t.type)) {
  root.push(`  --fs-${k}: ${v.size / 16}rem;`, `  --lh-${k}: ${v.line / 16}rem;`, `  --fw-${k}: ${v.weight};`);
  theme.push(`  --text-${k}: var(--fs-${k});`, `  --text-${k}--line-height: var(--lh-${k});`, `  --text-${k}--font-weight: var(--fw-${k});`);
}
for (const [k, v] of Object.entries(t.radius)) {
  root.push(`  --r-${k}: ${v}px;`);
  theme.push(`  --radius-${k}: var(--r-${k});`);
}
for (const [k, v] of Object.entries(t.shadow)) {
  root.push(`  --sh-${k}: ${v};`);
  theme.push(`  --shadow-${k}: var(--sh-${k});`);
}
for (const [k, v] of Object.entries(t.motion)) root.push(`  --motion-${k}: ${v};`);
for (const [k, v] of Object.entries(t.layout)) if (typeof v === "number") root.push(`  --${k}: ${v}px;`);
root.push(`  --font-sans-stack: ${t.font.sans};`);
theme.push(`  --font-sans: var(--font-inter), var(--font-sans-stack);`, `  --spacing: 4px;`);
const css = `/* GERADO por scripts/build-tokens.mjs — não editar à mão */
:root {
${root.join("\n")}
}

@theme inline {
${theme.join("\n")}
}
`;
writeFileSync(new URL("../src/styles/tokens.css", import.meta.url), css);
console.log("tokens.css ok:", Object.keys(t.color).length, "cores");
