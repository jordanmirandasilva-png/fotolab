import { DEMO } from "@/lib/env";
import { demoData } from "./demo";
import { supabaseData } from "./supabase";
export * from "./types";
/** Todas as telas usam só isto. Trocar Supabase ↔ demo não muda nenhuma tela. */
export const data = DEMO ? demoData : supabaseData;
