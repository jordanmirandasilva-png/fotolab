export type Plan = "free" | "pro" | "ultra";
export type Profile = { id: string; display_name: string | null; plan: Plan; email?: string };
export type AssetKind = "upload" | "generated" | "ai_output" | "mask" | "export" | "thumbnail";
export type Asset = { id: string; storage_path: string; kind: AssetKind; mime: string; width: number; height: number; size_bytes: number; created_at: string };

export type Background =
  | { type: "original" }
  | { type: "transparent" }
  | { type: "color"; color: string }
  | { type: "blur"; amount: number };

/** Documento v1 da fatia vertical. Camadas livres chegam na v2 (texto, stickers). */
export type ProjectDoc = {
  version: 1;
  width: number;
  height: number;
  baseAssetId: string;
  cutoutAssetId: string | null;
  background: Background;
};

export type Project = {
  id: string; title: string; document: ProjectDoc; revision: number;
  base_asset_id: string | null; thumbnail_asset_id: string | null; created_at: string; updated_at: string;
};

export type JobStatus = "queued" | "running" | "succeeded" | "failed" | "refunded";
export type AiTool = "remove_bg" | "remove_object" | "enhance" | "replace" | "expand" | "generate";
export type AiJob = { id: string; tool: AiTool; model: string; status: JobStatus; cost_credits: number; output_asset_id: string | null; error: string | null; created_at: string };

export type LedgerRow = { id: string; delta: number; reason: string; created_at: string; ai_job_id: string | null };

export const TOOL_COST: Record<AiTool, number> = { remove_bg: 1, remove_object: 2, enhance: 2, replace: 4, expand: 4, generate: 3 };

export class DataError extends Error {
  constructor(public code: "insufficient_credits" | "not_authenticated" | "conflict" | "not_found" | "upload_failed" | "unknown", message?: string) {
    super(message ?? code);
  }
}

export interface DataLayer {
  mode: "supabase" | "demo";
  getProfile(): Promise<Profile | null>;
  signOut(): Promise<void>;
  getBalance(): Promise<number>;
  listLedger(limit?: number): Promise<LedgerRow[]>;
  uploadImage(blob: Blob, meta: { kind: AssetKind; width: number; height: number }): Promise<Asset>;
  getAsset(id: string): Promise<Asset>;
  assetUrl(asset: Asset): Promise<string>;
  createProject(title: string, doc: ProjectDoc, thumbnailAssetId?: string): Promise<Project>;
  getProject(id: string): Promise<Project>;
  listProjects(): Promise<Project[]>;
  saveProject(id: string, doc: ProjectDoc, revision: number, thumbnailAssetId?: string): Promise<number>;
  deleteProject(id: string): Promise<void>;
  startJob(args: { tool: AiTool; model: string; idempotencyKey: string; inputAssetId: string; projectId?: string }): Promise<AiJob>;
  completeBrowserJob(jobId: string, ok: boolean, outputAssetId?: string, error?: string): Promise<AiJob>;
}
