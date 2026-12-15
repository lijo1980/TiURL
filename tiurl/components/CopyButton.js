"use client";

import { useState } from "react";

export default function CopyButton({ text, label = "copy" }) {
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 1400);
  }

  return (
    <button type="button" className="chip-btn" onClick={copy}>
      {done ? "copied" : label}
    </button>
  );
}
