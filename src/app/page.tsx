import Link from "next/link";
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl">fotolab</h1>
      <p className="text-sm text-text-muted">Editor de fotos com IA — em construção.</p>
      <Link href="/design" className="text-sm font-semibold text-accent underline">Ver sistema de design</Link>
    </main>
  );
}
