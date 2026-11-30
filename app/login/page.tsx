"use client";

import React, { useState } from "react";
import { authService } from "@/services/auth.service";
import { getErrorMessage } from "@/utils/errorHandler";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await authService.login({ email, password });
      localStorage.setItem("token", response.data.token);
      document.cookie = `tc_logged_in=true; path=/; max-age=86400`;
      window.location.href = "/";
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f4f5f8] font-sans text-gray-900">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(83,70,134,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(83,70,134,0.05) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <div className="pointer-events-none absolute -left-24 top-16 h-56 w-56 rounded-full bg-[#6B5FCF]/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-10 h-64 w-64 rounded-full bg-sky-200/40 blur-3xl" />

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[400px] overflow-hidden rounded-[8px] border border-[#e6e8ee] bg-white shadow-[0_18px_40px_-24px_rgba(83,70,134,0.45)]">
          <div className="h-1 bg-gradient-to-r from-[#6B5FCF] via-indigo-500 to-sky-400" />
          <div className="px-6 py-7">
            <div className="mb-6 flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-[8px] bg-gradient-to-br from-[#6B5FCF] to-indigo-500 text-white shadow-sm">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-semibold leading-tight text-gray-900">Survey Map</h2>
                <p className="mt-0.5 text-[13px] text-gray-500">Sign in to the map portal</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-[12px] font-medium text-gray-600">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="h-10 w-full rounded-[6px] border border-[#e6e8ee] bg-white px-3 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 hover:border-[#c9c4f0] focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-[12px] font-medium text-gray-600">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-10 w-full rounded-[6px] border border-[#e6e8ee] bg-white px-3 pr-16 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 hover:border-[#c9c4f0] focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((open) => !open)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[6px] px-2 py-1 text-[11px] font-semibold text-[#6B5FCF] hover:bg-[#f5f3ff]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-[6px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-600">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex h-10 w-full items-center justify-center rounded-[6px] bg-gradient-to-r from-[#6B5FCF] to-indigo-500 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition-all hover:from-[#5a4fbf] hover:to-indigo-600 disabled:opacity-60"
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </div>
          <div className="border-t border-[#eef0f3] bg-[#f7f6fe] px-6 py-3 text-center text-[12px] text-gray-500">
            Field survey portal for network assets
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
