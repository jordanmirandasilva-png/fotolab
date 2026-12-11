export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const DEMO = process.env.NEXT_PUBLIC_DEMO === "1" || !SUPABASE_URL || !SUPABASE_KEY;
export const FAKE_AI = process.env.NEXT_PUBLIC_FAKE_AI === "1";
