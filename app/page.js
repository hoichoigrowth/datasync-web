'use client';

import { useState, useRef } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';

const CURRENCY_MAP = {
  USD: { name: 'US Dollar' },
  GBP: { name: 'British Pound' },
  MYR: { name: 'Malaysian Ringgit' },
  SGD: { name: 'Singapore Dollar' },
  AED: { name: 'UAE Dirham' },
  SAR: { name: 'Saudi Riyal' },
  AUD: { name: 'Australian Dollar' },
  CAD: { name: 'Canadian Dollar' },
  INR: { name: 'Indian Rupee' },
  BDT: { name: 'Bangladeshi Taka' },
};

const COLORS = ['#3498db', '#2ecc71', '#e74c3c', '#f39c12', '#9b59b6', '#1abc9c', '#e67e22', '#34495e', '#16a085', '#c0392b'];

export default function Home() {
  const [preview, setPreview] = useState(null);   // { rows, totalRows, columns }
  const [result, setResult] = useState(null);
  const [fileName, setFileName] = useState('');
  const [processing, setProcessing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedMarkets, setSelectedMarkets] = useState(['INR', 'BDT', 'USD']);
  const [lowercaseEmails, setLowercaseEmails] = useState(true);
  const fileRef = useRef(null);     // keep the File object for /process

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    setPreview(null);
    fileRef.current = file;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`/api/upload`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      setPreview(data);
    } catch (err) {
      alert('Failed to upload/parse file: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleProcess = async () => {
    if (!fileRef.current) return;
    setProcessing(true);
    try {
      const fd = new FormData();
      fd.append('file', fileRef.current);
      fd.append('markets', selectedMarkets.join(','));
      fd.append('lowercaseEmails', String(lowercaseEmails));
      const res = await fetch(`/api/process`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Processing failed');
      const data = await res.json();
      setResult(data);
    } catch (err) {
      alert('Processing error: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const toggleMarket = (m) => {
    setSelectedMarkets((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  const downloadCSV = () => {
    if (!result) return;
    const csv = Papa.unparse(result.processed);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'processed_data.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadXLSX = () => {
    if (!result) return;
    const ws = XLSX.utils.json_to_sheet(result.processed);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Processed');
    XLSX.writeFile(wb, 'processed_data.xlsx');
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="gradient-bg text-white px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">DataSync Pro</h1>
        <nav className="flex gap-6 text-sm">
          <span className="text-blue-400 font-semibold">Dashboard</span>
          <span className="text-gray-400">Analytics</span>
          <span className="text-gray-400">Campaigns</span>
        </nav>
        <span className="bg-blue-500 px-4 py-1.5 rounded-full text-sm font-medium">Premium Plan</span>
      </header>

      {/* Hero */}
      <div className="gradient-bg text-white text-center py-10 px-4">
        <h2 className="text-4xl font-bold mb-3">PI Data Processing for Targeting</h2>
        <p className="text-gray-300 text-lg max-w-2xl mx-auto">
          Upload your customer data, process phone numbers by market, view country splits &amp; validation stats, and download clean results.
        </p>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Upload + Options */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* File Upload */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Upload Data</h3>
            <label className="block border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 transition-colors">
              <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFile} className="hidden" />
              <div className="text-gray-500">
                <svg className="mx-auto h-12 w-12 mb-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="font-medium">{uploading ? 'Uploading...' : 'Click to upload CSV or Excel file'}</p>
                <p className="text-sm text-gray-400 mt-1">Supports .csv, .xlsx, .xls</p>
              </div>
            </label>
            {fileName && preview && (
              <p className="mt-3 text-sm text-green-600 font-medium">
                Loaded: {fileName} ({preview.totalRows} rows)
              </p>
            )}
            {preview && preview.rows.length > 0 && (
              <div className="mt-4 overflow-x-auto max-h-48 border rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      {preview.columns.map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-medium text-gray-600">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.slice(0, 5).map((row, i) => (
                      <tr key={i} className="border-t">
                        {preview.columns.map((h, j) => (
                          <td key={j} className="px-3 py-2 text-gray-700">{String(row[h] ?? '')}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Processing Options */}
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Processing Options</h3>
            <p className="text-sm font-medium text-gray-600 mb-2">Select Markets</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {Object.entries(CURRENCY_MAP).map(([code, info]) => (
                <button
                  key={code}
                  onClick={() => toggleMarket(code)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    selectedMarkets.includes(code)
                      ? 'bg-blue-500 text-white border-blue-500'
                      : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-sm mb-4 cursor-pointer">
              <input
                type="checkbox"
                checked={lowercaseEmails}
                onChange={(e) => setLowercaseEmails(e.target.checked)}
                className="rounded"
              />
              Lowercase emails
            </label>

            <button
              onClick={handleProcess}
              disabled={!preview || processing}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-lg transition-colors"
            >
              {processing ? 'Processing...' : 'Process Data'}
            </button>
          </div>
        </div>

        {/* Results */}
        {result && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label: 'Total Rows', value: result.stats.totalRows, color: 'text-gray-700' },
                { label: 'Valid Emails', value: `${result.stats.validEmails} (${result.stats.validEmailPct}%)`, color: 'text-blue-600' },
                { label: 'Valid Phones', value: `${result.stats.validPhones} (${result.stats.validPhonePct}%)`, color: 'text-green-600' },
                { label: 'Internal Emails', value: result.stats.internalEmails, color: 'text-orange-500' },
                { label: 'Processed Records', value: result.stats.processedRecords, color: 'text-purple-600' },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-xl shadow p-4 text-center">
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-sm text-gray-500 mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Country Split Pie */}
              <div className="bg-white rounded-xl shadow p-6">
                <h3 className="text-lg font-semibold mb-4">Country Split (Processed)</h3>
                {result.countrySplit.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={result.countrySplit}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={110}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {result.countrySplit.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-gray-400 text-center py-10">No country data available</p>
                )}
              </div>

              {/* Currency Split Bar */}
              <div className="bg-white rounded-xl shadow p-6">
                <h3 className="text-lg font-semibold mb-4">Currency Distribution (Raw Data)</h3>
                {result.currencySplit.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={result.currencySplit}>
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#3498db" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-gray-400 text-center py-10">No currency data available</p>
                )}
              </div>
            </div>

            {/* Validity Breakdown */}
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="text-lg font-semibold mb-4">Data Validity Breakdown</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-500 mb-2">Email Validity</p>
                  <div className="w-full bg-gray-200 rounded-full h-6 overflow-hidden">
                    <div
                      className="bg-blue-500 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold transition-all"
                      style={{ width: `${result.stats.validEmailPct}%` }}
                    >
                      {result.stats.validEmailPct}%
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{result.stats.validEmails} of {result.stats.totalRows} emails are valid</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-2">Phone Validity</p>
                  <div className="w-full bg-gray-200 rounded-full h-6 overflow-hidden">
                    <div
                      className="bg-green-500 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold transition-all"
                      style={{ width: `${result.stats.validPhonePct}%` }}
                    >
                      {result.stats.validPhonePct}%
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{result.stats.validPhones} of {result.stats.totalRows} phones are valid</p>
                </div>
              </div>
            </div>

            {/* Processed Data Table + Download */}
            <div className="bg-white rounded-xl shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Processed Data ({result.processed.length} records)</h3>
                <div className="flex gap-3">
                  <button
                    onClick={downloadCSV}
                    className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                  >
                    Download CSV
                  </button>
                  <button
                    onClick={downloadXLSX}
                    className="bg-green-500 hover:bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                  >
                    Download XLSX
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto max-h-96 border rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">#</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Email</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Phone</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.processed.slice(0, 200).map((row, i) => (
                      <tr key={i} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-2 text-gray-400">{i + 1}</td>
                        <td className="px-4 py-2 text-gray-700">{row.Email}</td>
                        <td className="px-4 py-2 text-gray-700 font-mono">{row.Phone}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {result.processed.length > 200 && (
                  <p className="text-center text-sm text-gray-400 py-3">
                    Showing 200 of {result.processed.length} records. Download for full data.
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="gradient-bg text-white text-center py-4 mt-8">
        <p className="text-sm text-gray-400">DataSync Pro &copy; 2025 &middot; Terms of Service &middot; Privacy Policy</p>
      </footer>
    </div>
  );
}
