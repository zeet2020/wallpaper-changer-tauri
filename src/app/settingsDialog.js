import React, { useEffect, useRef, useState } from "react";
import { pixabay } from "./useImages";

export function SettingsDialog({ open, apiKey, onSave, onClose }) {
  const ref = useRef(null);
  const [value, setValue] = useState(apiKey);
  const [status, setStatus] = useState(null); // { checking } | { error }

  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) {
      setValue(apiKey);
      setStatus(null);
      d.showModal();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  async function save(e) {
    e.preventDefault();
    const key = value.trim();
    setStatus({ checking: true });
    try {
      // test the key with a tiny request before storing it
      await pixabay({ key, q: "test", per_page: 3 });
      onSave(key);
    } catch (err) {
      setStatus({ error: err.message });
    }
  }

  return (
    <dialog
      ref={ref}
      className="settings"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()} // backdrop click
    >
      <form onSubmit={save}>
        <h2>
          <em>Settings</em>
        </h2>

        <label className="field">
          <span>Pixabay API key</span>
          <input
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setStatus(null);
            }}
            placeholder="12345678-abcdef0123456789abcdef012"
            autoComplete="off"
            spellCheck={false}
            required
            autoFocus
          />
        </label>
        <p className="hint">
          Free: sign in at <strong>pixabay.com/api/docs</strong> and copy the key shown there. It is
          saved on this computer only.
        </p>

        <p className={`status ${status?.error ? "is-error" : ""}`} role="status">
          {status?.checking ? "Checking key…" : status?.error}
        </p>

        <div className="actions">
          {apiKey && (
            <button type="button" className="btn btn-ghost" onClick={() => onSave("")}>
              Remove key
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={status?.checking}>
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
