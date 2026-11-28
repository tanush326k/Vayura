"use client";

import { useEffect, useRef } from "react";
import { Shield } from "lucide-react";

export interface HouseholdConsentModalProps {
  open: boolean;
  submitting?: boolean;
  onAllow: () => void;
  onClose: () => void;
}

export default function HouseholdConsentModal({
  open,
  submitting = false,
  onAllow,
  onClose,
}: HouseholdConsentModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      if (!wasOpenRef.current) {
        wasOpenRef.current = true;
        const active = typeof document !== "undefined" ? document.activeElement : null;
        previousFocusRef.current =
          active &&
          typeof (active as HTMLElement).focus === "function" &&
          active !== document.body
            ? (active as HTMLElement)
            : null;
        dialogRef.current?.focus({ preventScroll: true });
      }
      return;
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const opener = previousFocusRef.current;
      previousFocusRef.current = null;
      const isDisabled = Boolean(
        opener && "disabled" in opener && (opener as HTMLButtonElement).disabled
      );
      if (opener && opener.isConnected && !isDisabled && typeof opener.focus === "function") {
        opener.focus();
      }
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || submitting) return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="household-consent-title"
      aria-describedby="household-consent-description"
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 focus:outline-none"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
        onClick={() => {
          if (!submitting) onClose();
        }}
      />
      <div className="relative surface-matte-dark rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl animate-fade-up">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#146E5A]/35 border border-[#7CE0C3]/35 flex items-center justify-center shrink-0">
            <Shield aria-hidden="true" className="w-5 h-5 text-[#7CE0C3]" />
          </div>
          <div>
            <h2 id="household-consent-title" className="text-base font-bold text-[#F3EFE6]">
              Household Context Consent
            </h2>
            <p className="text-xs text-[#829D94]">Ephemeral Gemini Planning</p>
          </div>
        </div>
        <p
          id="household-consent-description"
          className="text-sm text-[#B6CBC3] leading-relaxed mb-6"
        >
          To personalize your plan, Vayura sends only non-identifying setup preferences (home
          layout, purifier status, cooking type, ventilation hours, and modeled outdoor conditions)
          to Gemini. Nothing is saved on our servers.
        </p>
        <div className="flex gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={onAllow}
            className="btn-tactile flex-1 rounded-xl bg-[#146E5A] hover:bg-[#19846C] border border-[#7CE0C3]/35 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting ? "Verifying…" : "Allow & Generate"}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="btn-tactile flex-1 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#F3EFE6] disabled:opacity-50"
          >
            Not Now
          </button>
        </div>
      </div>
    </div>
  );
}
