"use client";

/**
 * Top navigation. Lives in the root layout (above the page), so client-side
 * navigation between these routes keeps the layout — and the mini-player with
 * its playing media element — mounted and uninterrupted.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <nav className="mx-auto flex w-full max-w-6xl items-center gap-6 px-4 py-3 sm:px-6">
        <span className="font-semibold tracking-tight">Podcasty PR</span>
      </nav>
    </header>
  );
}
