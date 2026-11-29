import { blockCodeText, refId } from "@/lib/refId";

interface PitDetailModalEditProps {
  pit: any;
  editedPit: any;
  setEditedPit: React.Dispatch<React.SetStateAction<any>>;
  allBlocks: any[];
  isLoadingBlocks: boolean;
  editBlockInfo: any;
  isLoadingEditBlock: boolean;
  handleBlockCodeChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleSave: () => void;
  handleCancel: () => void;
}

const inputClass =
  "w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] placeholder:text-gray-400 hover:border-[#c9c4f0] focus:outline-none focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10 transition-all";

function Section({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[#e6e8ee] rounded-[6px] overflow-hidden">
      <div className="flex items-center gap-2.5 px-3 py-2.5 bg-gradient-to-r from-[#faf9ff] to-white border-b border-[#eef0f3]">
        <span className="shrink-0 w-7 h-7 rounded-[6px] bg-[#6B5FCF]/10 text-[#6B5FCF] flex items-center justify-center">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <p className="text-[11px] text-gray-500 truncate">{description}</p>
        </div>
      </div>
      <div className="p-3 space-y-3">{children}</div>
    </div>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-gray-700">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </span>
        {hint && <span className="text-[10px] text-gray-400">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

function AdornedInput({
  prefix,
  suffix,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { prefix?: string; suffix?: string }) {
  return (
    <div className="relative">
      {prefix && (
        <span className="absolute left-0 inset-y-0 flex items-center pl-3 text-[11px] font-semibold text-[#6B5FCF] pointer-events-none">
          {prefix}
        </span>
      )}
      <input {...props} className={`${inputClass} ${prefix ? "pl-11" : ""} ${suffix ? "pr-9" : ""}`} />
      {suffix && (
        <span className="absolute right-0 inset-y-0 flex items-center pr-3 text-xs text-gray-400 pointer-events-none">
          {suffix}
        </span>
      )}
    </div>
  );
}

export function PitDetailModalEdit({
  editedPit,
  setEditedPit,
  allBlocks,
  isLoadingBlocks,
  editBlockInfo,
  isLoadingEditBlock,
  handleBlockCodeChange,
  handleSave,
  handleCancel,
}: PitDetailModalEditProps) {
  const blockId = refId(editedPit.blockcode);
  const codeText = blockCodeText(editedPit.blockcode);
  const selectedBlockId =
    allBlocks.find((b) => b._id === blockId || b.code === codeText)?._id ||
    blockId ||
    "";

  return (
    <div className="space-y-3 pb-2">
      <Section
        title="Basic Information"
        description="Name used to identify this pit on the map"
        icon="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
      >
        <Field label="Pit Name" required>
          <input
            type="text"
            value={editedPit.name}
            onChange={(e) => setEditedPit({ ...editedPit, name: e.target.value })}
            className={inputClass}
            placeholder="Enter pit name"
          />
        </Field>
      </Section>

      <Section
        title="Location"
        description="Exact GPS position of the pit"
        icon="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0zM15 11a3 3 0 11-6 0 3 3 0 016 0z"
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Latitude" required>
            <AdornedInput
              prefix="LAT"
              type="number"
              step="0.000001"
              value={editedPit.latitude}
              onChange={(e) => setEditedPit({ ...editedPit, latitude: parseFloat(e.target.value) })}
              placeholder="0.000000"
            />
          </Field>
          <Field label="Longitude" required>
            <AdornedInput
              prefix="LNG"
              type="number"
              step="0.000001"
              value={editedPit.longitude}
              onChange={(e) => setEditedPit({ ...editedPit, longitude: parseFloat(e.target.value) })}
              placeholder="0.000000"
            />
          </Field>
        </div>
      </Section>

      <Section
        title="Specifications"
        description="Physical measurements and road placement"
        icon="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Depth" required>
            <AdornedInput
              suffix="m"
              type="number"
              step="0.1"
              value={editedPit.depth}
              onChange={(e) => setEditedPit({ ...editedPit, depth: parseFloat(e.target.value) })}
            />
          </Field>
          <Field label="Road Offset">
            <AdornedInput
              suffix="m"
              type="number"
              step="0.1"
              value={editedPit.roadoffset}
              onChange={(e) => setEditedPit({ ...editedPit, roadoffset: parseFloat(e.target.value) })}
            />
          </Field>
          <Field label="Chainage Number" hint="Optional">
            <input
              type="text"
              value={editedPit.chainageNumber}
              onChange={(e) => setEditedPit({ ...editedPit, chainageNumber: e.target.value })}
              className={inputClass}
              placeholder="e.g. 12+500"
            />
          </Field>
          <Field label="Roadside">
            <div className="grid grid-cols-2 gap-1 p-1 h-10 bg-[#f6f7f9] border border-[#e6e8ee] rounded-[6px]">
              {[
                { value: "LHS", label: "Left (LHS)" },
                { value: "RHS", label: "Right (RHS)" },
              ].map((opt) => {
                const active = editedPit.roadside === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setEditedPit({ ...editedPit, roadside: opt.value })}
                    className={`text-xs font-semibold rounded-[6px] transition-all ${
                      active
                        ? "bg-white text-[#6B5FCF] shadow-sm border border-[#6B5FCF]/30"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </Field>
        </div>
      </Section>

      <Section
        title="Block Assignment"
        description="Administrative block this pit belongs to"
        icon="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
      >
        <Field label="Block Code">
          <div className="relative">
            <select
              name="blockcode"
              value={selectedBlockId}
              onChange={handleBlockCodeChange}
              disabled={isLoadingBlocks}
              className={`${inputClass} appearance-none pr-9 disabled:bg-[#f6f7f9] disabled:text-gray-400`}
            >
              <option value="">{isLoadingBlocks ? "Loading blocks..." : "Select block code"}</option>
              {allBlocks.map((block: any) => (
                <option key={block._id} value={block._id}>
                  {block.code}
                </option>
              ))}
            </select>
            <svg
              className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </Field>

        {isLoadingEditBlock ? (
          <div className="p-3 rounded-[6px] border border-[#e6e8ee] bg-[#fafbfc] animate-pulse space-y-2">
            <div className="h-3 bg-gray-200 rounded-[6px] w-1/3" />
            <div className="h-3 bg-gray-200 rounded-[6px] w-2/3" />
          </div>
        ) : editBlockInfo ? (
          <div className="rounded-[6px] border border-[#e6e8ee] overflow-hidden">
            <div className="grid grid-cols-3 divide-x divide-[#eef0f3]">
              {[
                ["State", editBlockInfo.region?.name, "bg-violet-500"],
                ["District", editBlockInfo.province?.name, "bg-sky-500"],
                ["Block", editBlockInfo.block?.name, "bg-emerald-500"],
              ].map(([label, value, dot]) => (
                <div key={label} className="px-3 py-2 min-w-0 bg-[#fafbfc]">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                    <span className="text-[11px] text-gray-500">{label}</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5 truncate">{value || "N/A"}</p>
                </div>
              ))}
            </div>
            {editBlockInfo.block?.description && (
              <div className="px-3 py-2 border-t border-[#eef0f3] text-xs text-gray-600">
                {editBlockInfo.block.description}
              </div>
            )}
          </div>
        ) : codeText ? (
          <div className="flex items-start gap-2.5 p-3 rounded-[6px] border border-amber-200 bg-amber-50/60">
            <span className="shrink-0 w-7 h-7 rounded-[6px] bg-amber-100 text-amber-600 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.998-.833-2.732 0L4.282 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-800">Block information unavailable</p>
              <p className="text-xs text-gray-600 mt-0.5">
                Details for <span className="font-mono text-[11px] break-all">{codeText}</span> couldn't be loaded.
              </p>
            </div>
          </div>
        ) : null}
      </Section>

      <div className="sticky bottom-0 -mx-4 -mb-4 px-4 py-2.5 bg-white/90 backdrop-blur border-t border-[#eef0f3] flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleCancel}
          className="h-9 px-4 text-sm font-semibold text-gray-700 bg-white border border-[#e6e8ee] rounded-[6px] hover:bg-[#f6f7f9] hover:border-gray-300 transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="h-9 px-4 text-sm font-semibold text-white rounded-[6px] bg-gradient-to-r from-[#6B5FCF] to-indigo-500 shadow-md shadow-indigo-200 hover:from-[#5a4fbf] hover:to-indigo-600 transition-all"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}
