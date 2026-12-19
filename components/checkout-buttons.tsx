"use client";

import type { CheckoutChannel } from "@/lib/sizes";

const CHANNEL_ORDER = ["whatsapp", "shopee", "tokopedia", "tiktokshop"];

function ordered(channels: CheckoutChannel[]): CheckoutChannel[] {
  return [...channels].sort(
    (a, b) => CHANNEL_ORDER.indexOf(a.id as never) - CHANNEL_ORDER.indexOf(b.id as never),
  );
}

function ChannelAnchor({
  channel,
  className,
  children,
}: {
  channel: CheckoutChannel;
  className: string;
  children: React.ReactNode;
}) {
  const external = channel.url.startsWith("http");
  return (
    <a
      href={channel.url}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={className}
    >
      {children}
    </a>
  );
}

const linkCls =
  "rounded-lg border border-obsidian bg-bone px-3 py-2 text-center text-xs font-bold text-obsidian transition-colors hover:bg-obsidian hover:text-bone focus-visible:outline-lime";

/** Compact 4-button grid used inside chat bubbles. */
export function ChatCheckoutButtons({ channels }: { channels: CheckoutChannel[] }) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      {ordered(channels).map((c) => (
        <ChannelAnchor key={c.id} channel={c} className={linkCls}>
          {c.label}
        </ChannelAnchor>
      ))}
    </div>
  );
}

/**
 * Product-page checkout block: primary WhatsApp CTA + row of marketplace
 * buttons. Everything disables when `disabled` is true.
 */
export function ProductCheckoutButtons({
  channels,
  disabled,
  primaryLabel,
  hint,
  onDark = false,
}: {
  channels: CheckoutChannel[];
  disabled: boolean;
  primaryLabel: string;
  hint?: string;
  /** Lime primary CTA for dark (obsidian) backgrounds. */
  onDark?: boolean;
}) {
  const wa = channels.find((c) => c.id === "whatsapp");
  const marketplaces = channels.filter((c) => c.id !== "whatsapp");
  const disabledCls = onDark
    ? "w-full cursor-not-allowed rounded-lg border border-bone/30 bg-bone/10 px-6 py-3.5 text-sm font-bold text-bone/50"
    : "w-full cursor-not-allowed rounded-lg border border-obsidian/30 bg-taupe/30 px-6 py-3.5 text-sm font-bold text-obsidian/50";
  const primaryCls = onDark
    ? "block w-full rounded-lg bg-lime px-6 py-3.5 text-center text-sm font-bold text-obsidian transition-colors hover:bg-bone focus-visible:outline-lime"
    : "block w-full rounded-lg bg-obsidian px-6 py-3.5 text-center text-sm font-bold text-bone transition-colors hover:bg-olive focus-visible:outline-lime";

  return (
    <div>
      {disabled ? (
        <button type="button" disabled className={disabledCls}>
          {primaryLabel}
        </button>
      ) : wa ? (
        <ChannelAnchor channel={wa} className={primaryCls}>
          {primaryLabel}
        </ChannelAnchor>
      ) : null}

      <div className="mt-2 grid grid-cols-3 gap-2 max-[400px]:grid-cols-2">
        {marketplaces.map((c) =>
          disabled ? (
            <button key={c.id} type="button" disabled className={`${linkCls} opacity-50`}>
              {c.label}
            </button>
          ) : (
            <ChannelAnchor key={c.id} channel={c} className={linkCls}>
              {c.label}
            </ChannelAnchor>
          ),
        )}
      </div>

      {disabled && hint && (
        <p className={`mt-2 text-xs ${onDark ? "text-bone/60" : "text-obsidian/60"}`}>
          {hint}
        </p>
      )}
    </div>
  );
}
