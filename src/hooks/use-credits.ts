"use client";
import { useCallback, useEffect, useState } from "react";
import { data } from "@/lib/data";

export function useCredits() {
  const [balance, setBalance] = useState<number | null>(null);
  const refresh = useCallback(async () => {
    try { setBalance(await data.getBalance()); } catch { /* mantém o último valor */ }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return { balance, refresh };
}
