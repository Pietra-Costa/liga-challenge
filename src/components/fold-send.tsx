"use client";

import { useRef, useState } from "react";

type FoldSendProps = {
  onSend: () => Promise<void>;
  label: string;
  pendingLabel: string;
  successLabel: string;
  retryLabel: string;
  disabled?: boolean;
  className?: string;
};

/** A compact, dependency-free paper-plane confirmation button. */
export default function FoldSend({ onSend, label, pendingLabel, successLabel, retryLabel, disabled = false, className = "" }: FoldSendProps) {
  const [stage, setStage] = useState<"ready" | "pending" | "success" | "error">("ready");
  const locked = useRef(false);
  const text = stage === "pending" ? pendingLabel : stage === "success" ? successLabel : stage === "error" ? retryLabel : label;

  async function send() {
    if (disabled || locked.current) return;
    locked.current = true;
    setStage("pending");
    try {
      await onSend();
      setStage("success");
      window.setTimeout(() => { setStage("ready"); locked.current = false; }, 1700);
    } catch {
      setStage("error");
      locked.current = false;
    }
  }

  return <button type="button" className={`fold-send ${className}`} data-state={stage} disabled={disabled} aria-busy={stage === "pending"} onClick={() => void send()}>
    <span className="fold-send__label">{text}</span>
    <span className="fold-send__icon" aria-hidden="true">{stage === "success" ? "✓" : stage === "error" ? "↻" : "➤"}</span>
  </button>;
}
