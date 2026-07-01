# Podcasty Polskie Radio — player audio/wideo

Aplikacja webowa z **własnym** playerem audio/wideo (bez gotowych wrapperów typu
`react-player` / `video.js`). Wyświetla listę odcinków podcastów Polskiego Radia,
odtwarza audio lub wideo na podstawie danych z API i linkuje tytuł odcinka do
strony produkcyjnej na `polskieradio.pl`.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **pnpm** / **Node 24**
- **TanStack Query** — pobieranie i cache danych
- **zod** — walidacja odpowiedzi API
- **Tailwind CSS v4** + **shadcn/ui** — UI
- Player oparty wyłącznie o natywne `<audio>` / `<video>`

## Uruchomienie

### Wymagania

- Node 24, pnpm (`corepack enable`)

### Tryb deweloperski

```bash
pnpm install
pnpm dev
```

Aplikacja: [http://localhost:3000](http://localhost:3000).

Zmienne środowiskowe (`.env`, przykład w `.env.example`):

```bash
NEXT_PUBLIC_API_BASE_URL=https://cms-gateway.polskieradio.pl/dev-proxy
```

### Produkcja (Docker)

`NEXT_PUBLIC_*` jest wstrzykiwane na etapie builda, dlatego URL API przekazujemy
jako `--build-arg` (Dockerfile ma sensowny default dla środowiska testowego):

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://cms-gateway.polskieradio.pl/dev-proxy \
  -t pr-player .

docker run -p 3000:3000 pr-player
```

Obraz korzysta z `output: 'standalone'` i startuje przez `node server.js`.

### Produkcja bez Dockera

```bash
pnpm build
node .next/standalone/server.js
# (statyki/public kopiowane są automatycznie w obrazie Dockera; lokalnie:
#  cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/)
```

## Architektura i decyzje

### Warstwa danych

- **`lib/api.ts`** — jedyna warstwa dotykająca `fetch`. Buduje URL-e, mapuje błędy
  HTTP na `ApiError` i waliduje odpowiedzi przez **zod** (`lib/types.ts`).
  Reszta aplikacji nie zna szczegółów transportu.
- **TanStack Query** zamiast pobierania całości po stronie serwera. Lista to
  `useInfiniteQuery` („Pokaż więcej”), a **adresy mediów rozwiązywane są leniwie**
  — request do `/audio/{id}` lub `/video/{id}` leci dopiero po wybraniu odcinka i
  jest cache'owany. Dzięki temu nie pobieramy 20 niepotrzebnych zasobów z góry.
- **Prefetch pierwszej strony (20 odcinków) na serwerze** — `app/page.tsx` (RSC)
  robi `prefetchInfiniteQuery` + `dehydrate` → `HydrationBoundary`. Lista renderuje
  się od razu (dobry first paint, działające linki w SSR), a klient bezszwowo
  przejmuje cache.

### Kluczowy szczegół API — host odtwarzania

Endpointy `/audio/{id}` i `/video/{id}` zwracają `uri`, którego host
(`dev-cms-gateway.polskieradio.pl`) jest **dostępny tylko z sieci wewnętrznej**
Polskiego Radia i **przekierowuje publiczne przeglądarki na stronę główną** — nie
jest odtwarzalny. Realne bajty serwuje **osobny publiczny CDN**
(`cdn6.polskieradio.pl`) pod **tą samą ścieżką** `/cms/dev/...` — zwraca `206
Partial Content` z `accept-ranges: bytes` (działa seek) i otwartym CORS. Przepisaniem
originu zajmuje się `toPlayableUrl()` w `lib/media-url.ts`.

To **inny host niż API** (API serwuje JSON, CDN serwuje media), dlatego ma własną
zmienną `NEXT_PUBLIC_MEDIA_BASE_URL` (domyślnie `https://cdn6.polskieradio.pl`) —
niezależną od `NEXT_PUBLIC_API_BASE_URL`.

### Player (własny)

- **`components/player/use-player.ts`** — bezgłowy hook nad natywnym elementem
  media (callback ref). Obsługuje play/pause, seek, czas, głośność/mute oraz błędy
  odtwarzania (`error`). Przeżywa podmianę elementu przy przełączaniu audio↔wideo,
  przenosząc ustawienia głośności.
- **`components/player/player-controls.tsx`** — kontrolki (shadcn `Slider`,
  `Button`, ikony `lucide`).
- **`components/mini-player.tsx`** — **sticky mini-player** na dole ekranu. Rozwiązuje
  zasób przez `useMediaAsset`, przełącza audio↔wideo gdy odcinek ma oba formaty.
- **Autoplay + zachowanie czasu przy przełączaniu formatów.** Hook trzyma
  „intencję" (`{ time, playing }`) w refie, który przeżywa remont elementu media.
  Po `loadedmetadata` odtwarzanie wznawia się od tej samej pozycji — dzięki temu
  przejście audio↔wideo jest bezszwowe, a start odcinka od razu gra (fallback jest
  cichy, gdy przeglądarka zablokuje autoplay bez gestu użytkownika).
- **Napisy WebVTT.** `<track kind="subtitles">` z `crossOrigin="anonymous"`.
  Napisy renderujemy sami przez **TextTrack API** (`mode: "hidden"` + `cuechange`),
  więc działają jednakowo dla audio i wideo (natywny render tekstu istnieje tylko
  nad `<video>`). Uwaga: pole `transcription.vttUri` z API zwraca `404` — realny
  plik `transcription.vtt` leży w **katalogu media** obok pliku audio/wideo, więc
  adres wyliczamy z `uri` w `toSubtitleUrl()` (`lib/media-url.ts`).
- **HLS (hls.js).** Aktualne dane to progresywne `.wav` / `.mp4`, ale gdy źródłem
  jest playlista `.m3u8`, `media-element.tsx` podłącza `hls.js` — z wyjątkiem
  przeglądarek z natywnym HLS (Safari), gdzie ustawiamy `src` wprost.
- **Dostępność.** Mini-player to `role="region"` z obsługą klawiatury (Spacja =
  play/pauza, ←/→ = ±5 s, ↑/↓ = głośność, `M` = mute, `C` = napisy; skróty nie
  łapią, gdy fokus jest na kontrolce). Przełącznik formatów to `radiogroup`,
  przyciski mają `aria-label`/`aria-pressed`, a komunikaty stanu `aria-live`.

### Obsługa stanów

- **Lista:** ładowanie (skeletony), błąd API (komunikat + „Spróbuj ponownie”),
  pusta lista.
- **Player:** ładowanie zasobu, brak mediów / niedostępny format, błąd wczytania
  (z „Ponów”), błąd odtwarzania z natywnego elementu.

### Responsywność

Lista: 1 kolumna (mobile) → 2 → 3 (desktop). Mini-player dopasowuje kontrolki
(suwak głośności chowany na małych ekranach).

### Ciągłość odtwarzania przy nawigacji

Mini-player żyje w `app/layout.tsx` (nad `children`), więc nawigacja klienta między
`/` a `/o-aplikacji` **nie przerywa odtwarzania** — element media pozostaje
zamontowany. `components/site-header.tsx` demonstruje to linkami w layoucie.

## Czas

Około **6–8 godzin** (rozeznanie w API, architektura, implementacja, Docker, dokumentacja).

## Odtworzenie repo z bundla

```bash
git clone pr-player-zadanie_hryniewicz.bundle pr-player-zadanie
cd pr-player-zadanie
pnpm install
pnpm dev
```
