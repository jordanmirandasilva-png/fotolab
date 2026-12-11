import { supabaseBrowser } from "@/lib/supabase/client";
import { DataError, type AiJob, type Asset, type DataLayer, type Project, type ProjectDoc } from "./types";

const ext = (mime: string) => (mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg");
const urlCache = new Map<string, { url: string; exp: number }>();

function mapRpcError(e: { message?: string } | null): never {
  const m = e?.message ?? "";
  if (m.includes("insufficient_credits")) throw new DataError("insufficient_credits");
  if (m.includes("not_authenticated")) throw new DataError("not_authenticated");
  if (m.includes("not_found")) throw new DataError("not_found", m);
  throw new DataError("unknown", m);
}

async function uid() {
  const { data } = await supabaseBrowser().auth.getUser();
  if (!data.user) throw new DataError("not_authenticated");
  return data.user.id;
}

export const supabaseData: DataLayer = {
  mode: "supabase",

  async getProfile() {
    const sb = supabaseBrowser();
    const { data: u } = await sb.auth.getUser();
    if (!u.user) return null;
    const { data } = await sb.from("profiles").select("id, display_name, plan").eq("id", u.user.id).single();
    return data ? { ...data, email: u.user.email } : { id: u.user.id, display_name: null, plan: "free", email: u.user.email };
  },

  async signOut() { await supabaseBrowser().auth.signOut(); },

  async getBalance() {
    const { data } = await supabaseBrowser().from("credit_balances").select("balance").maybeSingle();
    return data?.balance ?? 0;
  },

  async listLedger(limit = 30) {
    const { data, error } = await supabaseBrowser().from("credit_ledger")
      .select("id, delta, reason, created_at, ai_job_id").order("created_at", { ascending: false }).limit(limit);
    if (error) mapRpcError(error);
    return data ?? [];
  },

  async uploadImage(blob, { kind, width, height }) {
    const sb = supabaseBrowser();
    const user = await uid();
    const id = crypto.randomUUID();
    const path = `${user}/${kind}/${id}.${ext(blob.type)}`;
    const up = await sb.storage.from("assets").upload(path, blob, { contentType: blob.type, upsert: false });
    if (up.error) throw new DataError("upload_failed", up.error.message);
    const { data, error } = await sb.from("assets").insert({
      id, user_id: user, storage_path: path, kind, mime: blob.type, width, height, size_bytes: blob.size,
    }).select().single();
    if (error) {
      await sb.storage.from("assets").remove([path]);
      throw new DataError("upload_failed", error.message);
    }
    return data as Asset;
  },

  async getAsset(id) {
    const { data, error } = await supabaseBrowser().from("assets").select("*").eq("id", id).single();
    if (error || !data) throw new DataError("not_found");
    return data as Asset;
  },

  async assetUrl(asset) {
    const hit = urlCache.get(asset.id);
    if (hit && hit.exp > Date.now()) return hit.url;
    const { data, error } = await supabaseBrowser().storage.from("assets").createSignedUrl(asset.storage_path, 3600);
    if (error || !data) throw new DataError("not_found", error?.message);
    urlCache.set(asset.id, { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 });
    return data.signedUrl;
  },

  async createProject(title, doc, thumbnailAssetId) {
    const user = await uid();
    const { data, error } = await supabaseBrowser().from("projects").insert({
      user_id: user, title, document: doc, base_asset_id: doc.baseAssetId, thumbnail_asset_id: thumbnailAssetId ?? doc.baseAssetId,
    }).select().single();
    if (error) mapRpcError(error);
    return data as Project;
  },

  async getProject(id) {
    const { data, error } = await supabaseBrowser().from("projects").select("*").eq("id", id).single();
    if (error || !data) throw new DataError("not_found");
    return data as Project;
  },

  async listProjects() {
    const { data, error } = await supabaseBrowser().from("projects").select("*").order("updated_at", { ascending: false }).limit(60);
    if (error) mapRpcError(error);
    return (data ?? []) as Project[];
  },

  async saveProject(id, doc: ProjectDoc, revision, thumbnailAssetId) {
    // trava otimista: só grava se ninguém salvou depois da revisão que temos
    const patch: Record<string, unknown> = { document: doc, revision: revision + 1 };
    if (thumbnailAssetId) patch.thumbnail_asset_id = thumbnailAssetId;
    const { data, error } = await supabaseBrowser().from("projects").update(patch)
      .eq("id", id).eq("revision", revision).select("revision");
    if (error) mapRpcError(error);
    if (!data?.length) throw new DataError("conflict");
    return data[0].revision as number;
  },

  async deleteProject(id) {
    const { error } = await supabaseBrowser().from("projects").delete().eq("id", id);
    if (error) mapRpcError(error);
  },

  async startJob({ tool, model, idempotencyKey, inputAssetId, projectId }) {
    const { data, error } = await supabaseBrowser().rpc("start_ai_job", {
      p_tool: tool, p_model: model, p_idempotency_key: idempotencyKey, p_input_asset: inputAssetId, p_project: projectId ?? null,
    });
    if (error) mapRpcError(error);
    return data as AiJob;
  },

  async completeBrowserJob(jobId, ok, outputAssetId, err) {
    const { data, error } = await supabaseBrowser().rpc("complete_browser_job", {
      p_job: jobId, p_ok: ok, p_output_asset: outputAssetId ?? null, p_error: err ?? null,
    });
    if (error) mapRpcError(error);
    return data as AiJob;
  },
};
