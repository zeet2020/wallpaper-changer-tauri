import React, { useEffect, useRef, useState } from "react";
import { DEFAULT_TERM } from "./useImages";

const CHIPS = ["Wild animals", "Mountains", "Ocean", "Space", "Forest", "City lights", "Minimal", "Abstract"];

export function SearchComponent({ term, onSearch }) {
  const [text, setText] = useState("");
  const sent = useRef("");

  const submit = (value) => {
    const t = value.trim();
    if (t === sent.current) return;
    sent.current = t;
    onSearch(t);
  };

  // debounce typing; Enter and chips submit immediately
  useEffect(() => {
    const id = setTimeout(() => submit(text), 500);
    return () => clearTimeout(id);
  }, [text]);

  const active = (term || DEFAULT_TERM).toLowerCase();

  return (
    <>
      <form
        className="search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit(text);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search photos…"
          aria-label="Search photos"
          spellCheck={false}
        />
      </form>
      <nav className="chips" aria-label="Suggested searches">
        {CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            className="chip"
            aria-pressed={chip.toLowerCase() === active}
            onClick={() => {
              setText(chip);
              submit(chip);
            }}
          >
            {chip}
          </button>
        ))}
      </nav>
    </>
  );
}
