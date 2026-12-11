"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Mail, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { DEMO } from "@/lib/env";
import { supabaseBrowser } from "@/lib/supabase/client";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const failed = params.get("error");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "google">("idle");
  const [error, setError] = useState<string | null>(failed ? "O link expirou ou já foi usado. Peça outro." : null);
  const redirect = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  if (DEMO) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-text-muted">Rodando sem Supabase (modo demonstração).</p>
        <Link href="/"><Button size="lg" className="w-full">Entrar como visitante</Button></Link>
      </div>
    );
  }

  if (state === "sent") {
    return (
      <div className="flex flex-col items-center gap-3 text-center" role="status">
        <MailCheck className="size-10 text-accent" aria-hidden />
        <p className="text-base font-semibold">Confira seu e-mail</p>
        <p className="text-sm text-text-muted">Mandamos um link de acesso para <strong className="text-text">{email}</strong>. Abra neste mesmo aparelho.</p>
        <Button variant="ghost" onClick={() => setState("idle")}>Usar outro e-mail</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Button size="lg" variant="secondary" icon={<GoogleMark />} loading={state === "google"}
        onClick={async () => {
          setState("google"); setError(null);
          const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirect() } });
          if (error) { setState("idle"); setError(error.message.includes("provider is not enabled") ? "Login com Google ainda não foi ativado. Use o e-mail." : error.message); }
        }}>
        Continuar com Google
      </Button>
      <div className="flex items-center gap-3 text-xs text-text-muted" aria-hidden>
        <span className="h-px flex-1 bg-border" />ou<span className="h-px flex-1 bg-border" />
      </div>
      <form className="flex flex-col gap-3" onSubmit={async (e) => {
        e.preventDefault(); setState("sending"); setError(null);
        const { error } = await supabaseBrowser().auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirect() } });
        if (error) { setState("idle"); setError(error.status === 429 ? "Muitos pedidos. Espere um pouco e tente de novo." : error.message); }
        else setState("sent");
      }}>
        <TextField label="E-mail" type="email" required autoComplete="email" inputMode="email" placeholder="voce@exemplo.com"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <Button size="lg" type="submit" icon={<Mail className="size-5" />} loading={state === "sending"}>Receber link de acesso</Button>
      </form>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-8 px-6 py-10">
      <div>
        <p className="text-sm font-bold tracking-tight text-accent">fotolab</p>
        <h1 className="mt-2 text-xl">Edite fotos com IA, direto no navegador</h1>
        <p className="mt-2 text-sm text-text-muted">Entre para salvar seus projetos. Você ganha 20 créditos para começar.</p>
      </div>
      <Suspense><LoginForm /></Suspense>
    </main>
  );
}
