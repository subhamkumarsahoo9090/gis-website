"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, LocateFixed, Minus, Plus, Scan, Search } from "lucide-react";
import { regionService } from "@/services/region.service";
import { useAuth } from "@/context/contextProvider";
import { geocodeArea } from "@/utils/geocodeArea";
import { showErrorToast } from "@/utils/toast";
import { loadView, saveView, type SavedTreeNode } from "@/lib/viewState";

type AreaAction = "zoom" | "boundary";

type Level = "state" | "district" | "block" | "ring" | "gp";

interface TreeNode {
  id: string;
  name: string;
  level: Level;
  parentId: string | null;
  gpNames?: string[];
}

const ROOT = "root";

const LEVEL_META: Record<Level, { label: string; plural: string; child?: Level }> = {
  state: { label: "State", plural: "states", child: "district" },
  district: { label: "District", plural: "districts", child: "block" },
  block: { label: "Block", plural: "blocks", child: "ring" },
  ring: { label: "Ring", plural: "rings", child: "gp" },
  gp: { label: "GP", plural: "gram panchayats" },
};

const LEVEL_ORDER: Level[] = ["state", "district", "block", "ring", "gp"];

const toList = (res: any): any[] => {
  const data = res?.data?.data ?? res?.data ?? [];
  return Array.isArray(data) ? data : [];
};

async function fetchChildren(node: TreeNode | null): Promise<TreeNode[]> {
  if (!node) {
    const res = await regionService.getRegions();
    return toList(res).map((r) => ({ id: r._id, name: r.name, level: "state", parentId: null }));
  }
  if (node.level === "state") {
    const res = await regionService.getProvincesByRegion(node.id);
    return toList(res).map((p) => ({ id: p._id, name: p.name, level: "district", parentId: node.id }));
  }
  if (node.level === "district") {
    const res = await regionService.getBlocksByProvince(node.id);
    return toList(res).map((b) => ({
      id: b._id,
      name: b.name || b.code,
      level: "block",
      parentId: node.id,
    }));
  }
  if (node.level === "block") {
    const res = await regionService.getRingsByBlock(node.id);
    return toList(res).map((r) => ({
      id: r._id,
      name: r.name,
      level: "ring",
      parentId: node.id,
      gpNames: r.gpNames || [],
    }));
  }
  if (node.level === "ring") {
    return (node.gpNames || []).map((gp) => ({
      id: `${node.id}:gp:${gp}`,
      name: gp,
      level: "gp",
      parentId: node.id,
    }));
  }
  return [];
}

function Checkbox({
  checked,
  indeterminate,
  onChange,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`shrink-0 w-[14px] h-[14px] rounded-[3px] border-[1.5px] flex items-center justify-center transition-colors ${
        checked || indeterminate
          ? "bg-[#6B5FCF] border-[#6B5FCF]"
          : "bg-white border-gray-300 hover:border-gray-400"
      }`}
      aria-checked={indeterminate ? "mixed" : checked}
      role="checkbox"
    >
      {checked ? (
        <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" />
        </svg>
      ) : indeterminate ? (
        <span className="w-2 h-0.5 bg-white rounded-full" />
      ) : null}
    </button>
  );
}

