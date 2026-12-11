"use client";
import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { data } from "@/lib/data";
import { cn } from "@/lib/cn";

export function ProjectThumb({ assetId, alt, className }: { assetId: string | null; alt: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(!assetId);
  useEffect(() => {
    let alive = true;
    if (!assetId) return;
    data.getAsset(assetId).then((a) => data.assetUrl(a)).then((u) => alive && setUrl(u)).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [assetId]);
  return (
    <div className={cn("relative overflow-hidden bg-surface checkerboard", className)}>
      {url && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} className="absolute inset-0 size-full object-cover" onError={() => setFailed(true)} />
      )}
      {!url && !failed && <div className="absolute inset-0 animate-pulse bg-surface-2" aria-hidden />}
      {failed && <ImageOff className="absolute inset-0 m-auto size-6 text-text-muted" aria-label="Sem prévia" />}
    </div>
  );
}
