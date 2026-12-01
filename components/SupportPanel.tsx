"use client";

export function SupportPanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="support-panel fixed bottom-6 right-6 z-[9999] w-96 max-w-full bg-white rounded-2xl shadow-2xl border border-purple-200 animate-fade-in">
      <div className="flex items-center justify-between px-6 py-4 border-b border-purple-100 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-t-2xl">
        <div className="flex items-center gap-2">
          <svg className="w-7 h-7 text-purple-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12c0 4.41 3.59 8 8 8 1.85 0 3.55-.63 4.9-1.69l3.87 1.01a1 1 0 001.22-1.22l-1.01-3.87A7.963 7.963 0 0022 12c0-5.52-4.48-10-10-10zm-1 14h-2v-2h2v2zm0-4h-2V7h2v5z" />
          </svg>
          <span className="font-bold text-lg text-purple-700">Customer Support</span>
        </div>
        <button onClick={onClose} className="p-2 rounded hover:bg-purple-100 transition">
          <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="px-6 py-4 space-y-4">
        <div className="text-gray-700 text-base">
          <p>How can we help you today?</p>
        </div>
        <form className="space-y-3">
          <input type="text" placeholder="Your Name" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-400" />
          <input type="email" placeholder="Your Email" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-400" />
          <textarea placeholder="Type your message..." className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-400 min-h-[80px]"></textarea>
          <button type="submit" className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg">Send Message</button>
        </form>
        <div className="text-xs text-gray-400 pt-2">Our support team will get back to you soon.</div>
      </div>
    </div>
  );
}
