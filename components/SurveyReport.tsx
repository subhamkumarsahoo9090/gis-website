'use client';

import React, { useState, useMemo } from 'react';
import { formatWhen } from '@/utils/formatDate';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  FileSpreadsheet,
  Settings,
  Database,
} from 'lucide-react';

/* ----------------------------------
   Column Configuration
---------------------------------- */
const COLUMN_CONFIG = [
  { key: 'district', label: 'District' },
  { key: 'block', label: 'Block' },
  { key: 'gp_name', label: 'GP Name' },
  { key: 'gp_network_id', label: 'GP Network ID' },
  { key: 'device', label: 'Device' },
  { key: 'name', label: 'Name' },
  { key: 'location_type', label: 'Loc Type' },
  { key: 'available', label: 'Status' },
  { key: 'make_model', label: 'Make/Model' },
  { key: 'available_port', label: 'Free Ports' },
];

/* ----------------------------------
   Mock Data Generator
---------------------------------- */
const generateMockData = () =>
  Array.from({ length: 65 }, (_, i) => ({
    district: ['North', 'South', 'East', 'West'][i % 4],
    block: `Block-${Math.floor(i / 10) + 1}`,
    gp_name: `Gram Panchayat ${i + 1}`,
    gp_network_id: `GP-ID-${1000 + i}`,
    device: i % 2 === 0 ? 'OLT' : 'Switch',
    name: `Node-${i + 1}`,
    location_type: i % 3 === 0 ? 'Indoor' : 'Outdoor',
    available: i % 5 === 0 ? 'Down' : 'Up',
    make_model: i % 2 === 0 ? 'Cisco 2960' : 'Nokia 7360',
    available_port: 6,
    created_on: formatWhen(new Date(2023, 11, i + 1)),
  }));

/* ----------------------------------
   Component
---------------------------------- */
const SurveyReport = () => {
  const [data] = useState(generateMockData());
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [exporting, setExporting] = useState(false);

  /* ----------------------------------
     Filtering
  ---------------------------------- */
  const filteredData = useMemo(() => {
    return data.filter((item) =>
      Object.values(item).some((val) =>
        val?.toString().toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  }, [data, searchTerm]);

  /* ----------------------------------
     Pagination
  ---------------------------------- */
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  /* ----------------------------------
     Excel Export (FIXED)
  ---------------------------------- */
  const handleExport = async () => {
    try {
      setExporting(true);

      const writeExcelFile = (await import('write-excel-file/browser')).default;
      const headers = filteredData[0] ? Object.keys(filteredData[0]) : [];
      const sheetData = [
        headers,
        ...filteredData.map((row) =>
          headers.map((key) => (row as Record<string, unknown>)[key] ?? '')
        ),
      ];

      await writeExcelFile(sheetData, { sheet: 'Infrastructure Data' }).toFile(
        `GP_Infras_Report_${new Date().toISOString().slice(0, 10)}.xlsx`
      );
    } catch (err) {
      console.error('Excel export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  /* ----------------------------------
     UI
  ---------------------------------- */
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-[1400px] mx-auto bg-white rounded-2xl shadow border">
        {/* Header */}
        <div className="p-6 flex flex-wrap gap-4 justify-between items-center border-b">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-3 rounded-xl">
              <Database className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">
                GP Infrastructure Database
              </h1>
              <p className="text-sm text-slate-500">
                Network Asset Tracking
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search..."
                className="pl-9 pr-4 py-2 border rounded-xl"
              />
            </div>

            <button
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-xl disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {exporting ? 'Exporting...' : 'Download Excel'}
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead className="bg-slate-100 text-xs uppercase">
              <tr>
                {COLUMN_CONFIG.map((col) => (
                  <th key={col.key} className="px-4 py-3 text-left">
                    {col.label}
                  </th>
                ))}
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.map((item, i) => (
                <tr
                  key={i}
                  className="border-t hover:bg-slate-50"
                >
                  <td className="px-4 py-3 font-medium">
                    {item.district}
                  </td>
                  <td className="px-4 py-3">{item.block}</td>
                  <td className="px-4 py-3">{item.gp_name}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {item.gp_network_id}
                  </td>
                  <td className="px-4 py-3">{item.device}</td>
                  <td className="px-4 py-3">{item.name}</td>
                  <td className="px-4 py-3">{item.location_type}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-bold ${
                        item.available === 'Up'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {item.available}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {item.make_model}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {item.available_port}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Settings className="w-4 h-4 text-slate-400" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 flex justify-between items-center border-t">
          <span className="text-sm text-slate-500">
            Page {currentPage} of {totalPages}
          </span>

          <div className="flex gap-1">
            <button onClick={() => goToPage(1)} disabled={currentPage === 1}>
              <ChevronsLeft />
            </button>
            <button
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft />
            </button>
            <button
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <ChevronRight />
            </button>
            <button
              onClick={() => goToPage(totalPages)}
              disabled={currentPage === totalPages}
            >
              <ChevronsRight />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SurveyReport;
