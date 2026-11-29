export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-(--container-max) flex-1 flex-col justify-center gap-4 px-4 py-12 md:px-8">
      <span className="text-eyebrow text-coffee uppercase">Frisch geröstet in Hamburg</span>
      <h1 className="font-serif text-h1">Tidenbohne</h1>
      <p className="text-body-lg text-ink-muted">
        Kaffeerösterei aus Hamburg. Die Storefront entsteht gerade.
      </p>
    </main>
  );
}
