import { ZELLE_PHONE } from "@/app/constants";
import { CopyStatus } from "@/app/hooks/useCopyToClipboard";

const BUTTON_LABELS: Record<CopyStatus, string> = {
  idle: "Copy Zelle number",
  copied: "Number copied!",
  failed: "Couldn't copy - use the number above",
};

const HINTS: Record<CopyStatus, string> = {
  idle: "Tap to copy the number, then paste it into Zelle in your banking app.",
  copied: "Now paste it into Zelle in your banking app.",
  failed: "Type the number above into Zelle in your banking app.",
};

export const ZelleCopyButtonUI = ({
  status,
  onCopy,
}: {
  status: CopyStatus;
  onCopy: () => void;
}) => (
  <div className="mb-4">
    <p className="mb-2">
      Pay with Zelle to <span className="font-semibold text-gold">{ZELLE_PHONE}</span>:
    </p>
    <button
      type="button"
      onClick={onCopy}
      className="inline-block bg-gold text-black font-semibold px-6 py-3 rounded hover:bg-white transition-colors"
    >
      {BUTTON_LABELS[status]}
    </button>
    <p className="text-sm mt-2">{HINTS[status]}</p>
    <p className="text-sm">
      Then email or text me so I can match the payment to your reservation.
    </p>
  </div>
);
