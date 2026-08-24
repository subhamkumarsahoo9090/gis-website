"use client";

import { useState, useEffect } from "react";
import { SupportPanel } from "./SupportPanel";
import { authService } from "@/services/auth.service";

export function Header() {
  const [searchValue, setSearchValue] = useState("");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSupport, setShowSupport] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Sample location data - you can replace with API call
  const sampleLocations = [
    { id: 1, name: "New Delhi", type: "City", lat: 28.6139, lng: 77.2090 },
    { id: 2, name: "Mumbai", type: "City", lat: 19.0760, lng: 72.8777 },
    { id: 3, name: "Bangalore", type: "City", lat: 12.9716, lng: 77.5946 },
    { id: 4, name: "India Gate", type: "Landmark", lat: 28.6129, lng: 77.2295 },
    { id: 5, name: "Gateway of India", type: "Landmark", lat: 18.9220, lng: 72.8347 },
    { id: 6, name: "Taj Mahal", type: "Landmark", lat: 27.1751, lng: 78.0421 },
    { id: 7, name: "Red Fort", type: "Landmark", lat: 28.6562, lng: 77.2410 },
    { id: 8, name: "Qutub Minar", type: "Landmark", lat: 28.5245, lng: 77.1855 },
    { id: 9, name: "Marine Drive", type: "Place", lat: 18.9432, lng: 72.8236 },
    { id: 10, name: "Cubbon Park", type: "Park", lat: 12.9762, lng: 77.5929 },
  ];

  useEffect(() => {
    if (searchValue.trim().length > 0) {
      const filtered = sampleLocations.filter(location =>
        location.name.toLowerCase().includes(searchValue.toLowerCase())
      );
      setSearchResults(filtered);
      setShowSearchDropdown(true);
    } else {
      setSearchResults([]);
      setShowSearchDropdown(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValue]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Searching for:", searchValue);
    setShowSearchDropdown(false);
    // Add your search logic here
  };

  const handleLocationSelect = (location: any) => {
    setSearchValue(location.name);
    setShowSearchDropdown(false);
    console.log("Selected location:", location);
    // Add logic to center map on selected location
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
      <header className="bg-[#534686] text-white px-6 py-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">TechCulture Map</h1>
          </div>
          
          <form onSubmit={handleSearch} className="relative" style={{ marginLeft: 200 }}>
            {/* <div className="flex items-center bg-white rounded-lg shadow-xl hover:shadow-2xl transition-shadow duration-300">
              <input
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                onFocus={() => searchValue.trim().length > 0 && setShowSearchDropdown(true)}
                placeholder="Search locations, landmarks..."
                className="px-5 py-2.5 rounded-l-lg text-gray-900 w-96 focus:outline-none focus:ring-2 focus:ring-purple-400 placeholder:text-gray-400"
              />
              <button
                type="submit"
                className="px-3 py-2.5 bg-white hover:bg-indigo-50 transition-all duration-200 border-l border-gray-200 group"
                title="Search"
              >
                <svg className="w-5 h-5 text-gray-600 group-hover:text-indigo-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
              <button
                type="button"
                className="px-3 py-2.5 bg-white hover:bg-red-50 transition-all duration-200 border-l border-gray-200 group"
                title="Clear"
                onClick={() => {
                  setSearchValue("");
                  setShowSearchDropdown(false);
                }}
              >
                <svg className="w-5 h-5 text-gray-600 group-hover:text-red-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <button
                type="button"
                className="px-3 py-2.5 bg-white hover:bg-purple-50 rounded-r-lg transition-all duration-200 border-l border-gray-200 group"
                title="Location"
              >
                <svg className="w-5 h-5 text-indigo-600 group-hover:text-purple-600 group-hover:scale-110 transition-all" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
              </button>
            </div> */}

            {showSearchDropdown && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-2xl border border-gray-200 max-h-96 overflow-y-auto z-[9999]">
                {searchResults.map((location) => (
                  <button
                    key={location.id}
                    type="button"
                    onClick={() => handleLocationSelect(location)}
                    className="w-full px-5 py-3 text-left hover:bg-purple-50 transition-colors flex items-center justify-between border-b border-gray-100 last:border-0"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="bg-purple-100 p-2 rounded-lg">
                        <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                        </svg>
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{location.name}</div>
                        <div className="text-sm text-gray-500">{location.type}</div>
                      </div>
                    </div>
                    <div className="text-xs text-gray-400 font-mono">
                      {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {showSearchDropdown && searchResults.length === 0 && searchValue.trim().length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-2xl border border-gray-200 p-4 z-[9999] text-center text-gray-500">
                No locations found for "{searchValue}"
              </div>
            )}
          </form>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Customer Support Icon */}
          <button
            className="relative p-2 rounded-lg hover:bg-purple-100 group transition"
            title="Customer Support"
            onClick={() => setShowSupport((v) => !v)}
          >
            <svg className="w-7 h-7 text-white group-hover:text-purple-700 transition" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12c0 4.41 3.59 8 8 8 1.85 0 3.55-.63 4.9-1.69l3.87 1.01a1 1 0 001.22-1.22l-1.01-3.87A7.963 7.963 0 0022 12c0-5.52-4.48-10-10-10zm-1 14h-2v-2h2v2zm0-4h-2V7h2v5z" />
            </svg>
          </button>
          <div className="text-right">
            <div className="text-sm font-medium">Welcome:</div>
            <div className="text-xs opacity-90">info@techculture.ai</div>
          </div>
          
          <button className="p-2.5 hover:bg-white/20 rounded-lg transition-all duration-200 backdrop-blur-sm hover:scale-105" title="Notifications">
            <div className="relative">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
              </svg>
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-semibold shadow-lg animate-pulse">3</span>
            </div>
          </button>
          
          <div className="relative">
            <button 
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="p-2.5 hover:bg-white/20 rounded-lg transition-all duration-200 backdrop-blur-sm hover:scale-105 border-2 border-white/30" 
              title="Profile"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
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
