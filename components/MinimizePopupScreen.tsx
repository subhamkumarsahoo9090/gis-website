"use client";

import React, { useState, useRef, useEffect, ReactNode, MouseEvent } from 'react';
import { Minus, X, MessageSquare, GripHorizontal } from 'lucide-react';

interface FloatingPopupProps {
  title?: string;
  children?: ReactNode;
  isOpen?: boolean;
  onClose?: () => void;
}

const FloatingPopup = ({ 
  title = "Chat Support", 
  children, 
  isOpen = true, 
  onClose = () => {} 
}: FloatingPopupProps) => {
  const [isMinimized, setIsMinimized] = useState(false);
  // Default position: bottom right
  const [position, setPosition] = useState({ x: -40, y: -40 }); 
  const [isDragging, setIsDragging] = useState(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const popupRef = useRef<HTMLDivElement>(null);

  // Center popup on open and on resize
  useEffect(() => {
    const centerPopup = () => {
      // Estimate popup size (min 320px, max 90vw/70vh)
      const width = Math.min(Math.max(window.innerWidth * 0.5, 320), window.innerWidth * 0.9);
      const height = Math.min(Math.max(window.innerHeight * 0.5, 300), window.innerHeight * 0.7);
      setPosition({
        x: Math.max(10, (window.innerWidth - width) / 2),
        y: Math.max(10, (window.innerHeight - height) / 2)
      });
    };
    if (isOpen && !isMinimized) {
      centerPopup();
    }
    window.addEventListener('resize', centerPopup);
    return () => window.removeEventListener('resize', centerPopup);
  }, [isOpen, isMinimized]);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    // Only drag from the header/grip, not buttons
    if ((e.target as HTMLElement).closest('button')) return;
    
    setIsDragging(true);
    dragStartPos.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: globalThis.MouseEvent) => {
      if (!isDragging) return;

      let newX = e.clientX - dragStartPos.current.x;
      let newY = e.clientY - dragStartPos.current.y;

      // Basic bounds checking
      const maxX = window.innerWidth - (isMinimized ? 150 : 380);
      const maxY = window.innerHeight - (isMinimized ? 60 : 500);
      
      newX = Math.max(10, Math.min(newX, maxX));
      newY = Math.max(10, Math.min(newY, maxY));

      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isMinimized]);

  if (!isOpen) return null;

  const style: React.CSSProperties = {
    left: `${position.x}px`,
    top: `${position.y}px`,
    position: 'fixed',
    zIndex: 1100,
    touchAction: 'none' // Prevents scrolling while dragging on mobile
  };

  // Minimized "Dock" View
  if (isMinimized) {
    return (
      <div 
        style={style}
        onMouseDown={handleMouseDown}
        className={`flex items-center gap-3 bg-blue-600 text-white px-4 py-3 rounded-full shadow-2xl transition-transform ${isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab'} select-none`}
      >
        <button
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-3"
          aria-label="Restore popup"
        >
          <div className="bg-white/20 p-1.5 rounded-full">
            <MessageSquare size={18} />
          </div>
          <span className="font-medium pr-1 whitespace-nowrap">{title}</span>
        </button>
      </div>
    );
  }

  // Full Popup View
  return (
    <div
      ref={popupRef}
      style={style}
      className={`w-auto min-w-[320px] max-w-[90vw] flex flex-col transition-shadow ${isDragging ? 'shadow-2xl ring-2 ring-blue-400/50' : 'shadow-xl'}`}
    >
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header - Drag Handle */}
        <div
          onMouseDown={handleMouseDown}
          className={`bg-blue-600 px-4 py-3 flex items-center justify-between text-white select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          <div className="flex items-center gap-2">
            <GripHorizontal size={16} className="text-white/50" />
            <h3 className="font-semibold text-sm tracking-wide">{title}</h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMinimized(true)}
              className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
              title="Minimize"
              aria-label="Minimize popup"
            >
              <Minus size={18} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-red-500 rounded-lg transition-colors"
              title="Close"
              aria-label="Close popup"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50 min-h-[300px] max-h-[70vh]">
          {children || (
            <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 space-y-2 py-10">
              <div className="bg-gray-100 p-4 rounded-full text-gray-400">
                 <MessageSquare size={32} />
              </div>
              <p className="text-sm font-medium">Chat is ready</p>
              <p className="text-xs">Drag the header to move this window.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FloatingPopup;