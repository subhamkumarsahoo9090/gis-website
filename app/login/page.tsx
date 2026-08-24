"use client";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import gisImage from "@/public/gis.png";
import { authService } from "@/services/auth.service";
import { getErrorMessage } from "@/utils/errorHandler";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [coords, setCoords] = useState({ lat: "40.7128", lng: "-74.0060" });

  // Simulate shifting coordinates for a high-tech feel
  useEffect(() => {
    const interval = setInterval(() => {
      setCoords({
        lat: (40.7128 + (Math.random() - 0.5) * 0.01).toFixed(4),
        lng: (-74.0060 + (Math.random() - 0.5) * 0.01).toFixed(4),
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await authService.login({ email, password });
      localStorage.setItem('token', response.data.token);
      document.cookie = `tc_logged_in=true; path=/; max-age=86400`;
      window.location.href = "/";
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-[#050b18] font-sans">
      {/* ...existing background and overlays... */}
      <div className="absolute inset-0 opacity-20">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <filter id="noise">
            <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="3" stitchTiles="stitch" />
            <feDisplacementMap in="SourceGraphic" scale="20" />
          </filter>
          <rect width="100%" height="100%" fill="transparent" filter="url(#noise)" />
          {[...Array(12)].map((_, i) => (
            <circle
              key={i}
              cx="50%"
              cy="50%"
              r={`${10 + i * 8}%`}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="0.5"
              strokeDasharray="5 10"
              className="animate-[pulse_4s_ease-in-out_infinite]"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
          ))}
        </svg>
      </div>
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/20 blur-[120px] rounded-full"></div>
      <div className="absolute inset-0 pointer-events-none" 
           style={{ 
             backgroundImage: `linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), 
                               linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)`,
             backgroundSize: '40px 40px' 
           }}>
      </div>

      {/* Flex container for login card and image */}
      <div className="relative z-10 w-full max-w-4xl flex flex-col md:flex-row items-center justify-center gap-8 px-4">
        {/* Image Section - now first */}
        {/* <div className="w-full md:w-1/2 flex items-center justify-center mt-8 md:mt-0">
          <Image
            src={gisImage}
            alt="GIS Map"
            className="rounded-3xl shadow-2xl border border-white/10 bg-white/5"
            height={420}
            priority
          />
        </div> */}
        {/* Login Card */}
        <div className="w-full md:w-1/2 max-w-md">
          <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/10 rounded-[2.5rem] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] p-8 md:p-12 transition-all hover:border-blue-500/30">
            {/* Logo Section */}
            <div className="text-center mb-12">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-2xl shadow-blue-500/20 mb-6 group transition-transform hover:scale-105">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h1 className="text-4xl font-black text-white tracking-tighter mb-2 italic">
                TECH<span className="text-blue-500 not-italic">CULTURE</span>
              </h1>
              <div className="h-1 w-12 bg-blue-500 mx-auto rounded-full mb-4"></div>
              <p className="text-slate-400 text-sm font-medium uppercase tracking-[0.2em]">Map Systems Portal</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Identity</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@system.ai"
                  className="w-full bg-slate-900/50 border border-white/5 rounded-2xl px-5 py-4 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:bg-slate-900 transition-all"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between px-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Passkey</label>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900/50 border border-white/5 rounded-2xl px-5 py-4 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:bg-slate-900 transition-all"
                />
              </div>
              {error && (
                <div className="text-red-500 text-sm text-center">
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full relative overflow-hidden bg-white text-black py-4 rounded-2xl font-black uppercase tracking-widest text-xs shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-white/20 active:scale-95 transition-all mt-4"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-black" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Syncing...
                  </span>
                ) : "Enter Terminal"}
              </button>
            </form>
            <div className="mt-8 pt-6 border-t border-white/5 flex justify-between items-center text-[9px] font-mono text-slate-500">
              <span className="flex items-center gap-1">
                <span className="w-1 h-1 bg-blue-500 rounded-full"></span>
                SSL SECURE
              </span>
              <span>EST. 2024</span>
              <span className="hover:text-blue-400 cursor-pointer transition-colors">HELP_DESK</span>
            </div>
          </div>
        </div>
      </div>
      {/* Scanning Line */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent animate-[scan_10s_linear_infinite] pointer-events-none"></div>
      <style>{`
        @keyframes scan {
          0% { transform: translateY(-100vh); }
          100% { transform: translateY(100vh); }
        }
        input::placeholder {
          letter-spacing: 0;
        }
      `}</style>
    </div>
  );
};

export default LoginPage;
