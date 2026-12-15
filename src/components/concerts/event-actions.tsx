"use client";

import { CalendarPlus, Check, ExternalLink, Share2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

type Props = {
  ticketUrl: string | null; // null = no purchasable tickets (demo / cancelled / ended)
  ticketLabel: string;
  icsHref: string;
  googleHref: string;
  shareTitle: string;
  shareText: string;
};

export function EventActions({
  ticketUrl,
  ticketLabel,
  icsHref,
  googleHref,
  shareTitle,
  shareText,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [calOpen, setCalOpen] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, text: shareText, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // user dismissed the share sheet
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      {ticketUrl ? (
        <Button asChild variant="neon" size="lg">
          {/* Always the OFFICIAL seller — we never sell tickets ourselves */}
          <a href={ticketUrl} target="_blank" rel="noopener noreferrer nofollow">
            {ticketLabel} <ExternalLink aria-hidden />
            <span className="sr-only">(opens the official ticket seller in a new tab)</span>
          </a>
        </Button>
      ) : (
        <Button variant="neon" size="lg" disabled>
          {ticketLabel}
        </Button>
      )}

      <div className="relative">
        <Button
          variant="outline"
          size="lg"
          aria-expanded={calOpen}
          aria-controls="add-to-calendar"
          onClick={() => setCalOpen((o) => !o)}
        >
          <CalendarPlus aria-hidden /> Add to calendar
        </Button>
        {calOpen && (
          <div
            id="add-to-calendar"
            className="absolute top-full left-0 z-30 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-card shadow-xl"
          >
            <a
              href={googleHref}
              target="_blank"
              rel="noopener noreferrer"
              className="block px-4 py-3 text-sm hover:bg-secondary"
            >
              Google Calendar
            </a>
            <a href={icsHref} download className="block px-4 py-3 text-sm hover:bg-secondary">
              Apple / Outlook (.ics)
            </a>
          </div>
        )}
      </div>

      <Button variant="outline" size="lg" onClick={share}>
        {copied ? <Check aria-hidden /> : <Share2 aria-hidden />} {copied ? "Link copied" : "Share"}
      </Button>
    </div>
  );
}
