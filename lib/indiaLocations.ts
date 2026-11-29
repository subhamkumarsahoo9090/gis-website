import data from "../node_modules/india-states-districts/state_discripts.json";

type Area = { name: string; districts: string[] };

const areas: Area[] = [...data.states, ...data.union_territories];

const districtsByState = new Map(areas.map((area) => [area.name.toLowerCase(), area.districts]));

export type LocationOption = {
  value: string;
  label: string;
  hint?: string;
  source?: "package";
  fromCatalog?: boolean;
  parentName?: string;
};

const includes = (label: string, query: string) => label.toLowerCase().includes(query.trim().toLowerCase());

/** The official state name when the text is exact, or the only state that starts with it. */
export function singleCatalogMatch(query: string, options: LocationOption[]): string | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const catalog = options.filter((option) => option.fromCatalog);
  const exact = catalog.find((option) => option.label.toLowerCase() === q);
  if (exact) return exact.label;
  const starts = catalog.filter((option) => option.label.toLowerCase().startsWith(q));
  if (starts.length === 1) return starts[0].label;
  return null;
}

export function catalogMatches(query: string, options: LocationOption[]): LocationOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return options.filter((option) => option.fromCatalog && includes(option.label, q));
}

export function stateChoices(existing: { _id: string; name: string }[]): LocationOption[] {
  const byName = new Map<string, { _id: string; name: string }>();
  existing.forEach((item) => {
    const key = String(item.name || "").trim().toLowerCase();
    if (key && !byName.has(key)) byName.set(key, item);
  });

  const seen = new Set<string>();
  const options: LocationOption[] = areas.map((area) => {
    const key = area.name.toLowerCase();
    seen.add(key);
    const found = byName.get(key);
    if (found) return { value: found._id, label: found.name, hint: "Added", fromCatalog: true };
    return { value: `pkg:${area.name}`, label: area.name, source: "package", fromCatalog: true };
  });

  existing.forEach((item) => {
    const key = String(item.name || "").trim().toLowerCase();
    if (!key || seen.has(key)) return;
    options.push({ value: item._id, label: item.name, hint: "Added" });
  });

  return options;
}

export function districtChoices(stateName: string, existing: { _id: string; name: string }[]): LocationOption[] {
  const packaged = districtsByState.get(stateName.trim().toLowerCase()) || [];
  const byName = new Map<string, { _id: string; name: string }>();
  existing.forEach((item) => {
    const key = String(item.name || "").trim().toLowerCase();
    if (key && !byName.has(key)) byName.set(key, item);
  });

  return packaged.map((name) => {
    const found = byName.get(name.toLowerCase());
    if (found) return { value: found._id, label: found.name, hint: "Added", fromCatalog: true };
    return { value: `pkg:${stateName}:${name}`, label: name, source: "package", fromCatalog: true };
  });
}

export function allDistrictChoices(
  existing: { _id: string; name: string; stateName: string }[]
): LocationOption[] {
  const byKey = new Map<string, { _id: string; name: string; stateName: string }>();
  existing.forEach((item) => {
    const key = `${item.stateName.trim().toLowerCase()}|${String(item.name || "").trim().toLowerCase()}`;
    if (item.stateName && item.name && !byKey.has(key)) byKey.set(key, item);
  });

  const seen = new Set<string>();
  const options: LocationOption[] = [];
  areas.forEach((area) => {
    area.districts.forEach((name) => {
      const key = `${area.name.toLowerCase()}|${name.toLowerCase()}`;
      seen.add(key);
      const found = byKey.get(key);
      if (found) {
        options.push({
          value: found._id,
          label: found.name,
          hint: `${area.name} · Added`,
          fromCatalog: true,
        });
        return;
      }
      options.push({
        value: `pkg:${area.name}:${name}`,
        label: name,
        hint: area.name,
        source: "package",
        fromCatalog: true,
        parentName: area.name,
      });
    });
  });

  existing.forEach((item) => {
    const key = `${item.stateName.trim().toLowerCase()}|${String(item.name || "").trim().toLowerCase()}`;
    if (!item.name || seen.has(key)) return;
    options.push({
      value: item._id,
      label: item.name,
      hint: item.stateName || "Added",
    });
  });

  return options;
}
