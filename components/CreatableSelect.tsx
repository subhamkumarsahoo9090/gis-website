"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, ChevronLeft, Loader2, Plus, Search, X } from "lucide-react";

export type CreatableOption = {
  value: string;
  label: string;
  hint?: string;
  /** Official state or district from the India list. Picking it creates that name. */
  source?: "package";
  fromCatalog?: boolean;
  /** State a package district belongs to. */
  parentName?: string;
};

type ParentConfig = {
  noun: string;
  options: CreatableOption[];
  onCreate: (name: string) => Promise<string | null>;
};

type CreatableSelectProps = {
  noun: string;
  options: CreatableOption[];
  placeholder: string;
  disabled?: boolean;
  busy?: boolean;
  /** Replaces the create action when a name cannot be created yet. */
  createBlocked?: string;
  onCreate?: (name: string, parentId?: string) => Promise<string | null>;
  value?: string;
  onChange?: (value: string) => void;
  /** Text-field mode: the typed value is the name being created. */
  text?: string;
  onTextChange?: (value: string) => void;
  /** Ask which parent to use before creating. Used to add a district under a state. */
  parent?: ParentConfig;
  /** Show this state's package districts as soon as the field is focused. */
  showPackageWhenEmpty?: boolean;
  /** Pick several names, then save them together. */
  multiple?: boolean;
  selectedNames?: string[];
  onSelectedNamesChange?: (names: string[]) => void;
};

const fieldClass =
  "h-10 w-full px-3 text-sm border border-[#e6e8ee] rounded-[6px] bg-white outline-none focus:ring-2 focus:ring-[#6B5FCF]/25 focus:border-[#6B5FCF]";

const PREVIEW_COUNT = 5;

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const matchesQuery = (option: CreatableOption, query: string) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return option.label.toLowerCase().includes(q) || (option.hint || "").toLowerCase().includes(q);
};

const rankMatches = (list: CreatableOption[], query: string) => {
  const q = query.trim().toLowerCase();
  return [...list].sort((a, b) => {
    if (q) {
      const rank = (label: string) => (label.toLowerCase().startsWith(q) ? 0 : 1);
      const diff = rank(a.label) - rank(b.label);
      if (diff !== 0) return diff;
    }
    return a.label.localeCompare(b.label, undefined, { sensitivity: "base" });
  });
};

