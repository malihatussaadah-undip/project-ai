"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icons";
import { salinTeks } from "@/lib/format";

export default function CopyButton({
  text,
  label = "Salin",
  copiedLabel = "Tersalin",
  small = false,
  className = "",
}) {
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2200);
    return () => clearTimeout(timer);
  }, [status]);

  async function salin() {
    const berhasil = await salinTeks(text);
    setStatus(berhasil ? "copied" : "failed");
  }

  const teks =
    status === "copied" ? copiedLabel : status === "failed" ? "Gagal" : label;

  return (
    <button
      type="button"
      className={`copy-btn${small ? " copy-btn--sm" : ""}${className ? ` ${className}` : ""}`}
      onClick={salin}
      aria-live="polite"
    >
      <Icon name={status === "copied" ? "check" : "copy"} size={15} />
      <span>{teks}</span>
    </button>
  );
}
