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
  embedded?: boolean;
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
  variant = "default",
  embedded = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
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
              className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-1 rounded-[6px] text-sm"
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
          <div className="absolute z-50 mt-1 w-full max-w-sm bg-white rounded-[6px] shadow-lg border">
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

        <div className={`min-h-[44px] p-2 border rounded-[6px] transition-colors ${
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
    <div className={embedded ? "min-w-0" : "space-y-2"} ref={containerRef}>
      {embedded ? (
        <span className="block text-xs font-medium text-gray-600 mb-1">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </span>
      ) : (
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
      )}

      {/* Selected chips */}
      {!embedded && selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-[6px] border border-gray-200">
          {selectedOptions.map(option => (
            <div
              key={option._id}
              className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-[6px] border border-blue-200 shadow-sm group"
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

      <div className={`relative w-full ${embedded ? "" : "max-w-xs"}`}>
        <button
          type="button"
          onClick={() => !disabled && setIsOpen((open) => !open)}
          disabled={disabled}
          className="h-10 w-full px-3 text-sm border border-[#e6e8ee] rounded-[6px] bg-white text-left flex items-center justify-between gap-2 disabled:opacity-50"
        >
          <span className={value.length ? "text-gray-900 truncate" : "text-gray-400 truncate"}>
            {value.length
              ? `${value.length} block code${value.length === 1 ? "" : "s"} selected`
              : placeholder}
          </span>
          <ChevronsUpDown className="w-4 h-4 shrink-0 text-gray-400" />
        </button>

        {isOpen && !disabled && (
          <div
            ref={dropdownRef}
            className="absolute left-0 top-full mt-1 w-full bg-white border border-[#e6e8ee] rounded-[6px] shadow-lg z-50"
          >
            <div className="p-2 border-b border-[#eef0f3]">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
                <input
                  type="text"
                  placeholder="Search block codes"
                  className="h-8 w-full pl-8 pr-2 text-sm border border-[#e6e8ee] rounded-[6px] outline-none focus:border-[#6B5FCF]"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div className="max-h-44 overflow-y-auto py-1">
              {filteredOptions.length === 0 ? (
                <div className="px-3 py-3 text-sm text-gray-500">No block codes found</div>
              ) : (
                filteredOptions.map((option) => {
                  const isSelected = value.includes(option._id);
                  const isDisabled = Boolean(maxSelections && value.length >= maxSelections && !isSelected);
                  return (
                    <button
                      key={option._id}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleSelect(option._id)}
                      className={`w-full px-2.5 py-1.5 text-left text-sm flex items-center gap-2 disabled:opacity-40 ${
                        isSelected ? "bg-[#f4f2fc] text-[#6B5FCF]" : "text-gray-700 hover:bg-[#f6f7f9]"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 shrink-0 rounded-[4px] border flex items-center justify-center ${
                          isSelected ? "bg-[#6B5FCF] border-[#6B5FCF]" : "border-gray-300 bg-white"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </span>
                      <span className="truncate">{option.name?.trim() || option.code}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Helper text and error */}
      {!embedded && <div className="flex items-start justify-between">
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
      </div>}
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