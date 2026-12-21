import { useState } from "react";

export type CopyStatus = "idle" | "copied" | "failed";

export const useCopyToClipboard = (text: string) => {
  const [status, setStatus] = useState<CopyStatus>("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  return { status, copy };
};
