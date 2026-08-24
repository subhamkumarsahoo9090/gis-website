import React, { useState, useMemo, useRef, useEffect } from "react";
import { 
  Tag, 
  Plus, 
  X, 
  XCircle, 
  Check, 
  ChevronsUpDown,
  Search,
  AlertCircle
} from "lucide-react";

// Types
export interface BlockCodeOption {
  _id: string;
  code: string;
  name?: string;
  [key: string]: any;
}

interface BlockCodesMultiSelectProps {
  label?: string;
  placeholder?: string;
  options: BlockCodeOption[];
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  maxSelections?: number;
  showCount?: boolean;
  variant?: "default" | "compact" | "pills";
}

const BlockCodesMultiSelect: React.FC<BlockCodesMultiSelectProps> = ({
  label = "Block Codes",
  placeholder = "Select block codes...",
  options,
  value,
  onChange,
  error,
  required = false,
  disabled = false,
  maxSelections,
  showCount = true,
  variant = "default"
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownPosition, setDropdownPosition] = useState<'below' | 'above'>('below');
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Filter options based on search query
  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    
    return options.filter(option =>
      option.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (option.name && option.name.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [options, searchQuery]);

  // Get selected options data
  const selectedOptions = useMemo(() => {
    return options.filter(option => value.includes(option._id));
  }, [options, value]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Calculate dropdown position
  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      
      setDropdownPosition(spaceBelow < 300 && spaceAbove > spaceBelow ? 'above' : 'below');
    }
  }, [isOpen]);

  // Handle selection
  const handleSelect = (blockId: string) => {
    if (disabled) return;
    
    if (maxSelections && value.length >= maxSelections && !value.includes(blockId)) {
      return;
    }

    const newValue = value.includes(blockId)
      ? value.filter(id => id !== blockId)
      : [...value, blockId];
    
    onChange(newValue);
  };

  // Handle clear all
  const handleClearAll = () => {
    if (disabled) return;
    onChange([]);
  };

  // Handle select all
  const handleSelectAll = () => {
    if (disabled) return;
    
    const allIds = options.map(option => option._id);
    if (maxSelections) {
      onChange(allIds.slice(0, maxSelections));
    } else {
      onChange(allIds);
    }
  };

  // Handle quick select
  const handleQuickSelect = (count: number) => {
    if (disabled) return;
    
    const availableIds = options
      .filter(option => !value.includes(option._id))
      .slice(0, count)
      .map(option => option._id);
    
    onChange([...value, ...availableIds]);
  };

  // Render compact variant
  if (variant === "compact") {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-medium text-gray-700">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
          {showCount && value.length > 0 && (
            <span className="text-xs text-gray-500">
              {value.length} selected
            </span>
          )}
        </div>
        
        <div className="flex flex-wrap gap-2">
          {selectedOptions.map(option => (
            <div
              key={option._id}
              className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-1 rounded-md text-sm"
            >
              {option.code}
              <button
                type="button"
                onClick={() => handleSelect(option._id)}
                className="text-blue-500 hover:text-blue-700"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          
          {value.length === 0 && (
            <span className="text-gray-400 text-sm">No block codes selected</span>
          )}
          
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            disabled={disabled}
            className={`ml-auto text-sm ${disabled ? 'text-gray-400' : 'text-blue-600 hover:text-blue-700'}`}
          >
            {disabled ? 'Select' : 'Edit selection'}
          </button>
        </div>

        {/* Dropdown for compact variant */}
        {isOpen && !disabled && (
          <div className="absolute z-50 mt-1 w-full max-w-sm bg-white rounded-lg shadow-lg border">
            {/* Dropdown content - same as default variant */}
            {/* ... */}
          </div>
        )}
      </div>
    );
  }

  // Render pills variant
  if (variant === "pills") {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-medium text-gray-700">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
          {value.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              disabled={disabled}
              className="text-xs text-gray-500 hover:text-red-600 disabled:hover:text-gray-500 disabled:opacity-50"
            >
              Clear all
            </button>
          )}
        </div>

        <div className={`min-h-[44px] p-2 border rounded-lg transition-colors ${
          disabled 
            ? 'bg-gray-50 border-gray-200' 
            : error 
              ? 'border-red-300 bg-red-50' 
              : 'border-gray-300 hover:border-blue-400 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200'
        }`}>
          <div className="flex flex-wrap gap-2">
            {selectedOptions.map(option => (
              <div
                key={option._id}
                className="group flex items-center gap-1.5 bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-3 py-1.5 rounded-full shadow-sm"
              >
                <span className="text-sm font-medium">{option.code}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => handleSelect(option._id)}
                    className="opacity-80 hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
            
            {!disabled && (
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 text-gray-500 hover:text-gray-700 px-3 py-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add block</span>
              </button>
            )}
          </div>
          
          {value.length === 0 && !disabled && (
            <div className="text-gray-400 text-sm py-2 px-1">
              Click to add block codes
            </div>
          )}
        </div>

        {/* Dropdown for pills variant */}
        {/* ... */}
      </div>
    );
  }

  // Default variant
  return (
    <div className="space-y-2" ref={containerRef}>
      {/* Label */}
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-gray-700 flex items-center gap-2">
          <Tag className="w-4 h-4" />
          {label}
          {required && <span className="text-red-500">*</span>}
          {showCount && value.length > 0 && (
            <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
              {value.length} selected
            </span>
          )}
        </label>
        {value.length > 0 && !disabled && (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs text-gray-500 hover:text-red-600 flex items-center gap-1 disabled:hover:text-gray-500"
            disabled={disabled}
          >
            <XCircle className="w-3 h-3" />
            Clear all
          </button>
        )}
      </div>

      {/* Selected chips */}
      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-xl border border-gray-200">
          {selectedOptions.map(option => (
            <div
              key={option._id}
              className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-blue-200 shadow-sm group"
            >
              <span className="text-sm font-medium text-blue-700">
                {option.code}
              </span>
              {option.name && (
                <span className="text-xs text-gray-500 hidden group-hover:inline">
                  ({option.name})
                </span>
              )}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleSelect(option._id)}
                  className="text-gray-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Search and dropdown toggle */}
      <div className="relative">
        <div className={`relative ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder={placeholder}
            className="w-full pl-10 pr-10 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all bg-white disabled:cursor-not-allowed"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => !disabled && setIsOpen(true)}
            disabled={disabled}
          />
          <button
            type="button"
            onClick={() => !disabled && setIsOpen(!isOpen)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 disabled:hover:text-gray-400"
            disabled={disabled}
          >
            <ChevronsUpDown className="w-4 h-4" />
          </button>
        </div>

        {/* Dropdown */}
        {isOpen && !disabled && (
          <div
            ref={dropdownRef}
            className={`absolute ${
              dropdownPosition === 'below' ? 'top-full mt-1' : 'bottom-full mb-1'
            } left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-50`}
            style={{ maxHeight: '300px' }}
          >
            {/* Search results */}
            <div className="p-2">
              {filteredOptions.length === 0 ? (
                <div className="text-center py-4 text-gray-500 text-sm">
                  No block codes found
                </div>
              ) : (
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {filteredOptions.map(option => {
                    const isSelected = value.includes(option._id);
                    const isDisabled = maxSelections && value.length >= maxSelections && !isSelected;
                    
                    return (
                      <div
                        key={option._id}
                        onClick={() => !isDisabled && handleSelect(option._id)}
                        className={`p-3 rounded-lg cursor-pointer transition-all ${
                          isDisabled
                            ? 'opacity-50 cursor-not-allowed bg-gray-50'
                            : isSelected
                            ? 'bg-blue-50 border border-blue-200 hover:bg-blue-100'
                            : 'hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                              isSelected 
                                ? 'bg-blue-500 border-blue-500' 
                                : 'border-gray-300'
                            }`}>
                              {isSelected && (
                                <Check className="w-3 h-3 text-white" />
                              )}
                            </div>
                            <div>
                              <span className={`font-medium ${
                                isSelected ? 'text-blue-700' : 'text-gray-700'
                              }`}>
                                {option.code}
                              </span>
                              {option.name && (
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {option.name}
                                </p>
                              )}
                            </div>
                          </div>
                          {isSelected && (
                            <div className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                              Selected
                            </div>
                          )}
                          {isDisabled && (
                            <div className="text-xs text-gray-400">
                              Max reached
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick actions */}
            {options.length > 0 && !maxSelections && (
              <div className="border-t border-gray-100 p-2 bg-gray-50 rounded-b-xl">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickSelect(3)}
                    className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                  >
                    Add 3 more
                  </button>
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="text-xs px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    Select all ({options.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Helper text and error */}
      <div className="flex items-start justify-between">
        <div>
          {error ? (
            <p className="text-xs text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {error}
            </p>
          ) : (
            <p className="text-xs text-gray-500">
              {value.length === 0 
                ? "Select block codes to grant access"
                : `Access to ${value.length} block code${value.length !== 1 ? 's' : ''}`
              }
              {maxSelections && (
                <span className="ml-1">
                  (Max: {maxSelections})
                </span>
              )}
            </p>
          )}
        </div>
        
        {maxSelections && value.length > 0 && (
          <div className="text-xs text-gray-500">
            {value.length}/{maxSelections}
          </div>
        )}
      </div>
    </div>
  );
};

// Hook for easier form integration
export const useBlockCodesMultiSelect = (initialValue: string[] = []) => {
  const [value, setValue] = useState<string[]>(initialValue);

  return {
    value,
    setValue,
    reset: () => setValue([]),
    props: {
      value,
      onChange: setValue,
    }
  };
};

export default BlockCodesMultiSelect;