export function CreatableSelect({
  noun,
  options,
  placeholder,
  disabled,
  busy,
  createBlocked,
  onCreate,
  value = "",
  onChange,
  text,
  onTextChange,
  parent,
  showPackageWhenEmpty = false,
  multiple = false,
  selectedNames = [],
  onSelectedNamesChange,
}: CreatableSelectProps) {
  const isInput = typeof onTextChange === "function";
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [creating, setCreating] = useState(false);
  const [draftName, setDraftName] = useState<string | null>(null);
  const [parentQuery, setParentQuery] = useState("");
  const [listExpanded, setListExpanded] = useState(false);
  const [chipsExpanded, setChipsExpanded] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const parentSearchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const typed = (isInput ? text ?? "" : query).trim();
  const savedOptions = options.filter((option) => option.source !== "package");
  const catalogOptions = options.filter((option) => option.fromCatalog);
  const chosenName = (label: string) => selectedNames.some((name) => sameName(name, label));
  const matchSource = isInput || multiple ? catalogOptions : options;
  const filtered = typed
    ? rankMatches(
        matchSource.filter((option) => matchesQuery(option, typed)),
        typed
      )
    : isInput || multiple
      ? showPackageWhenEmpty
        ? rankMatches(catalogOptions, "")
        : []
      : rankMatches(savedOptions, "");
  const exactIndex = filtered.findIndex((option) => sameName(option.label, typed));
  const exact = exactIndex >= 0;
  const catalogHit = filtered.some((option) => option.fromCatalog);
  const savedNameTaken = options.some((option) => option.source !== "package" && sameName(option.label, typed));
  const showCustom =
    multiple && typed.length > 0 && !catalogHit && !savedNameTaken && !chosenName(typed);
  // A listed state or district is used as-is. Custom create is only for a name that isn't in the list.
  const showCreate =
    !multiple && Boolean(onCreate) && typed.length > 0 && !createBlocked && !draftName && !exact && !catalogHit;
  const showBlocked = Boolean(createBlocked) && typed.length > 0 && !exact && !draftName && !catalogHit;
  const selected = options.find((option) => option.value === value);
  const pending = Boolean(busy || creating);

  const parentTyped = parentQuery.trim();
  const savedParents = (parent?.options || []).filter((option) => option.source !== "package");
  const filteredParents = parentTyped
    ? rankMatches(
        (parent?.options || []).filter((option) => matchesQuery(option, parentTyped)),
        parentTyped
      )
    : rankMatches(savedParents, "");
  const showCreateParent =
    Boolean(parent) &&
    parentTyped.length > 0 &&
    !filteredParents.some((option) => sameName(option.label, parentTyped) || option.fromCatalog);

  useEffect(() => {
    if (!open) setListExpanded(false);
  }, [open]);

  useEffect(() => {
    setListExpanded(false);
  }, [typed]);

  useEffect(() => {
    if (selectedNames.length <= PREVIEW_COUNT) setChipsExpanded(false);
  }, [selectedNames]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setDraftName(null);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  useEffect(() => {
    if (!open || isInput || draftName) return;
    const frame = requestAnimationFrame(() => searchRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open, isInput, draftName]);

  useEffect(() => {
    if (draftName) parentSearchRef.current?.focus();
  }, [draftName]);

  useEffect(() => {
    setActive(exactIndex >= 0 ? exactIndex : 0);
  }, [typed, filtered.length, exactIndex]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const close = () => {
    setOpen(false);
    setDraftName(null);
    setQuery("");
    setParentQuery("");
  };

  const finish = (id: string | null) => {
    if (!id) return;
    onChange?.(id);
    if (isInput) onTextChange?.("");
    close();
  };

  const runCreate = async (name: string, parentId?: string) => {
    if (!onCreate || pending) return;
    setCreating(true);
    try {
      finish(await onCreate(name, parentId));
    } finally {
      setCreating(false);
    }
  };

  const createParentThenChild = async (parentName: string) => {
    if (!parent || !draftName || pending) return;
    setCreating(true);
    try {
      const parentId = await parent.onCreate(parentName);
      if (!parentId) return;
      finish((await onCreate?.(draftName, parentId)) ?? null);
    } finally {
      setCreating(false);
    }
  };

  const createUnderState = async (childName: string, stateName: string) => {
    if (!parent || pending) return;
    setCreating(true);
    try {
      const existing = parent.options.find(
        (option) => option.source !== "package" && sameName(option.label, stateName)
      );
      const parentId = existing ? existing.value : await parent.onCreate(stateName);
      if (!parentId) return;
      finish((await onCreate?.(childName, parentId)) ?? null);
    } finally {
      setCreating(false);
    }
  };

  const pick = (option: CreatableOption) => {
    if (pending) return;
    if (option.source === "package") {
      if (isInput) {
        onTextChange?.(option.label);
        setOpen(false);
        return;
      }
      if (option.parentName && parent) {
        void createUnderState(option.label, option.parentName);
        return;
      }
      void runCreate(option.label);
      return;
    }
    if (isInput) {
      onTextChange?.(option.label);
      setOpen(false);
      return;
    }
    onChange?.(option.value);
    close();
  };

  const startCreate = () => {
    if (!showCreate || pending) return;
    if (isInput) {
      setOpen(false);
      return;
    }
    if (parent) {
      setDraftName(typed);
      setParentQuery("");
      return;
    }
    void runCreate(typed);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const total = filtered.length + (showCreate || showBlocked ? 1 : 0);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      if (total > 0) setActive((index) => Math.min(total - 1, index + 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      if (isInput) setOpen(false);
      else close();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (showCreate && (active === filtered.length || active >= filtered.length)) {
        startCreate();
        return;
      }
      const option = filtered[active];
      if (option) pick(option);
      else if (showCreate) startCreate();
    }
  };

  const optionList = (
    <ul ref={listRef} className="max-h-56 overflow-auto py-1">
      {filtered.length === 0 && typed && !showCreate && !showBlocked && (
        <li className="px-3 py-5 text-center text-sm text-gray-500">No {noun}s match</li>
      )}
      {filtered.map((option, index) => {
        const chosen = !isInput && option.value === value;
        return (
          <li key={option.value}>
            <button
              type="button"
              data-index={index}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => pick(option)}
              className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 ${
                active === index ? "bg-[#f4f2ff]" : "hover:bg-[#f6f7f9]"
              }`}
            >
              <span className="truncate text-gray-900">{option.label}</span>
              {option.hint && <span className="ml-auto pl-2 shrink-0 text-xs text-gray-400">{option.hint}</span>}
              {chosen && <Check className="w-3.5 h-3.5 text-[#6B5FCF] shrink-0" />}
            </button>
          </li>
        );
      })}
      {showBlocked && (
        <li className="sticky bottom-0 border-t border-[#eef0f3] bg-white">
          <p className="px-3 py-2 text-xs text-amber-700">{createBlocked}</p>
        </li>
      )}
      {showCreate && (
        <li className="sticky bottom-0 border-t border-[#eef0f3] bg-white">
          <button
            type="button"
            data-index={filtered.length}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActive(filtered.length)}
            onClick={startCreate}
            disabled={pending}
            className={`w-full px-3 py-2 text-left text-sm font-medium text-[#6B5FCF] flex items-center gap-2 disabled:opacity-60 ${
              active === filtered.length ? "bg-[#f4f2ff]" : ""
            }`}
          >
            {pending ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
            <span className="truncate">Create {noun} "{typed}"</span>
          </button>
        </li>
      )}
        {isInput && exact && typed && filtered[exactIndex]?.source !== "package" && (
          <li className="border-t border-[#eef0f3]">
            <p className="px-3 py-2 text-xs text-amber-700">This {noun} already exists.</p>
          </li>
        )}
    </ul>
  );

  const parentStep = draftName && parent && (
    <div>
      <div className="p-2">
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setDraftName(null)}
          className="mb-1.5 inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Back
        </button>
        <p className="px-0.5 pb-2 text-xs text-gray-600 leading-relaxed">
          Which state should <span className="font-semibold text-gray-900">"{draftName}"</span> belong to?
        </p>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            ref={parentSearchRef}
            value={parentQuery}
            onChange={(event) => setParentQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                setDraftName(null);
                return;
              }
              if (event.key !== "Enter") return;
              event.preventDefault();
              const exactParent = filteredParents.find((option) => sameName(option.label, parentTyped));
              const onlyMatch =
                filteredParents.filter((option) => option.label.toLowerCase().startsWith(parentTyped.toLowerCase())).length === 1
                  ? filteredParents.find((option) => option.label.toLowerCase().startsWith(parentTyped.toLowerCase()))
                  : undefined;
              const chosen = exactParent || onlyMatch;
              if (chosen?.source === "package") void createParentThenChild(chosen.label);
              else if (chosen) void runCreate(draftName, chosen.value);
              else if (parentTyped && !filteredParents.some((option) => option.fromCatalog)) {
                void createParentThenChild(parentTyped);
              }
            }}
            placeholder="Search or create a state"
            autoComplete="off"
            className="w-full h-9 pl-8 pr-2 text-sm border border-[#e6e8ee] rounded-[6px] outline-none focus:ring-2 focus:ring-[#6B5FCF]/25 focus:border-[#6B5FCF]"
          />
        </div>
      </div>
      {(parentTyped || filteredParents.length > 0) && (
      <ul className="max-h-44 overflow-auto py-1 border-t border-[#eef0f3]">
        {filteredParents.map((option) => (
          <li key={option.value}>
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() =>
                option.source === "package" ? createParentThenChild(option.label) : runCreate(draftName, option.value)
              }
              disabled={pending}
              className="w-full px-3 py-2 text-left text-sm text-gray-800 hover:bg-[#f4f2ff] disabled:opacity-60"
            >
              {option.label}
            </button>
          </li>
        ))}
        {showCreateParent && (
          <li className="sticky bottom-0 border-t border-[#eef0f3] bg-white">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => createParentThenChild(parentTyped)}
              disabled={pending}
              className="w-full px-3 py-2 text-left text-sm font-medium text-[#6B5FCF] hover:bg-[#f4f2ff] flex items-center gap-2 disabled:opacity-60"
            >
              {pending ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
              <span className="truncate">Create state "{parentTyped}" and add district</span>
            </button>
          </li>
        )}
      </ul>
      )}
    </div>
  );

  const showInputMenu = open && (filtered.length > 0 || showCreate || showBlocked);

  const toggleName = (label: string) => {
    if (chosenName(label)) {
      onSelectedNamesChange?.(selectedNames.filter((name) => !sameName(name, label)));
      return;
    }
    onSelectedNamesChange?.([...selectedNames, label]);
  };

  const selectShown = () => {
    const add = filtered
      .filter((option) => option.source === "package" && !chosenName(option.label))
      .map((option) => option.label);
    if (!add.length) return;
    onSelectedNamesChange?.([...selectedNames, ...add]);
  };

  const listed = multiple && !typed && !listExpanded ? filtered.slice(0, PREVIEW_COUNT) : filtered;
  const moreCount = filtered.length - listed.length;
  const shownNames = chipsExpanded ? selectedNames : selectedNames.slice(0, PREVIEW_COUNT);
  const hiddenNameCount = selectedNames.length - shownNames.length;

  const onMultiKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const extra = (moreCount > 0 ? 1 : 0) + (showCustom || (savedNameTaken && !chosenName(typed)) ? 1 : 0);
    const total = listed.length + extra;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      if (total > 0) setActive((index) => Math.min(total - 1, index + 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "Backspace" && !query && selectedNames.length > 0) {
      onSelectedNamesChange?.(selectedNames.slice(0, -1));
      return;
    }
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (moreCount > 0 && active === listed.length) {
      setListExpanded(true);
      setActive(PREVIEW_COUNT);
      return;
    }
    if (showCustom && active >= listed.length) {
      onSelectedNamesChange?.([...selectedNames, typed]);
      setQuery("");
      return;
    }
    const option = listed[active];
    if (option?.source === "package") {
      toggleName(option.label);
      return;
    }
    if (showCustom) {
      onSelectedNamesChange?.([...selectedNames, typed]);
      setQuery("");
    }
  };

  if (multiple) {
    const shownToAdd = filtered.filter((option) => option.source === "package" && !chosenName(option.label)).length;
    return (
      <div className="relative" ref={rootRef}>
        <div
          className={`min-h-10 w-full pl-2 pr-8 py-1 border border-[#e6e8ee] rounded-[6px] bg-white flex flex-wrap items-center gap-1 ${
            disabled ? "bg-[#f6f7f9]" : ""
          }`}
          onClick={() => {
            if (disabled) return;
            setOpen(true);
            searchRef.current?.focus();
          }}
        >
          {shownNames.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1 max-w-full h-7 pl-2 pr-1 rounded bg-[#f4f2ff] text-xs font-medium text-[#4c3fae]"
            >
              <span className="truncate">{name}</span>
              <button
                type="button"
                aria-label={`Remove ${name}`}
                onClick={(event) => {
                  event.stopPropagation();
                  toggleName(name);
                }}
                className="p-0.5 text-[#6B5FCF] hover:text-[#3d3288]"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {hiddenNameCount > 0 && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setChipsExpanded(true);
              }}
              className="inline-flex items-center h-7 px-2 rounded bg-[#f4f2ff] text-xs font-semibold text-[#6B5FCF] hover:bg-[#ebe7ff]"
            >
              +{hiddenNameCount}
            </button>
          )}
          {chipsExpanded && selectedNames.length > PREVIEW_COUNT && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setChipsExpanded(false);
              }}
              className="inline-flex items-center h-7 px-2 text-xs font-semibold text-[#6B5FCF] hover:underline"
            >
              Show less
            </button>
          )}
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onMultiKeyDown}
            placeholder={selectedNames.length ? "Add another" : placeholder}
            disabled={disabled}
            autoComplete="off"
            className="flex-1 min-w-[7rem] h-7 px-1 text-sm outline-none bg-transparent disabled:text-gray-400"
          />
        </div>
        <ChevronDown
          className={`absolute right-2.5 top-3 w-4 h-4 text-gray-400 pointer-events-none transition-transform ${open ? "rotate-180" : ""}`}
        />
        {open && !disabled && (
          <div className="absolute z-40 left-0 right-0 top-full mt-1 bg-white border border-[#e6e8ee] rounded-[6px] shadow-lg overflow-hidden">
            {shownToAdd > 1 && (
              <div className="px-3 py-1.5 border-b border-[#eef0f3] flex items-center justify-between gap-2">
                <span className="text-xs text-gray-500">{selectedNames.length} selected</span>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={selectShown}
                  className="text-xs font-semibold text-[#6B5FCF] hover:underline"
                >
                  Select all
                </button>
              </div>
            )}
            <ul ref={listRef} className="max-h-56 overflow-auto py-1">
              {filtered.length === 0 && !showCustom && !savedNameTaken && (
                <li className="px-3 py-5 text-center text-sm text-gray-500">
                  {typed ? `No ${noun}s match` : `No ${noun}s to choose`}
                </li>
              )}
              {listed.map((option, index) => {
                const saved = option.source !== "package";
                const chosen = chosenName(option.label);
                return (
                  <li key={option.value}>
                    <button
                      type="button"
                      data-index={index}
                      disabled={saved}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => {
                        if (saved) return;
                        toggleName(option.label);
                      }}
                      className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 disabled:cursor-default ${
                        active === index ? "bg-[#f4f2ff]" : "hover:bg-[#f6f7f9]"
                      } ${saved ? "opacity-60" : ""}`}
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          chosen || saved ? "bg-[#6B5FCF] border-[#6B5FCF] text-white" : "border-[#d5d8e0] bg-white"
                        }`}
                      >
                        {(chosen || saved) && <Check className="w-3 h-3" />}
                      </span>
                      <span className="truncate text-gray-900">{option.label}</span>
                      {saved && <span className="ml-auto pl-2 shrink-0 text-xs text-gray-400">Added</span>}
                    </button>
                  </li>
                );
              })}
              {savedNameTaken && typed && !chosenName(typed) && (
                <li className="border-t border-[#eef0f3]">
                  <p className="px-3 py-2 text-xs text-amber-700">This {noun} already exists.</p>
                </li>
              )}
              {showCustom && (
                <li className="sticky bottom-0 border-t border-[#eef0f3] bg-white">
                  <button
                    type="button"
                    data-index={listed.length + (moreCount > 0 ? 1 : 0)}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActive(listed.length + (moreCount > 0 ? 1 : 0))}
                    onClick={() => {
                      onSelectedNamesChange?.([...selectedNames, typed]);
                      setQuery("");
                    }}
                    className={`w-full px-3 py-2 text-left text-sm font-medium text-[#6B5FCF] flex items-center gap-2 ${
                      active === listed.length + (moreCount > 0 ? 1 : 0) ? "bg-[#f4f2ff]" : ""
                    }`}
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span className="truncate">Add {noun} "{typed}"</span>
                  </button>
                </li>
              )}
            </ul>
            {moreCount > 0 && (
              <button
                type="button"
                data-index={listed.length}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(listed.length)}
                onClick={() => {
                  setListExpanded(true);
                  setActive(PREVIEW_COUNT);
                }}
                className={`w-full px-3 py-2 text-left text-sm font-semibold text-[#6B5FCF] border-t border-[#eef0f3] hover:bg-[#f4f2ff] ${
                  active === listed.length ? "bg-[#f4f2ff]" : ""
                }`}
              >
                +{moreCount} more
              </button>
            )}
            {listExpanded && !typed && filtered.length > PREVIEW_COUNT && (
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setListExpanded(false);
                  setActive(0);
                }}
                className="w-full px-3 py-2 text-left text-sm font-semibold text-[#6B5FCF] border-t border-[#eef0f3] hover:bg-[#f4f2ff]"
              >
                Show less
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative" ref={rootRef}>
      {isInput ? (
        <input
          value={text ?? ""}
          onChange={(event) => {
            onTextChange?.(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          className={`${fieldClass} disabled:bg-[#f6f7f9] disabled:text-gray-400`}
        />
      ) : (
        <>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setOpen((current) => {
                if (!current) {
                  setQuery("");
                  setDraftName(null);
                  setParentQuery("");
                }
                return !current;
              });
            }}
            className={`${fieldClass} flex items-center text-left !pr-16 disabled:bg-[#f6f7f9] disabled:text-gray-400 disabled:cursor-not-allowed`}
          >
            <span className={`truncate ${selected ? "text-gray-900" : "text-gray-400"}`}>
              {selected?.label || placeholder}
            </span>
          </button>
          <div className="absolute inset-y-0 right-2 flex items-center gap-0.5 pointer-events-none">
            {selected && !disabled && (
              <button
                type="button"
                aria-label={`Clear ${noun}`}
                onClick={() => onChange?.("")}
                className="pointer-events-auto p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
          </div>
        </>
      )}

      {isInput && showInputMenu && (
        <div className="absolute z-40 left-0 right-0 top-full mt-1 bg-white border border-[#e6e8ee] rounded-[6px] shadow-lg overflow-hidden">
          {optionList}
        </div>
      )}

      {!isInput && open && (
        <div className="absolute z-40 left-0 right-0 top-full mt-1 bg-white border border-[#e6e8ee] rounded-[6px] shadow-lg overflow-hidden">
          {!draftName && (
            <div className="p-2 border-b border-[#eef0f3]">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setDraftName(null);
                  }}
                  onKeyDown={onKeyDown}
                  placeholder={`Search or create a ${noun}`}
                  autoComplete="off"
                  className="w-full h-9 pl-8 pr-2 text-sm border border-[#e6e8ee] rounded-[6px] outline-none focus:ring-2 focus:ring-[#6B5FCF]/25 focus:border-[#6B5FCF]"
                />
              </div>
            </div>
          )}
          {draftName ? parentStep : typed || filtered.length > 0 ? optionList : null}
        </div>
      )}
    </div>
  );
}
