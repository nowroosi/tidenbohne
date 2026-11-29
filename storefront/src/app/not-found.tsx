import Link from "next/link";

/** Fallback for URLs outside the shop layout. */
export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-[65ch] flex-1 flex-col justify-center gap-4 px-4 py-20">
      <h1 className="font-serif text-h1">Seite nicht gefunden</h1>
      <Link href="/" className="text-label text-primary underline underline-offset-[3px]">
        Zur Startseite
      </Link>
    </main>
  );
}
