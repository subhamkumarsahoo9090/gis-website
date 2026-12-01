"use client";

import { FormEvent, useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

const fieldClass =
  "w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] outline-none placeholder:text-gray-400 hover:border-[#c9c4f0] focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10 transition-all";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-gray-500">
        <span className="h-3 w-0.5 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
        {label}
      </span>
      {children}
    </label>
  );
}

export function SupportPanel({ onClose }: { onClose: () => void }) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
  };

  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Customer Support"
      className="support-panel fixed bottom-6 right-6 z-[9999] w-[360px] max-w-[calc(100vw-24px)] overflow-hidden rounded-[8px] border border-[#e6e8ee] bg-white shadow-2xl outline-none"
    >
      <style>{`
        @keyframes support-panel-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .support-panel { animation: support-panel-in 0.2s ease-out; }
      `}</style>
      <div className="h-1 bg-gradient-to-r from-[#6B5FCF] via-indigo-500 to-sky-400" />
      <div className="flex items-start justify-between gap-3 border-b border-[#eef0f3] bg-gradient-to-b from-[#f5f3ff] to-white px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[6px] bg-[#6B5FCF]/10 text-[#6B5FCF]">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M7 16l-3 3V6a2 2 0 012-2h12a2 2 0 012 2v8a2 2 0 01-2 2H7z" />
              </svg>
            </span>
            <h2 className="text-sm font-semibold text-gray-900">Customer Support</h2>
          </div>
          <p className="mt-1 text-xs text-gray-500">Tell us what you need. We will reply on your email.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-[6px] p-1.5 text-gray-500 transition-all duration-200 hover:rotate-90 hover:bg-white hover:text-gray-800 hover:shadow-sm"
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>

      <form className="space-y-3 px-4 py-4" onSubmit={onSubmit}>
        <Field label="Name">
          <input type="text" name="name" required autoComplete="name" placeholder="Your name" className={fieldClass} />
        </Field>
        <Field label="Email">
          <input type="email" name="email" required autoComplete="email" placeholder="you@email.com" className={fieldClass} />
        </Field>
        <Field label="Message">
          <textarea
            name="message"
            required
            rows={4}
            placeholder="Type your message"
            className={`${fieldClass} h-auto min-h-[96px] resize-none py-2 leading-5`}
          />
        </Field>
        <div className="flex items-center justify-between gap-3 border-t border-[#eef0f3] pt-3">
          <p className="text-[11px] leading-4 text-gray-400">Our support team will get back to you soon.</p>
          <button
            type="submit"
            className="h-9 shrink-0 rounded-[6px] bg-gradient-to-r from-[#6B5FCF] to-indigo-500 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition-all hover:from-[#5a4fbf] hover:to-indigo-600"
          >
            Send
          </button>
        </div>
      </form>
    </aside>
  );
}
