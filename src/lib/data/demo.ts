/** Modo demo: mesmas funções, dados em memória (somem ao recarregar). Usado sem Supabase e nos testes. */
import { DataError, TOOL_COST, type AiJob, type Asset, type DataLayer, type LedgerRow, type Project } from "./types";

const now = () => new Date().toISOString();
const assets = new Map<string, Asset & { url: string }>();
const projects = new Map<string, Project>();
const jobs = new Map<string, AiJob & { key: string }>();
const ledger: LedgerRow[] = [{ id: "l0", delta: 20, reason: "signup_bonus", created_at: now(), ai_job_id: null }];

export const demoData: DataLayer = {
  mode: "demo",
  async getProfile() { return { id: "demo", display_name: "Visitante", plan: "free", email: "demo@fotolab.dev" }; },
  async signOut() {},
  async getBalance() { return ledger.reduce((s, r) => s + r.delta, 0); },
  async listLedger(limit = 30) { return [...ledger].reverse().slice(0, limit); },
  async uploadImage(blob, { kind, width, height }) {
    const id = crypto.randomUUID();
    const a = { id, storage_path: `demo/${kind}/${id}`, kind, mime: blob.type, width, height, size_bytes: blob.size, created_at: now(), url: URL.createObjectURL(blob) };
    assets.set(id, a);
    return a;
  },
  async getAsset(id) { const a = assets.get(id); if (!a) throw new DataError("not_found"); return a; },
  async assetUrl(asset) { const a = assets.get(asset.id); if (!a) throw new DataError("not_found"); return a.url; },
  async createProject(title, doc, thumb) {
    const p: Project = { id: crypto.randomUUID(), title, document: doc, revision: 0, base_asset_id: doc.baseAssetId, thumbnail_asset_id: thumb ?? doc.baseAssetId, created_at: now(), updated_at: now() };
    projects.set(p.id, p);
    return p;
  },
  async getProject(id) { const p = projects.get(id); if (!p) throw new DataError("not_found"); return structuredClone(p); },
  async listProjects() { return [...projects.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
  async saveProject(id, doc, revision, thumb) {
    const p = projects.get(id); if (!p) throw new DataError("not_found");
    if (p.revision !== revision) throw new DataError("conflict");
    Object.assign(p, { document: structuredClone(doc), revision: revision + 1, updated_at: now() }, thumb ? { thumbnail_asset_id: thumb } : {});
    return p.revision;
  },
  async deleteProject(id) { projects.delete(id); },
  async startJob({ tool, model, idempotencyKey }) {
    const existing = [...jobs.values()].find((j) => j.key === idempotencyKey);
    if (existing) return existing;
    const cost = TOOL_COST[tool];
    if ((await this.getBalance()) < cost) throw new DataError("insufficient_credits");
    const j = { id: crypto.randomUUID(), key: idempotencyKey, tool, model, status: "queued" as const, cost_credits: cost, output_asset_id: null, error: null, created_at: now() };
    jobs.set(j.id, j);
    ledger.push({ id: crypto.randomUUID(), delta: -cost, reason: "ai_spend", created_at: now(), ai_job_id: j.id });
    return j;
  },
  async completeBrowserJob(jobId, ok, out, err) {
    const j = jobs.get(jobId); if (!j) throw new DataError("not_found");
    if (ok) Object.assign(j, { status: "succeeded", output_asset_id: out });
    else {
      Object.assign(j, { status: "refunded", error: err ?? null });
      ledger.push({ id: crypto.randomUUID(), delta: j.cost_credits, reason: "ai_refund", created_at: now(), ai_job_id: j.id });
    }
    return j;
  },
};
