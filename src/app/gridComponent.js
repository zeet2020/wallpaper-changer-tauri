import React, { useEffect, useRef, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import { invoke } from "@tauri-apps/api/core";
import { useImages, DEFAULT_TERM } from "./useImages";
import { ImageCard } from "./imageCard";
import { SearchComponent } from "./searchComponent";
import { SettingsDialog } from "./settingsDialog";

const KEY_STORAGE = "pixabayApiKey";

export function Grid() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(KEY_STORAGE) ?? "");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { images, term, total, loading, searching, error, hasKey, hasMore, search, more, retry } =
    useImages(apiKey);
  const [applying, setApplying] = useState(null);
  const [applied, setApplied] = useState(null);
  const sentinel = useRef(null);

  // infinite scroll; re-observe after each page so a still-visible sentinel fires again
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && more(), { rootMargin: "600px" });
    if (sentinel.current) io.observe(sentinel.current);
    return () => io.disconnect();
  }, [more, images.length]);

  function saveKey(key) {
    if (key) localStorage.setItem(KEY_STORAGE, key);
    else localStorage.removeItem(KEY_STORAGE);
    setApiKey(key);
    setSettingsOpen(false);
    if (key) toast.success("API key saved");
  }

  async function apply(img) {
    if (applying) return;
    setApplying(img.id);
    try {
      await invoke("set_wallpaper", { url: img.largeImageURL });
      setApplied(img.id);
      toast.success("Wallpaper set");
    } catch (e) {
      toast.error(`Couldn't set wallpaper: ${e}`);
    } finally {
      setApplying(null);
    }
  }

  return (
    <>
      <header className="topbar">
        <h1 className="brand">
          Wallpaper <em>changer</em>
        </h1>
        <SearchComponent term={term} onSearch={search} />
        <button
          type="button"
          className="icon-btn"
          aria-label="Settings"
          title="Settings"
          onClick={() => setSettingsOpen(true)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </svg>
        </button>
      </header>

      <main className="content">
        {!hasKey ? (
          <section className="empty">
            <h2>
              Add a <em>Pixabay</em> key
            </h2>
            <p>Photos come from Pixabay. A free API key takes a minute to get.</p>
            <button type="button" className="btn btn-primary" onClick={() => setSettingsOpen(true)}>
              Add API key
            </button>
          </section>
        ) : (
          <>
            <div className="results-head">
              <h2>
                <em>{term || DEFAULT_TERM}</em>
              </h2>
              <span className={`count ${searching ? "is-loading" : ""}`}>
                {total != null ? `${total.toLocaleString()} photos` : error ? "" : "Loading…"}
              </span>
            </div>

            {total === 0 && (
              <section className="empty">
                <h2>Nothing for “{term}”</h2>
                <p>Try a broader word, or pick one of the suggestions above.</p>
              </section>
            )}

            <div className={`gallery ${searching ? "is-dim" : ""}`}>
              {images.map((img, i) => (
                <ImageCard
                  key={img.id}
                  img={img}
                  index={i}
                  status={applying === img.id ? "applying" : applied === img.id ? "applied" : null}
                  onApply={apply}
                />
              ))}
            </div>

            <footer className="feed-end" ref={sentinel}>
              {error ? (
                <>
                  <span>Couldn't load photos: {error}</span>
                  <button type="button" className="chip" onClick={retry}>
                    Try again
                  </button>
                </>
              ) : loading && !searching ? (
                <span className="dot-loader">Loading more</span>
              ) : (
                !hasMore && images.length > 0 && <span>End of results</span>
              )}
              <span className="credit">Photos from Pixabay</span>
            </footer>
          </>
        )}
      </main>

      <SettingsDialog
        open={settingsOpen}
        apiKey={apiKey}
        onSave={saveKey}
        onClose={() => setSettingsOpen(false)}
      />

      <ToastContainer position="bottom-center" theme="dark" autoClose={2500} hideProgressBar />
    </>
  );
}
