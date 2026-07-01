import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "O aplikacji — Podcasty Polskie Radio",
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 pb-28 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        O aplikacji
      </h1>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
        <p>
          Demonstracyjny odtwarzacz audio/wideo dla podcastów Polskiego Radia.
          Lista odcinków pochodzi z publicznego API, a tytuł każdego odcinka
          prowadzi do strony produkcyjnej na polskieradio.pl.
        </p>
        <p>
          Odtwarzacz został zbudowany w całości na natywnych elementach{" "}
          <code className="rounded bg-muted px-1">&lt;audio&gt;</code> /{" "}
          <code className="rounded bg-muted px-1">&lt;video&gt;</code> — bez
          gotowych bibliotek typu react-player.
        </p>
        <p>
          Przejdź między tą stroną a listą odcinków — jeśli coś jest aktualnie
          odtwarzane, mini-odtwarzacz na dole ekranu gra dalej bez przerwy.
          Odtwarzacz żyje w layoutcie aplikacji, więc nawigacja po stronie go nie
          przerywa.
        </p>
      </div>
    </main>
  );
}
