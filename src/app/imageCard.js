import React, { useState } from "react";

const LABEL = { applying: "Applying…", applied: "Current wallpaper" };

export function ImageCard({ img, index, status, onApply }) {
  const [loaded, setLoaded] = useState(false);
  const tags = img.tags.split(",").slice(0, 3).join(" · ");

  return (
    <button
      type="button"
      className={`card ${loaded ? "is-loaded" : ""} ${status ? `is-${status}` : ""}`}
      style={{ "--i": index % 30 }}
      onClick={() => onApply(img)}
      aria-label={`Set as wallpaper: ${tags}`}
    >
      <img src={img.webformatURL} alt="" loading="lazy" onLoad={() => setLoaded(true)} />
      <span className="card-meta">
        <span className="card-tags">{tags}</span>
        <span className="card-user">by {img.user}</span>
      </span>
      <span className="card-cta">{LABEL[status] ?? "Set as wallpaper"}</span>
      {status === "applied" && <span className="card-badge">Current</span>}
    </button>
  );
}
