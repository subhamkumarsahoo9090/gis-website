"use client";

import { useState } from "react";
import { downloadRecordExcel } from "@/utils/downloadUtils";

export function RecordDownloadButton({ data, fileName }: { data: any; fileName: string }) {
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      await downloadRecordExcel(data, fileName);
    } catch (error) {
      console.error("Download failed:", error);
      alert("Download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={download}
      disabled={busy}
      className="h-9 px-4 text-sm font-medium text-gray-700 bg-white border border-[#e6e8ee] rounded-[6px] hover:bg-[#f6f7f9] disabled:opacity-60"
    >
      {busy ? "Saving..." : "Download Excel"}
    </button>
  );
}

export function DetailActionBar({
  record,
  fileName,
  onModify,
}: {
  record?: any;
  fileName?: string;
  onModify?: () => void;
}) {
  if (!record && !onModify) return null;
  const name = fileName || String(record?.name || record?._id || "record");
  return (
    <div className="px-4 py-2.5 border-t border-[#eef0f3] bg-[#f6f7f9] flex items-center justify-end gap-2">
      {record && <RecordDownloadButton data={record} fileName={name} />}
      {onModify && (
        <button
          type="button"
          onClick={onModify}
          className="h-9 px-4 text-sm font-semibold rounded-[6px] text-white bg-gradient-to-r from-[#6B5FCF] to-indigo-500 shadow-md shadow-indigo-200 hover:from-[#5a4fbf] hover:to-indigo-600 transition-all duration-200"
        >
          Modify Details
        </button>
      )}
    </div>
  );
}
