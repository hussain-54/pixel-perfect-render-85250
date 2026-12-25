/**
 * Production build artifact rules. Exit code 0 from vite build is not enough:
 * Nitro must emit a non-empty .output/server/index.mjs.
 */

export type ProductionBuildArtifactInput = {
  serverIndexExists: boolean;
  serverIndexBytes: number;
  serverIndexText: string;
};

export function evaluateProductionBuildArtifacts(
  input: ProductionBuildArtifactInput,
): { ok: true } | { ok: false; reason: string } {
  if (!input.serverIndexExists) {
    return { ok: false, reason: ".output/server/index.mjs is missing" };
  }
  if (input.serverIndexBytes <= 0 || !input.serverIndexText.trim()) {
    return { ok: false, reason: ".output/server/index.mjs is empty" };
  }
  const text = input.serverIndexText;
  const looksGenerated =
    /\b(import|export|from)\b/.test(text) || /nitro|tanstack|fetch\s*\(/i.test(text);
  if (!looksGenerated) {
    return { ok: false, reason: ".output/server/index.mjs is not a generated server module" };
  }
  if (/placeholder server entry|TODO fake nitro/i.test(text)) {
    return { ok: false, reason: ".output/server/index.mjs looks like a placeholder" };
  }
  return { ok: true };
}
