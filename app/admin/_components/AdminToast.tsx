"use client";

type AdminToastProps = {
  message: string;
  tone?: "success" | "error" | "info";
  onDismiss: () => void;
};

const styles = {
  success: {
    border: "border-green-200",
    icon: "bg-green-100 text-green-700",
    text: "text-green-700",
    symbol: "✓",
  },
  error: {
    border: "border-red-200",
    icon: "bg-red-100 text-red-700",
    text: "text-red-700",
    symbol: "!",
  },
  info: {
    border: "border-[#e9dfc9]",
    icon: "bg-[#f7f2e8] text-[#76591f]",
    text: "text-[#76591f]",
    symbol: "i",
  },
};

export default function AdminToast({
  message,
  tone = "info",
  onDismiss,
}: AdminToastProps) {
  if (!message) return null;

  const style = styles[tone];

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      className={`fixed right-4 top-20 z-[70] flex w-[calc(100%-2rem)] max-w-md items-start gap-3 rounded-xl border bg-white p-4 text-sm shadow-2xl lg:right-6 lg:top-6 ${style.border} ${style.text}`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold ${style.icon}`}
      >
        {style.symbol}
      </span>
      <p className="flex-1 pt-1.5 font-medium">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="rounded-full px-2 py-1 text-lg leading-none hover:bg-gray-50"
      >
        ×
      </button>
    </div>
  );
}
