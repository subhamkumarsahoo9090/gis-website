"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SupportPanel } from "./SupportPanel";
import { authService } from "@/services/auth.service";
import { useAuth } from "@/context/contextProvider";
import { searchLocations, type LocationHit } from "@/utils/geocodeArea";
import { loadView } from "@/lib/viewState";
import { showErrorToast } from "@/utils/toast";

export function Header({
  onToggleSidebar,
  sidebarOpen = false,
}: {
  onToggleSidebar?: () => void;
  sidebarOpen?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { setMapFocus, showMapHome, infoMode, setInfoMode } = useAuth();
  const [searchValue, setSearchValue] = useState("");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [searchResults, setSearchResults] = useState<LocationHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const skipLookup = useRef(false);
  const searchRef = useRef<HTMLFormElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const queryReady = searchValue.trim().length >= 2;

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const apply = () => {
      document.documentElement.style.setProperty("--app-header-h", `${el.offsetHeight}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const query = searchValue.trim();
    if (skipLookup.current) {
      skipLookup.current = false;
      return;
    }
    if (query.length < 2) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const places = await searchLocations(query);
        if (cancelled) return;
        setSearchResults(places);
        setShowSearchDropdown(true);
      } catch {
        if (!cancelled) setSearchResults([]);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchValue]);

  useEffect(() => {
    if (!showSearchDropdown) return;
    const close = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) setShowSearchDropdown(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowSearchDropdown(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [showSearchDropdown]);

  const pointTo = (place: LocationHit) => {
    skipLookup.current = true;
    setSearchValue(place.name);
    setShowSearchDropdown(false);
    const [[south, west], [north, east]] = place.bounds;
    setMapFocus({
      id: `search:${place.id}`,
      label: place.name,
      bounds: place.bounds,
      geojson: null,
      showBoundary: false,
      point: [(south + north) / 2, (west + east) / 2],
      ephemeral: true,
      requestedAt: Date.now(),
    });
    if (pathname !== "/") router.push("/");
  };

  const resetSearch = () => {
    skipLookup.current = true;
    setSearchValue("");
    setSearchResults([]);
    setShowSearchDropdown(false);
    const saved = loadView();
    const filter = saved.mapFocus;
    const hasFilter = (saved.treeSelected?.length ?? 0) > 0 && filter && !String(filter.id).startsWith("search:");
    if (hasFilter) {
      setMapFocus({
        id: filter.id,
        label: filter.label,
        bounds: filter.bounds,
        geojson: filter.geojson ?? null,
        showBoundary: filter.showBoundary,
        requestedAt: Date.now(),
      });
      return;
    }
    showMapHome();
  };

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    const query = searchValue.trim();
    if (query.length < 2 || searching) return;
    setSearching(true);
    try {
      const places = searchResults.length ? searchResults : await searchLocations(query);
      if (!places.length) {
        showErrorToast(`Couldn't find "${query}"`);
        setShowSearchDropdown(false);
        return;
      }
      pointTo(places[0]);
    } catch {
      showErrorToast("Location search is unavailable. Please try again.");
    } finally {
      setSearching(false);
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    try {
      await authService.logout();
      localStorage.removeItem('token');
      document.cookie = 'tc_logged_in=; path=/; max-age=0';
      window.location.href = '/login';
    } catch (error) {
      console.error('Logout failed:', error);
      // Still redirect to login even if logout API fails
      localStorage.removeItem('token');
      document.cookie = 'tc_logged_in=; path=/; max-age=0';
      window.location.href = '/login';
    }
  };

  return (
    <>
      <header ref={headerRef} className="app-header bg-[#534686] text-white px-4 h-12 shadow-md">
        <div className="app-header-bar grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex items-center space-x-2">
            {onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                className="lg:hidden -ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-[6px] hover:bg-white/15"
                aria-label={sidebarOpen ? "Close layers" : "Open layers"}
                aria-expanded={sidebarOpen}
              >
                {sidebarOpen ? (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                )}
              </button>
            )}
            <div className="bg-white/20 p-1 rounded-[6px] backdrop-blur-sm">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
            </div>
            <h1 className="app-header-title text-base font-bold tracking-tight leading-none">Survey Map</h1>
          </div>

          <form ref={searchRef} onSubmit={handleSearch} className="app-header-search mx-auto flex w-full max-w-lg items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <div className="flex h-8 items-center overflow-hidden rounded-[6px] bg-white shadow-sm">
                <input
                  type="text"
                  value={searchValue}
                  onChange={(event) => {
                    const next = event.target.value;
                    setSearchValue(next);
                    if (next.trim().length < 2) {
                      setSearchResults([]);
                      setShowSearchDropdown(false);
                    }
                  }}
                  onFocus={() => {
                    if (queryReady && searchResults.length > 0) setShowSearchDropdown(true);
                  }}
                  placeholder="Enter a location"
                  className="h-full min-w-0 flex-1 bg-transparent px-4 text-sm text-gray-900 outline-none placeholder:text-gray-400"
                  aria-label="Enter a location"
                />
                <button
                  type="submit"
                  disabled={searching}
                  className="grid h-8 w-9 shrink-0 place-items-center text-gray-500 hover:text-[#534686] disabled:opacity-50"
                  title="Search"
                  aria-label="Search location"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
              </div>

              {queryReady && showSearchDropdown && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-[9999] mt-1.5 max-h-72 overflow-y-auto rounded-[6px] border border-[#e6e8ee] bg-white shadow-xl">
                  {searchResults.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => pointTo(place)}
                      className="flex w-full items-center gap-2 border-b border-[#f1f2f4] px-3 py-2 text-left last:border-0 hover:bg-[#f6f7f9]"
                    >
                      <svg className="h-4 w-4 shrink-0 text-red-600" viewBox="0 0 24 32" aria-hidden="true">
                        <path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 20 12 20s12-11 12-20C24 5.4 18.6 0 12 0z" fill="currentColor" />
                        <circle cx="12" cy="12" r="4.5" fill="#fff" />
                      </svg>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-gray-900">{place.name}</span>
                        {place.detail && <span className="block truncate text-[11px] text-gray-500">{place.detail}</span>}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {searchValue && (
              <button
                type="button"
                onClick={resetSearch}
                className="h-8 shrink-0 rounded-[6px] border border-white/40 bg-white/10 px-3 text-[12px] font-medium text-white hover:bg-white/20"
                title="Reset"
                aria-label="Reset search"
              >
                Reset
              </button>
            )}
          </form>
        
        <div className="app-header-actions flex items-center space-x-3">
          {pathname === "/" && (
            <button
              type="button"
              onClick={() => setInfoMode((on) => !on)}
              aria-pressed={infoMode}
              title={infoMode ? "Info on — click a map item to open its details" : "Info — click a map item to open its details"}
              aria-label={infoMode ? "Turn off map item details" : "Turn on map item details"}
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-[6px] transition ${
                infoMode ? "bg-white text-[#534686]" : "text-white hover:bg-white/15"
              }`}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" d="M12 16v-4" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8h.01" />
              </svg>
            </button>
          )}
          {/* Customer Support Icon */}
          <button
            className={`relative rounded-[6px] p-1.5 transition ${showSupport ? "bg-white/20" : "hover:bg-white/15"}`}
            title="Customer Support"
            aria-expanded={showSupport}
            aria-label="Customer Support"
            onClick={() => {
              setShowSearchDropdown(false);
              setShowSupport((v) => !v);
            }}
          >
            <svg className="h-4 w-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M7 16l-3 3V6a2 2 0 012-2h12a2 2 0 012 2v8a2 2 0 01-2 2H7z" />
            </svg>
          </button>
          <div className="app-header-welcome text-right leading-none">
            <div className="text-xs font-medium leading-tight">Welcome:</div>
            <div className="text-[11px] opacity-90 leading-tight">Survey Admin</div>
          </div>
          
          <button className="p-1.5 hover:bg-white/20 rounded-[6px] transition-colors duration-200" title="Notifications">
            <div className="relative">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
              </svg>
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-semibold">3</span>
            </div>
          </button>
          
          <div className="relative">
            <button 
              onClick={() => {
                setShowSearchDropdown(false);
                setIsProfileOpen(!isProfileOpen);
              }}
              className="p-1.5 hover:bg-white/20 rounded-[6px] transition-colors duration-200 border border-white/40" 
              title="Profile"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
            </button>
            
            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-2xl py-2 z-[9999] border border-gray-200">
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    console.log("Update profile");
                  }}
                  className="w-full px-4 py-2.5 text-left text-gray-700 hover:bg-purple-50 transition-colors flex items-center space-x-2"
                >
                  <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="font-medium">Profile Update</span>
                </button>
                
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    console.log("View logs");
                  }}
                  className="w-full px-4 py-2.5 text-left text-gray-700 hover:bg-purple-50 transition-colors flex items-center space-x-2"
                >
                  <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="font-medium">Logs</span>
                </button>
                
                <div className="border-t border-gray-200 my-1"></div>
                
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    handleLogout();
                  }}
                  className="w-full px-4 py-2.5 text-left text-red-600 hover:bg-red-50 transition-colors flex items-center space-x-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  <span className="font-medium">Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
    {/* Support Panel */}
    {showSupport && <SupportPanel onClose={() => setShowSupport(false)} />}

    {/* Logout Confirmation Modal */}
    {showLogoutConfirm && (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[10000] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-200">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-4">
              <svg className="h-8 w-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Confirm Logout</h3>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to log out of your account? You'll need to sign in again to access the system.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowLogoutConfirm(false);
                  confirmLogout();
                }}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