const StateDistrictTree = () => {
  const [children, setChildren] = useState<Record<string, TreeNode[]>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<Record<string, AreaAction | undefined>>({});
  const { mapFocus, setMapFocus, showMapHome } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const restored = useRef(false);

  const load = async (node: TreeNode | null) => {
    const key = node?.id ?? ROOT;
    if (children[key] || loading[key]) return;
    setLoading((prev) => ({ ...prev, [key]: true }));
    setErrors((prev) => ({ ...prev, [key]: false }));
    try {
      const list = await fetchChildren(node);
      setChildren((prev) => ({ ...prev, [key]: list }));
      if (node && selected.has(node.id)) {
        setSelected((prev) => {
          const next = new Set(prev);
          list.forEach((c) => next.add(c.id));
          return next;
        });
      }
    } catch (error) {
      console.error("Failed to load hierarchy level:", error);
      setErrors((prev) => ({ ...prev, [key]: true }));
    } finally {
      setLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  useEffect(() => {
    let cancel = false;
    (async () => {
      const saved = loadView();
      const expandedNodes = (saved.treeExpanded || []).filter(
        (node): node is SavedTreeNode =>
          Boolean(node) && typeof node.id === "string" && node.level in LEVEL_META
      );
      setExpanded(new Set(expandedNodes.map((node) => node.id)));
      setSelected(new Set((saved.treeSelected || []).filter((id) => typeof id === "string")));
      const next: Record<string, TreeNode[]> = {};
      try {
        next[ROOT] = await fetchChildren(null);
      } catch (error) {
        console.error("Failed to load hierarchy level:", error);
        if (!cancel) setErrors((prev) => ({ ...prev, [ROOT]: true }));
      }
      for (const node of expandedNodes) {
        if (!LEVEL_META[node.level as Level].child) continue;
        try {
          next[node.id] = await fetchChildren(node as TreeNode);
        } catch (error) {
          console.error("Failed to restore hierarchy level:", error);
        }
      }
      if (cancel) return;
      setChildren((prev) => ({ ...prev, ...next }));
      restored.current = true;
    })();
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!restored.current) return;
    const byId = new Map<string, TreeNode>();
    Object.values(children).flat().forEach((node) => byId.set(node.id, node));
    saveView({
      treeExpanded: [...expanded].map((id) => byId.get(id)).filter((node): node is TreeNode => Boolean(node)),
      treeSelected: [...selected],
    });
  }, [expanded, selected, children]);

  const toggleExpand = (node: TreeNode) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      return next;
    });
    load(node);
  };

  const collectDescendants = (id: string, acc: string[] = []) => {
    (children[id] || []).forEach((c) => {
      acc.push(c.id);
      collectDescendants(c.id, acc);
    });
    return acc;
  };

  const findNode = (id: string): TreeNode | undefined =>
    Object.values(children).flat().find((n) => n.id === id);

  const toggleSelect = (node: TreeNode) => {
    let emptied = false;
    setSelected((prev) => {
      const next = new Set(prev);
      const shouldSelect = !prev.has(node.id);
      [node.id, ...collectDescendants(node.id)].forEach((id) =>
        shouldSelect ? next.add(id) : next.delete(id)
      );
      if (!shouldSelect) {
        let parentId = node.parentId;
        while (parentId) {
          next.delete(parentId);
          parentId = findNode(parentId)?.parentId ?? null;
        }
      }
      emptied = next.size === 0;
      return next;
    });
    if (emptied && !mapFocus?.ephemeral) showMapHome();
  };

  const namePath = (node: TreeNode) => {
    const names = [node.name];
    let parentId = node.parentId;
    while (parentId) {
      const parent = findNode(parentId);
      if (!parent) break;
      names.push(parent.name);
      parentId = parent.parentId;
    }
    return names;
  };

  const focusArea = async (node: TreeNode, action: AreaAction) => {
    if (busy[node.id]) return;
    setBusy((prev) => ({ ...prev, [node.id]: action }));
    try {
      const area = await geocodeArea(namePath(node));
      if (!area) {
        showErrorToast(`Couldn't find "${node.name}" on the map`);
        return;
      }
      if (area.approximate) {
        showErrorToast(`"${node.name}" isn't on the base map yet, showing ${area.matchedName} instead`);
      }
      setMapFocus({
        id: node.id,
        label: area.approximate ? `${node.name} (near ${area.matchedName})` : node.name,
        bounds: area.bounds,
        geojson: area.geojson,
        showBoundary: action === "boundary",
        requestedAt: Date.now(),
      });
      if (pathname !== "/") router.push("/");
    } catch (error) {
      console.error("Failed to locate area:", error);
      showErrorToast("Location service is unavailable. Please try again.");
    } finally {
      setBusy((prev) => ({ ...prev, [node.id]: undefined }));
    }
  };

  const isIndeterminate = (node: TreeNode) => {
    if (selected.has(node.id)) return false;
    return collectDescendants(node.id).some((id) => selected.has(id));
  };

  const q = query.trim().toLowerCase();
  const matches = (node: TreeNode): boolean =>
    !q ||
    node.name.toLowerCase().includes(q) ||
    (children[node.id] || []).some(matches);

  const renderLevel = (parentKey: string, parent: TreeNode | null, depth: number) => {
    const nodes = (children[parentKey] || []).filter(matches);
    const isLoading = loading[parentKey];
    const hasError = errors[parentKey];

    if (isLoading) {
      return (
        <div className="flex items-center gap-2 py-1 pl-2 text-[12px] text-gray-400">
          <Loader2 className="w-3 h-3 animate-spin" />
          Loading...
        </div>
      );
    }

    if (hasError) {
      return (
        <button
          type="button"
          onClick={() => {
            setChildren((prev) => {
              const next = { ...prev };
              delete next[parentKey];
              return next;
            });
            load(parent);
          }}
          className="py-1 pl-2 text-[12px] text-rose-500 hover:underline"
        >
          Failed to load. Retry
        </button>
      );
    }

    if (children[parentKey] && nodes.length === 0) {
      const childLevel = parent ? LEVEL_META[parent.level].child : "state";
      return (
        <p className="py-0.5 pl-6 text-[11px] text-gray-400">
          {q ? "No matches" : `No ${childLevel ? LEVEL_META[childLevel].plural : "items"} found`}
        </p>
      );
    }

    return (
      <ul className={depth > 0 ? "ml-[7px] pl-2 border-l border-dotted border-gray-300" : ""}>
        {nodes.map((node) => {
          const meta = LEVEL_META[node.level];
          const canExpand = Boolean(meta.child);
          const isOpen = expanded.has(node.id) || (Boolean(q) && Boolean(children[node.id]?.length));
          const isChecked = selected.has(node.id);
          const loadedCount = children[node.id]?.length;

          return (
            <li key={node.id} className="relative">
              {depth > 0 && (
                <span className="absolute -left-2 top-[12px] w-1.5 border-t border-dotted border-gray-300" />
              )}
              <div
                className={`group flex items-center gap-1.5 pr-1 py-[3px] rounded-[4px] cursor-pointer transition-colors ${
                  isChecked ? "bg-gray-100" : "hover:bg-gray-50"
                }`}
                onClick={() => canExpand && toggleExpand(node)}
                title={`${meta.label}: ${node.name}`}
              >
                {canExpand ? (
                  <span className="shrink-0 w-[13px] h-[13px] flex items-center justify-center rounded-[2px] border border-gray-300 bg-white text-gray-500 group-hover:border-gray-400 group-hover:text-gray-700 transition-colors">
                    {isOpen ? <Minus size={9} strokeWidth={3} /> : <Plus size={9} strokeWidth={3} />}
                  </span>
                ) : (
                  <span className="shrink-0 w-[13px]" />
                )}
                <Checkbox
                  checked={isChecked}
                  indeterminate={isIndeterminate(node)}
                  onChange={() => {
                    const turningOn = !selected.has(node.id);
                    toggleSelect(node);
                    if (turningOn) focusArea(node, "zoom");
                  }}
                />
                <span
                  className={`flex-1 min-w-0 truncate text-[13px] leading-5 ${
                    isChecked ? "text-gray-900 font-medium" : "text-gray-700"
                  }`}
                >
                  {node.name}
                </span>
                <span className="shrink-0 text-[10px] text-gray-400 tabular-nums opacity-0 group-hover:opacity-100 transition-opacity">
                  {meta.label}
                  {loadedCount ? ` · ${loadedCount}` : ""}
                </span>
                {(["zoom", "boundary"] as AreaAction[]).map((action) => {
                  const Icon = action === "zoom" ? LocateFixed : Scan;
                  const title =
                    action === "zoom"
                      ? `Zoom to ${meta.label.toLowerCase()}`
                      : `Show ${meta.label.toLowerCase()} boundary`;
                  const isBusy = busy[node.id] === action;
                  const isActive =
                    mapFocus?.id === node.id && mapFocus.showBoundary === (action === "boundary");
                  return (
                    <button
                      key={action}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        focusArea(node, action);
                      }}
                      title={title}
                      aria-label={`${title}: ${node.name}`}
                      className={`shrink-0 w-5 h-5 flex items-center justify-center rounded-[4px] transition-colors ${
                        isActive
                          ? "bg-[#6B5FCF]/10 text-[#6B5FCF]"
                          : "text-gray-400 hover:text-gray-700 hover:bg-gray-200/70"
                      }`}
                    >
                      {isBusy ? <Loader2 size={12} className="animate-spin" /> : <Icon size={12} strokeWidth={2.25} />}
                    </button>
                  );
                })}
              </div>
              {canExpand && isOpen && renderLevel(node.id, node, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search state, district, block, ring, GP..."
          className="w-full h-8 pl-8 pr-2 text-[13px] bg-white border border-[#e6e8ee] rounded-[6px] placeholder:text-gray-400 focus:outline-none focus:border-gray-400 transition-colors"
        />
      </div>

      <p className="px-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-gray-400">
        {LEVEL_ORDER.map((level) => LEVEL_META[level].label).join("  ›  ")}
      </p>

      <div>{renderLevel(ROOT, null, 0)}</div>
    </div>
  );
};

export default StateDistrictTree;
