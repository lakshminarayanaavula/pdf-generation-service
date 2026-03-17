import React, { useState, useEffect } from 'react';
import {
  Upload,
  Download,
  Cloud,
  Loader2,
  Archive,
  CheckCircle2,
  FileText,
  AlertCircle,
  Network,
  Braces,
} from 'lucide-react';
import { useInvoiceStore } from '../store/invoiceStore';
import { downloadJson, readJsonFile, pickFile } from '../utils/fileUtils';
import { DataTreeView } from './DataTreeView';
import {
  fetchRecords,
  fetchRecordByType,
  importJson,
  type RecordSummary,
  exportDataAsGz,
  uploadGzFile,
  downloadPdfFromGz,
  downloadBlob,
  GzFileRecord,
} from '../api/invoiceApi';

export function DataTab() {
  const { data, updateData } = useInvoiceStore();

  const [dataText, setDataText] = useState(() => JSON.stringify(data, null, 2));
  const [dataError, setDataError] = useState<string | null>(null);
  const [dataViewMode, setDataViewMode] = useState<'tree' | 'json'>('tree');

  // Sync dataText when data changes externally (e.g., from toolbar initial load)
  useEffect(() => {
    setDataText(JSON.stringify(data, null, 2));
  }, [data]);

  // Server records state (browse by type – no file upload)
  const [records, setRecords] = useState<RecordSummary[]>([]);
  const [recordsLoaded, setRecordsLoaded] = useState(false);
  const [fetchingList, setFetchingList] = useState(false);
  const [fetchingData, setFetchingData] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedRecordType, setSelectedRecordType] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveName, setSaveName] = useState('');

  // GZ / XLS state
  const [gzExporting, setGzExporting] = useState(false);
  const [gzUploading, setGzUploading] = useState(false);
  const [uploadedGz, setUploadedGz] = useState<GzFileRecord | null>(null);
  const [pdfTemplateId, setPdfTemplateId] = useState('');
  const [pdfXslFile, setPdfXslFile] = useState<File | null>(null);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [gzError, setGzError] = useState<string | null>(null);

  // ── JSON editor ────────────────────────────────────────────

  function handleDataChange(text: string) {
    setDataText(text);
    try {
      updateData(JSON.parse(text));
      setDataError(null);
    } catch (e) {
      setDataError((e as Error).message);
    }
  }

  async function handleImportData() {
    const file = await pickFile('.json');
    if (!file) return;
    try {
      const parsed = await readJsonFile<Record<string, unknown>>(file);
      updateData(parsed);
      setDataText(JSON.stringify(parsed, null, 2));
      setDataError(null);
    } catch (e) {
      setDataError((e as Error).message);
    }
  }

  // ── Server records (call API: list types, select one, get data – no file browse) ─

  async function handleLoadRecordsList() {
    setFetchingList(true);
    setFetchError(null);
    try {
      const list = await fetchRecords();
      setRecords(list);
      setRecordsLoaded(true);
      if (list.length > 0) setSelectedRecordType(list[0].type);
    } catch (e) {
      setFetchError((e as Error).message);
    } finally {
      setFetchingList(false);
    }
  }

  async function handleFetchRecordData() {
    if (!selectedRecordType) return;
    setFetchingData(true);
    setFetchError(null);
    try {
      const fetched = await fetchRecordByType(selectedRecordType);
      updateData(fetched);
      setDataText(JSON.stringify(fetched, null, 2));
      setDataError(null);
    } catch (e) {
      setFetchError((e as Error).message);
    } finally {
      setFetchingData(false);
    }
  }

  async function handleSaveToServer() {
    setSaving(true);
    setSaveError(null);
    try {
      const echoed = await importJson(data as Record<string, unknown>);
      updateData(echoed);
      setDataText(JSON.stringify(echoed, null, 2));
      setSaveName('');
      setDataError(null);
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  // ── GZ / XLS ───────────────────────────────────────────────

  async function handleExportGz() {
    setGzExporting(true);
    setGzError(null);
    try {
      const blob = await exportDataAsGz(data as Record<string, unknown>);
      downloadBlob(blob, 'data.xls.gz');
    } catch (e) {
      setGzError((e as Error).message);
    } finally {
      setGzExporting(false);
    }
  }

  async function handleUploadGz() {
    const file = await pickFile('.gz');
    if (!file) return;
    setGzUploading(true);
    setGzError(null);
    try {
      setUploadedGz(await uploadGzFile(file));
    } catch (e) {
      setGzError((e as Error).message);
    } finally {
      setGzUploading(false);
    }
  }

  async function handleDownloadPdfFromGz() {
    if (!uploadedGz) return;
    setPdfGenerating(true);
    setGzError(null);
    try {
      const opts: { templateId?: number; xslFile?: File } = {};
      if (pdfTemplateId) opts.templateId = parseInt(pdfTemplateId, 10);
      if (pdfXslFile) opts.xslFile = pdfXslFile;
      const blob = await downloadPdfFromGz(uploadedGz.id, opts);
      downloadBlob(blob, `output-${uploadedGz.id}.pdf`);
    } catch (e) {
      setGzError((e as Error).message);
    } finally {
      setPdfGenerating(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* ── Header: import / export / server records ─────────── */}
      <div className="p-3 border-b border-gray-100 space-y-2 shrink-0">
        <p className="text-xs text-gray-500">
          Bind JSON data to templates using{' '}
          <code className="bg-gray-100 px-0.5 rounded">{'{{key.path}}'}</code>.
        </p>

        <div className="flex gap-1.5">
          <button
            onClick={handleImportData}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-gray-600 border border-gray-200 rounded-md hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300 transition-colors"
          >
            <Upload className="w-3 h-3" /> Import JSON
          </button>
          <button
            onClick={() => downloadJson(data, 'invoice-data.json')}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-gray-600 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
          >
            <Download className="w-3 h-3" /> Export JSON
          </button>
        </div>

        {/* Server records */}
        <div className="border-t border-gray-100 pt-2 space-y-1.5">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
            <Cloud className="w-3 h-3" /> Server Data Records
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Label (optional)"
              className="flex-1 text-xs px-2 py-1 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-400 min-w-0"
            />
            <button
              onClick={handleSaveToServer}
              disabled={saving}
              className="shrink-0 flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
              Save
            </button>
          </div>
          {saveError && <ErrorBadge message={saveError} />}

          {!recordsLoaded ? (
            <button
              onClick={handleLoadRecordsList}
              disabled={fetchingList}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-indigo-600 border border-indigo-200 rounded-md hover:bg-indigo-50 transition-colors disabled:opacity-60"
            >
              {fetchingList ? <Loader2 className="w-3 h-3 animate-spin" /> : <Cloud className="w-3 h-3" />}
              {fetchingList ? 'Loading…' : 'Browse Records'}
            </button>
          ) : (
            <div className="flex gap-1.5">
              <select
                value={selectedRecordType}
                onChange={(e) => setSelectedRecordType(e.target.value)}
                className="flex-1 text-xs px-2 py-1.5 border border-gray-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-0"
              >
                {records.length === 0 && <option value="">No records</option>}
                {records.map((rec) => (
                  <option key={rec.type} value={rec.type}>
                    {rec.label ?? rec.type}
                  </option>
                ))}
              </select>
              <button
                onClick={handleFetchRecordData}
                disabled={fetchingData || !selectedRecordType}
                title="Load this record's data into the editor"
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-60"
              >
                {fetchingData ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
              </button>
            </div>
          )}
          {fetchError && <ErrorBadge message={fetchError} />}
        </div>
      </div>

      {/* ── Data view: Tree or JSON ─────────────────────────────── */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-2 py-1 border-b border-gray-100">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setDataViewMode('tree')}
            className={`flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded transition-colors ${
              dataViewMode === 'tree' ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            <Network className="w-3 h-3" /> Tree
          </button>
          <button
            type="button"
            onClick={() => setDataViewMode('json')}
            className={`flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded transition-colors ${
              dataViewMode === 'json' ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            <Braces className="w-3 h-3" /> JSON
          </button>
        </div>
      </div>
      {dataError && (
        <div className="mx-3 mt-2 shrink-0 flex items-start gap-1.5 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-600">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span className="break-all">{dataError}</span>
        </div>
      )}
      {dataViewMode === 'tree' ? (
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <DataTreeView data={data as Record<string, unknown>} />
        </div>
      ) : (
        <textarea
          value={dataText}
          onChange={(e) => handleDataChange(e.target.value)}
          className="flex-1 min-h-0 p-3 font-mono text-xs text-gray-700 bg-gray-50 resize-none outline-none focus:bg-white border-none"
          spellCheck={false}
        />
      )}

      {/* ── GZ / XLS panel ─────────────────────────────────────── */}
      <div className="shrink-0 border-t border-gray-200 p-3 space-y-1.5 bg-white">
        <div className="flex items-center gap-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
          <Archive className="w-3 h-3" /> GZ / XLS
        </div>

        <div className="flex gap-1.5">
          <button
            onClick={handleExportGz}
            disabled={gzExporting}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs font-medium text-gray-600 border border-gray-200 rounded-md hover:bg-green-50 hover:text-green-700 hover:border-green-300 transition-colors disabled:opacity-60"
          >
            {gzExporting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
            Export .gz
          </button>
          <button
            onClick={handleUploadGz}
            disabled={gzUploading}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs font-medium text-gray-600 border border-gray-200 rounded-md hover:bg-orange-50 hover:text-orange-700 hover:border-orange-300 transition-colors disabled:opacity-60"
          >
            {gzUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
            Upload .gz
          </button>
        </div>

        {uploadedGz && (
          <div className="flex items-center gap-1 text-[10px] text-green-700 bg-green-50 border border-green-200 rounded px-2 py-1">
            <CheckCircle2 className="w-3 h-3 shrink-0" />
            <span className="truncate flex-1">#{uploadedGz.id} – {uploadedGz.filename}</span>
            <button
              onClick={() => { setUploadedGz(null); setPdfXslFile(null); setPdfTemplateId(''); }}
              className="text-gray-400 hover:text-gray-600 shrink-0 ml-1 leading-none"
            >×</button>
          </div>
        )}

        {uploadedGz && (
          <div className="space-y-1.5">
            <p className="text-[10px] text-gray-400 font-medium">PDF template source:</p>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={pdfTemplateId}
                onChange={(e) => setPdfTemplateId(e.target.value)}
                placeholder="Template ID"
                min={1}
                className="flex-1 text-xs px-2 py-1 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-400 min-w-0"
              />
              <span className="text-[10px] text-gray-300 shrink-0">or</span>
              <button
                onClick={async () => { const f = await pickFile('.xsl,.xslt'); if (f) setPdfXslFile(f); }}
                className={`shrink-0 flex items-center gap-1 px-2 py-1 text-[10px] font-medium border rounded-md transition-colors ${
                  pdfXslFile ? 'text-blue-700 border-blue-300 bg-blue-50' : 'text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <FileText className="w-3 h-3" />
                {pdfXslFile ? 'XSL ✓' : 'XSL…'}
              </button>
            </div>
            <button
              onClick={handleDownloadPdfFromGz}
              disabled={pdfGenerating || (!pdfTemplateId && !pdfXslFile)}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {pdfGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
              Download PDF
            </button>
          </div>
        )}

        {gzError && <ErrorBadge message={gzError} />}
      </div>
    </div>
  );
}

function ErrorBadge({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-1 text-[10px] text-red-600 bg-red-50 border border-red-100 rounded p-1.5">
      <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
      <span className="break-all">{message}</span>
    </div>
  );
}
