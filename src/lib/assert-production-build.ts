/**
 * Production build artifact rules. Exit code 0 from vite build is not enough:
 * Nitro must emit a non-empty server entry.
 *
 * Local/node-server builds write `.output/server/index.mjs`.
 * Vercel builds write `.vercel/output` instead; that path is accepted only
 * when the Vercel runtime is detected.
 */

export type ProductionBuildArtifactInput = {
  serverIndexExists: boolean;
  serverIndexBytes: number;
  serverIndexText: string;
};

export type VercelProductionBuildArtifactInput = {
  nitroJsonExists: boolean;
  serverIndexExists: boolean;
  serverIndexBytes: number;
  serverIndexText: string;
};

function looksGenerated(text: string): boolean {
  return /\b(import|export|from)\b/.test(text) || /nitro|tanstack|fetch\s*\(/i.test(text);
}

function looksPlaceholder(text: string): boolean {
  return /placeholder server entry|TODO fake nitro/i.test(text);
}

export function evaluateProductionBuildArtifacts(
  input: ProductionBuildArtifactInput,
): { ok: true } | { ok: false; reason: string } {
  if (!input.serverIndexExists) {
    return { ok: false, reason: ".output/server/index.mjs is missing" };
  }
  if (input.serverIndexBytes <= 0 || !input.serverIndexText.trim()) {
    return { ok: false, reason: ".output/server/index.mjs is empty" };
  }
  if (!looksGenerated(input.serverIndexText)) {
    return { ok: false, reason: ".output/server/index.mjs is not a generated server module" };
  }
  if (looksPlaceholder(input.serverIndexText)) {
    return { ok: false, reason: ".output/server/index.mjs looks like a placeholder" };
  }
  return { ok: true };
}

export function evaluateVercelProductionBuildArtifacts(
  input: VercelProductionBuildArtifactInput,
): { ok: true } | { ok: false; reason: string } {
  if (!input.nitroJsonExists) {
    return { ok: false, reason: ".vercel/output/nitro.json is missing" };
  }
  if (!input.serverIndexExists) {
    return { ok: false, reason: ".vercel/output server function is missing" };
  }
  if (input.serverIndexBytes <= 0 || !input.serverIndexText.trim()) {
    return { ok: false, reason: ".vercel/output server function is empty" };
  }
  if (!looksGenerated(input.serverIndexText)) {
    return { ok: false, reason: ".vercel/output server function is not a generated server module" };
  }
  if (looksPlaceholder(input.serverIndexText)) {
    return { ok: false, reason: ".vercel/output server function looks like a placeholder" };
  }
  return { ok: true };
}
