"use client";

import { ZELLE_PHONE_DIGITS } from "@/app/constants";
import { useCopyToClipboard } from "@/app/hooks/useCopyToClipboard";
import { ZelleCopyButtonUI } from "./ZelleCopyButtonUI";

export const ZelleCopyButton = () => {
  const { status, copy } = useCopyToClipboard(ZELLE_PHONE_DIGITS);

  return <ZelleCopyButtonUI status={status} onCopy={copy} />;
};
