import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export const DEFAULT_TERM = "wild animals";
const PER_PAGE = 30;

// via the Rust `pixabay` command, so error bodies are readable (no CORS on them)
export const pixabay = (params) =>
  invoke("pixabay", { query: new URLSearchParams(params).toString() }).then(JSON.parse, (e) => {
    throw new Error(String(e).replace(/^\[ERROR \d+\]\s*/, ""));
  });

export function useImages(apiKey) {
  const [state, setState] = useState({
    images: [],
    term: "",
    total: null,
    loading: false,
    error: null,
  });
  // fetch cursor in a ref so callbacks stay stable and never read stale state
  const cursor = useRef({ req: 0, page: 0, pages: 0, term: "", last: ["", 1] });

  const load = useCallback((term, page) => {
    const c = cursor.current;
    const req = ++c.req; // a newer request makes older responses stale
    c.last = [term, page];
    setState((s) => ({ ...s, loading: true, error: null }));

    pixabay({
      key: apiKey,
      q: term || DEFAULT_TERM,
      page,
      per_page: PER_PAGE,
      image_type: "photo",
      orientation: "horizontal",
      safesearch: "true",
    })
      .then((data) => {
        if (req !== c.req) return;
        Object.assign(c, { term, page, pages: Math.ceil(data.totalHits / PER_PAGE) });
        if (page === 1) window.scrollTo({ top: 0 });
        setState((s) => ({
          ...s,
          term,
          total: data.totalHits,
          images: page === 1 ? data.hits : [...s.images, ...data.hits],
        }));
      })
      .catch((e) => req === c.req && setState((s) => ({ ...s, error: e.message })))
      .finally(() => req === c.req && setState((s) => ({ ...s, loading: false })));
  }, [apiKey]);

  useEffect(() => {
    if (apiKey) load(cursor.current.term, 1); // reload when the key changes
  }, [load]);

  const search = useCallback((term) => load(term, 1), [load]);
  const retry = useCallback(() => load(...cursor.current.last), [load]);
  const more = useCallback(() => {
    const c = cursor.current;
    // no auto-load while errored, else the scroll observer retries in a loop
    if (!state.loading && !state.error && c.page < c.pages) load(c.term, c.page + 1);
  }, [load, state.loading, state.error]);

  const c = cursor.current;
  return {
    ...state,
    searching: state.loading && c.last[1] === 1, // page 1 = new search, not "load more"
    hasKey: !!apiKey,
    hasMore: c.page < c.pages,
    search,
    more,
    retry,
  };
}
