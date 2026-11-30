import React, { useState } from "react";
import { Info, X } from "lucide-react";
import { SpecCards } from "./DetailBits";

type LibraryItem = {
  name: string;
  title: string;
  titleHeader: string;
  itemCode: string;
  vendor: string;
};

const data: LibraryItem[] = [
  { name: "POP", title: "POPODF", titleHeader: "POP Header", itemCode: "ITM001", vendor: "Vendor A" },
  { name: "ASDAS", title: "asdas", titleHeader: "ASDAS Header", itemCode: "ITM002", vendor: "Vendor B" },
  { name: "GROUP BY", title: "Group by", titleHeader: "Group Header", itemCode: "ITM003", vendor: "Vendor C" },
  { name: "TESTING23", title: "3", titleHeader: "Testing Header", itemCode: "ITM004", vendor: "Vendor D" },
  { name: "TESTGRP11", title: "sadsd", titleHeader: "Test Group Header", itemCode: "ITM005", vendor: "Vendor E" },
  { name: "POP & ODF", title: "pop & odf", titleHeader: "POP & ODF Header", itemCode: "ITM006", vendor: "Vendor F" },
];

const SingleTabContent: React.FC = () => {
  const [selected, setSelected] = useState<LibraryItem | null>(null);

  if (selected) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="text-[12px] font-semibold text-[#6B5FCF] hover:text-[#534686]"
        >
          Back to list
        </button>
        <div>
          <p className="truncate text-sm font-semibold text-gray-900">{selected.name}</p>
          <p className="truncate text-[11px] text-gray-500">{selected.titleHeader}</p>
        </div>
        <SpecCards
          items={[
            { label: "Title", value: selected.title },
            { label: "Item code", value: selected.itemCode },
            { label: "Vendor", value: selected.vendor },
            { label: "Header", value: selected.titleHeader },
          ]}
        />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {data.map((item) => (
        <article key={`${item.itemCode}-${item.name}`} className="rounded-[6px] border border-[#e6e8ee] bg-white px-3 py-2.5">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-900">{item.name}</p>
              <p className="truncate text-[11px] text-gray-500">{item.title}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(item)}
              className="grid h-7 w-7 place-items-center rounded-[6px] text-gray-500 hover:bg-[#f6f7f9] hover:text-[#6B5FCF]"
              aria-label="View details"
              title="Details"
            >
              <Info size={15} />
            </button>
            <button
              type="button"
              className="grid h-7 w-7 place-items-center rounded-[6px] text-gray-400 hover:bg-red-50 hover:text-red-600"
              aria-label="Remove"
              title="Remove"
            >
              <X size={15} />
            </button>
          </div>
        </article>
      ))}
    </div>
  );
};

export default SingleTabContent;
