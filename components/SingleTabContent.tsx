
import React, { use, useState } from "react";
import { RxCross2 } from "react-icons/rx";
import FloatingPopup from "./MinimizePopupScreen";

const SingleTabContent: React.FC = () => {
    const [open,setOpen]=useState(false);
    const [selectedData,setSelectedData]=useState({name:"",title:"",titleHeader:"",itemCode:"",vendor:""});
  const data = [
  {
    name: "POP",
    title: "POPODF",
    titleHeader: "POP Header",
    itemCode: "ITM001",
    vendor: "Vendor A",
  },
  {
    name: "ASDAS",
    title: "asdas",
    titleHeader: "ASDAS Header",
    itemCode: "ITM002",
    vendor: "Vendor B",
  },
  {
    name: "GROUP BY",
    title: "Group by",
    titleHeader: "Group Header",
    itemCode: "ITM003",
    vendor: "Vendor C",
  },
  {
    name: "TESTING23",
    title: "3",
    titleHeader: "Testing Header",
    itemCode: "ITM004",
    vendor: "Vendor D",
  },
  {
    name: "TESTGRP11",
    title: "sadsd",
    titleHeader: "Test Group Header",
    itemCode: "ITM005",
    vendor: "Vendor E",
  },
  {
    name: "POP & ODF",
    title: "pop & odf",
    titleHeader: "POP & ODF Header",
    itemCode: "ITM006",
    vendor: "Vendor F",
  },
  {
    name: "POP",
    title: "POPODF",
    titleHeader: "POP Header",
    itemCode: "ITM001",
    vendor: "Vendor A",
  },
  {
    name: "ASDAS",
    title: "asdas",
    titleHeader: "ASDAS Header",
    itemCode: "ITM002",
    vendor: "Vendor B",
  },
  {
    name: "GROUP BY",
    title: "Group by",
    titleHeader: "Group Header",
    itemCode: "ITM003",
    vendor: "Vendor C",
  },
  {
    name: "TESTING23",
    title: "3",
    titleHeader: "Testing Header",
    itemCode: "ITM004",
    vendor: "Vendor D",
  },
  {
    name: "TESTGRP11",
    title: "sadsd",
    titleHeader: "Test Group Header",
    itemCode: "ITM005",
    vendor: "Vendor E",
  },
  {
    name: "POP & ODF",
    title: "pop & odf",
    titleHeader: "POP & ODF Header",
    itemCode: "ITM006",
    vendor: "Vendor F",
  },
];

  return (
    <div
      className="
        mt-4 space-y-4
        max-h-[400px]
        overflow-y-auto
        custom-scrollbar
        hide-scrollbar
        
      "
    >
      {data.map((item, idx) => (
        <div
          key={idx}
          className="bg-white rounded-xl shadow border border-gray-100 p-4"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-gray-800 text-base">
              {item.name}
            </span>
            <div className="flex gap-2 items-center">
              <button
                className="w-7 h-7 flex items-center justify-center rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-600"
                title="Info"
                onClick={() => {
                  setSelectedData(item);
                  setOpen(true);
                }
            }
              >
                <svg
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="9" cy="9" r="8" />
                  <line x1="9" y1="13" x2="9" y2="9" />
                  <line x1="9" y1="7" x2="9" y2="7" />
                </svg>
              </button>
              <button
                className="w-7 h-7 flex items-center justify-center rounded-full bg-red-50 hover:bg-red-100 text-red-600"
                title="Close"
              >
                <RxCross2 />
              </button>
            </div>
          </div>
          <div className="text-gray-600 text-sm pl-1">{item.title}</div>
        </div>
      ))}

      <FloatingPopup 
        title="View Group Entities" 
        isOpen={open}
        onClose={() => setOpen(false)}
      >
        <div className="p-4">
          <h2 className="text-lg font-bold mb-2">{selectedData.titleHeader}</h2>
          <div>

          <p>{selectedData.itemCode}</p>
          <p>{selectedData.vendor}</p>
          </div>
        </div>
      </FloatingPopup>
    </div>
  );
};

export default SingleTabContent;

