"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type ProfileEditModalProps = {
  children: ReactNode;
  closeDisabled: boolean;
  onClose: () => void;
};

export default function ProfileEditModal({
  children,
  closeDisabled,
  onClose,
}: ProfileEditModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !closeDisabled) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeDisabled, onClose]);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close profile editor"
        disabled={closeDisabled}
        onClick={onClose}
        className="absolute inset-0 disabled:cursor-not-allowed"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-edit-title"
        className="relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#111114] shadow-2xl sm:rounded-3xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
          <h2
            id="profile-edit-title"
            className="text-base font-semibold text-white"
          >
            Edit profile
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            disabled={closeDisabled}
            aria-label="Close profile editor"
            className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-400 transition hover:bg-white/[0.08] hover:text-white disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
          {children}
        </div>
      </section>
    </div>,
    document.body,
  );
}
