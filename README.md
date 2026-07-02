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
# JSON API (metadane odcinków i zasobów)
NEXT_PUBLIC_API_BASE_URL=https://cms-gateway.polskieradio.pl/dev-proxy
# publiczny CDN z bajtami mediów (osobny host; domyślnie cdn6.polskieradio.pl)
NEXT_PUBLIC_MEDIA_BASE_URL=https://cdn6.polskieradio.pl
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

Kod jest ułożony **feature-first** pod `src/`: współdzielone rzeczy w
`src/lib`, `src/config`, `src/utils`, `src/components/ui`, a logika domenowa w
`src/features/{episodes,player}` (własne `api/`, `components/`, `types/`,
`utils/`). Kontroler odtwarzacza i wybór odcinka żyją w `src/context`.

### Warstwa danych

- **`src/lib/api-client.ts`** — jedyna warstwa dotykająca `fetch` (`getJson` +
  `ApiError`, mapowanie błędów HTTP). Feature'owe moduły `api/` dokładają tylko
  ścieżki i walidację **zod** (`src/features/player/types/media-asset.ts`,
  `src/types/episode.ts`). Reszta aplikacji nie zna szczegółów transportu.
- **TanStack Query** zamiast pobierania całości po stronie serwera. Lista to
  `useInfiniteQuery` („Pokaż więcej”, `src/features/episodes/api/get-episodes.ts`),
  a **adresy mediów rozwiązywane są leniwie** — request do `/audio/{id}` lub
  `/video/{id}` (`src/features/player/api/get-media-asset.ts`) leci dopiero po
  wybraniu odcinka i jest cache'owany. Nie pobieramy 20 zasobów z góry.
- **Prefetch pierwszej strony (20 odcinków) na serwerze** — `src/app/page.tsx`
  (RSC) robi `prefetchInfiniteQuery` + `dehydrate` → `HydrationBoundary`. Lista
  renderuje się od razu (dobry first paint, działające linki w SSR), a klient
  bezszwowo przejmuje cache.

### Kluczowy szczegół API — host odtwarzania

Endpointy `/audio/{id}` i `/video/{id}` zwracają `uri`, którego host
(`dev-cms-gateway.polskieradio.pl`) jest **dostępny tylko z sieci wewnętrznej**
Polskiego Radia i **przekierowuje publiczne przeglądarki na stronę główną** — nie
jest odtwarzalny. Realne bajty serwuje **osobny publiczny CDN**
(`cdn6.polskieradio.pl`) pod **tą samą ścieżką** `/cms/dev/...` — zwraca `206
Partial Content` z `accept-ranges: bytes` (działa seek) i otwartym CORS. Przepisaniem
originu zajmuje się `toPlayableUrl()` w `src/features/player/utils/media-url.ts`
(przenosi `pathname` na origin CDN, w razie potrzeby dokłada prefiks `/cms/dev`).

To **inny host niż API** (API serwuje JSON, CDN serwuje media), dlatego ma własną
zmienną `NEXT_PUBLIC_MEDIA_BASE_URL` (domyślnie `https://cdn6.polskieradio.pl`) —
niezależną od `NEXT_PUBLIC_API_BASE_URL`.

### Drugi szczegół API — pliki `.wav` to MPEG-in-WAV

Część zasobów audio zwraca `uri` z plikiem `audio.wav`, ale to **MPEG opakowany w
kontener WAV** (`fmt` z kodem formatu `0x0050` = `WAVE_FORMAT_MPEG`) — żadna
przeglądarka tego nie zdekoduje przez `<audio>`. W tym samym katalogu leży jednak
odtwarzalny bliźniak `audio.mp3` (`206`, `audio/mpeg`). Dlatego
`media-element.tsx` gra plik **tak jak podało API**, a dopiero **gdy element
faktycznie zgłosi `error`** i źródłem był `.wav`, podmienia `src` na `audio.mp3`
i remontuje element (dowód w runtime, nie założenie). Pliki podane wprost jako
`.mp3` / `.mp4` grają od razu, bez podmiany.

### Player (własny)

- **`src/context/media-controller-context.tsx`** — bezgłowy kontroler nad natywnym elementem
  media (callback ref), udostępniony przez `MediaControllerProvider` + hook `useMediaController`.
  Obsługuje play/pause, seek, czas, głośność/mute oraz błędy odtwarzania (`error`).
  Przeżywa podmianę elementu przy przełączaniu audio↔wideo, przenosząc ustawienia.
- **`src/features/player/components/player-controls.tsx`** — kontrolki (shadcn
  `Slider`, `Button`, ikony `lucide`).
- **`src/features/player/components/mini-player.tsx`** — **sticky mini-player** na
  dole ekranu. Rozwiązuje zasób przez `mediaAssetOptions`, przełącza audio↔wideo
  gdy odcinek ma oba formaty.
- **Autoplay + zachowanie czasu przy przełączaniu formatów.** Kontroler trzyma
  „intencję" (`{ time, playing }`) w refie, który przeżywa remont elementu media.
  Po `loadedmetadata` odtwarzanie wznawia się od tej samej pozycji — dzięki temu
  przejście audio↔wideo jest bezszwowe, a start odcinka od razu gra (fallback jest
  cichy, gdy przeglądarka zablokuje autoplay bez gestu użytkownika).
- **Napisy WebVTT.** `<track kind="subtitles">` z `crossOrigin="anonymous"`.
  Napisy renderujemy sami przez **TextTrack API** (`mode: "hidden"` + `cuechange`),
  więc działają jednakowo dla audio i wideo (natywny render tekstu istnieje tylko
  nad `<video>`). Adres pliku bierzemy z pola `transcription.vttUri` i puszczamy
  przez ten sam `toPlayableUrl()` (podmiana hosta na CDN + prefiks `/cms/dev`);
  obecność `vttUri` bramkuje `<track>` (brak pola → brak napisów).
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

Mini-player jest montowany w `src/app/layout.tsx` (nad `children`), więc pozostaje
zamontowany ponad zawartością strony — nawigacja klienta w obrębie layoutu **nie
przerywa odtwarzania**, bo element media nie jest odmontowywany.

## Czas

Około **6–8 godzin** (rozeznanie w API, architektura, implementacja, Docker, dokumentacja).

## Odtworzenie repo z bundla

```bash
git clone pr-player-zadanie_hryniewicz.bundle pr-player-zadanie
cd pr-player-zadanie
pnpm install
pnpm dev
```
