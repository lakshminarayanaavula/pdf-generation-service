import React, { useEffect, useRef, useState } from 'react';
import { FileText, Download, Eye, Settings2, Upload, Save, RotateCcw, FolderOpen, ChevronDown, Cloud, Loader2, FileCode, Database } from 'lucide-react';
import { usePDF } from '@react-pdf/renderer';
import { useInvoiceStore, DocumentType } from '../store/invoiceStore';
import { InvoicePDF } from './pdf/InvoicePDF';
import { PageSize, InvoiceTemplate } from '../types/invoice';
import { downloadJson, readJsonFile, pickFile } from '../utils/fileUtils';
import { createDefaultTemplateForType } from '../utils/defaults';
import { generatePdfOnServer, downloadBlob, fetchDocumentDetailsByType, generateXslFromTemplate, downloadPdfWithTemplate, debugPdfGeneration } from '../api/invoiceApi';
import { ServerTemplateModal } from './ServerTemplateModal';

export function Toolbar() {
  const { template, data, updateTemplate, setShowPdfPreview, loadTemplate, resetTemplate, documentType, setDocumentType, updateData } =
    useInvoiceStore();

  const pageSizes: PageSize[] = ['A4', 'LETTER', 'LEGAL'];
  const documentTypes: DocumentType[] = ['INVOICE', 'SALES_ORDER', 'PAYMENT_RECEIPT', 'EMPTY'];
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [showServerModal, setShowServerModal] = useState(false);
  const [serverPdfBusy, setServerPdfBusy] = useState(false);
  const [serverPdfError, setServerPdfError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [xslBusy, setXslBusy] = useState(false);
  const [fopPdfBusy, setFopPdfBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const [instance, updatePdf] = usePDF({
    document: <InvoicePDF template={template} data={data} />,
  });

  useEffect(() => {
    updatePdf(<InvoicePDF template={template} data={data} />);
  }, [template, data]);

  // Load data from server on mount
  useEffect(() => {
    async function loadInitialData() {
      console.log('Initial load - documentType:', documentType);
      if (documentType !== 'EMPTY') {
        setDataLoading(true);
        try {
          console.log('Fetching data for:', documentType);
          const newData = await fetchDocumentDetailsByType(documentType);
          console.log('Initial data loaded:', newData);
          console.log('Top-level keys:', Object.keys(newData));
          if (newData.invoice) {
            const inv = newData.invoice as Record<string, unknown>;
            console.log('invoice keys:', Object.keys(inv));
            if (inv.billItems) {
              console.log('billItems found, count:', (inv.billItems as unknown[]).length);
            } else {
              console.log('NO billItems in invoice!');
            }
          } else {
            console.log('NO invoice object in data!');
          }
          updateData(newData);
        } catch (e) {
          console.error('Failed to load initial data:', e);
        } finally {
          setDataLoading(false);
        }
      }
    }
    loadInitialData();
  }, []); // Run once on mount

  // Close menu on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setTemplateMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function handleSaveTemplate() {
    downloadJson(template, `${template.name.replace(/\s+/g, '_') || 'template'}.invoice.json`);
    setTemplateMenuOpen(false);
  }

  async function handleLoadTemplate() {
    setTemplateMenuOpen(false);
    setImportError(null);
    const file = await pickFile('.json,.invoice.json');
    if (!file) return;
    try {
      const loaded = await readJsonFile<InvoiceTemplate>(file);
      // Basic validation
      if (!loaded.header || !loaded.footer || !Array.isArray(loaded.sections)) {
        throw new Error('File does not look like a valid invoice template');
      }
      loadTemplate(loaded);
    } catch (e) {
      setImportError((e as Error).message);
      setTimeout(() => setImportError(null), 5000);
    }
  }

  function handleResetTemplate() {
    if (confirm('Reset to the default template? All current changes will be lost.')) {
      resetTemplate();
    }
    setTemplateMenuOpen(false);
  }

  async function handleServerPdf() {
    setServerPdfBusy(true);
    setServerPdfError(null);
    try {
      const blob = await generatePdfOnServer(template, data);
      const fileName = `${template.name.replace(/\s+/g, '_') || 'invoice'}.pdf`;
      downloadBlob(blob, fileName);
    } catch (e) {
      setServerPdfError((e as Error).message);
      setTimeout(() => setServerPdfError(null), 6000);
    } finally {
      setServerPdfBusy(false);
    }
  }

  async function handleDocumentTypeChange(type: DocumentType) {
    setDocumentType(type);
    loadTemplate(createDefaultTemplateForType(type));
    setDataLoading(true);
    try {
      const newData = await fetchDocumentDetailsByType(type);
      console.log('Loaded data for type', type, ':', newData);
      console.log('Data keys:', Object.keys(newData));
      if (newData.invoice) {
        console.log('invoice keys:', Object.keys(newData.invoice as Record<string, unknown>));
        const invoice = newData.invoice as Record<string, unknown>;
        if (invoice.billItems) {
          console.log('billItems count:', (invoice.billItems as unknown[]).length);
        }
      }
      updateData(newData);
    } catch (e) {
      setImportError(`Failed to load ${type} data: ${(e as Error).message}`);
      setTimeout(() => setImportError(null), 5000);
    } finally {
      setDataLoading(false);
    }
  }

  async function handleDownloadXsl() {
    setXslBusy(true);
    setTemplateMenuOpen(false);
    try {
      const blob = await generateXslFromTemplate(template);
      const fileName = `${template.name.replace(/\s+/g, '_') || 'template'}.xsl`;
      downloadBlob(blob, fileName);
    } catch (e) {
      setImportError(`XSL generation failed: ${(e as Error).message}`);
      setTimeout(() => setImportError(null), 5000);
    } finally {
      setXslBusy(false);
    }
  }

  async function handleFopPdf() {
    setFopPdfBusy(true);
    try {
      // Pass current data directly to avoid model class deserialization issues
      console.log('FOP PDF - Sending data:', JSON.stringify(data, null, 2));
      console.log('FOP PDF - Data keys:', Object.keys(data));
      const blob = await downloadPdfWithTemplate(template, documentType, data);
      const fileName = `${template.name.replace(/\s+/g, '_') || 'document'}_${documentType.toLowerCase()}.pdf`;
      downloadBlob(blob, fileName);
    } catch (e) {
      setImportError(`FOP PDF generation failed: ${(e as Error).message}`);
      setTimeout(() => setImportError(null), 6000);
    } finally {
      setFopPdfBusy(false);
    }
  }

  async function handleDebug() {
    try {
      const result = await debugPdfGeneration(template, documentType, data);
      console.log('=== DEBUG PDF GENERATION ===');
      console.log('Data keys:', result.dataKeys);
      console.log('=== DATA STRUCTURE ===\n', result.structure);
      console.log('=== XSL ===\n', result.xsl);
      console.log('=== XML ===\n', result.xml);
      if (result.error) {
        console.error('Error:', result.error);
      }
      // Also show structure in alert for quick view
      alert(`Data structure:\n${result.structure}\n\nFull debug info logged to console (F12).`);
    } catch (e) {
      console.error('Debug failed:', e);
    }
  }

  const fileName = `${template.name.replace(/\s+/g, '_') || 'invoice'}.pdf`;

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center px-4 gap-3 shrink-0 z-20 shadow-sm">
      {/* Logo + Title */}
      <div className="flex items-center gap-2 mr-1">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <FileText className="w-4 h-4 text-white" />
        </div>
        <span className="font-semibold text-gray-800 text-sm hidden md:block">Invoice Designer</span>
      </div>

      <div className="w-px h-6 bg-gray-200" />

      {/* Template Name */}
      <input
        type="text"
        value={template.name}
        onChange={(e) => updateTemplate({ name: e.target.value })}
        className="text-sm font-medium text-gray-700 bg-transparent border-none outline-none hover:bg-gray-50 focus:bg-gray-50 px-2 py-1 rounded min-w-0 max-w-[200px]"
        placeholder="Template name..."
      />

      <div className="flex-1" />

      {/* Error toasts */}
      {importError && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-200 px-2 py-1 rounded max-w-[200px] truncate">
          {importError}
        </div>
      )}
      {serverPdfError && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-200 px-2 py-1 rounded max-w-[200px] truncate">
          Server PDF: {serverPdfError}
        </div>
      )}

      {/* Page Size */}
      <div className="flex items-center gap-1.5">
        <Settings2 className="w-3.5 h-3.5 text-gray-400" />
        <select
          value={template.pageSize}
          onChange={(e) => updateTemplate({ pageSize: e.target.value as PageSize })}
          className="text-xs border border-gray-200 rounded px-2 py-1 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {pageSizes.map((size) => (
            <option key={size} value={size}>{size}</option>
          ))}
        </select>

        <select
          value={template.orientation}
          onChange={(e) =>
            updateTemplate({ orientation: e.target.value as 'portrait' | 'landscape' })
          }
          className="text-xs border border-gray-200 rounded px-2 py-1 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="portrait">Portrait</option>
          <option value="landscape">Landscape</option>
        </select>
      </div>

      <div className="w-px h-6 bg-gray-200" />

      {/* Document Type Selector */}
      <div className="flex items-center gap-1.5">
        <Database className="w-3.5 h-3.5 text-gray-400" />
        <select
          value={documentType}
          onChange={(e) => handleDocumentTypeChange(e.target.value as DocumentType)}
          disabled={dataLoading}
          className="text-xs border border-gray-200 rounded px-2 py-1 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          title="Select document type to load sample data"
        >
          {documentTypes.map((type) => (
            <option key={type} value={type}>
              {type.replace('_', ' ')}
            </option>
          ))}
        </select>
        {dataLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />}
      </div>

      <div className="w-px h-6 bg-gray-200" />

      {/* Primary color */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-gray-500 hidden md:block">Color</span>
        <input
          type="color"
          value={template.primaryColor}
          onChange={(e) => updateTemplate({ primaryColor: e.target.value })}
          className="w-7 h-7 rounded cursor-pointer border border-gray-200"
          title="Primary color"
        />
      </div>

      <div className="w-px h-6 bg-gray-200" />

      {/* Template Save/Load dropdown */}
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setTemplateMenuOpen((o) => !o)}
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          title="Template file operations"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Template
          <ChevronDown className={`w-3 h-3 transition-transform ${templateMenuOpen ? 'rotate-180' : ''}`} />
        </button>

        {templateMenuOpen && (
          <div className="absolute right-0 top-full mt-1 w-52 bg-white border border-gray-200 rounded-lg shadow-lg z-30 py-1 overflow-hidden">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-3 pt-1.5 pb-1">
              Template File
            </p>

            <button
              onClick={handleSaveTemplate}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
            >
              <Save className="w-3.5 h-3.5 text-gray-400" />
              <div className="text-left">
                <p className="font-medium">Save Template</p>
                <p className="text-[10px] text-gray-400">Download as .invoice.json</p>
              </div>
            </button>

            <button
              onClick={handleLoadTemplate}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-gray-400" />
              <div className="text-left">
                <p className="font-medium">Load Template</p>
                <p className="text-[10px] text-gray-400">Upload .invoice.json file</p>
              </div>
            </button>

            <button
              onClick={handleDownloadXsl}
              disabled={xslBusy}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors disabled:opacity-50"
            >
              <FileCode className="w-3.5 h-3.5 text-gray-400" />
              <div className="text-left">
                <p className="font-medium">{xslBusy ? 'Generating...' : 'Download XSL'}</p>
                <p className="text-[10px] text-gray-400">Export as XSL-FO stylesheet</p>
              </div>
            </button>

            <div className="border-t border-gray-100 my-1" />

            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-3 pt-1.5 pb-1">
              Server
            </p>

            <button
              onClick={() => { setShowServerModal(true); setTemplateMenuOpen(false); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
            >
              <Cloud className="w-3.5 h-3.5 text-gray-400" />
              <div className="text-left">
                <p className="font-medium">Browse Server Templates</p>
                <p className="text-[10px] text-gray-400">Load or save via REST API</p>
              </div>
            </button>

            <div className="border-t border-gray-100 my-1" />

            <button
              onClick={handleResetTemplate}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-500 hover:bg-red-50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <div className="text-left">
                <p className="font-medium">Reset to Default</p>
                <p className="text-[10px] text-red-400">Discard all changes</p>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Preview */}
      <button
        onClick={() => setShowPdfPreview(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
      >
        <Eye className="w-3.5 h-3.5" />
        Preview
      </button>

      {/* Download PDF (client-side) */}
      <a
        href={instance.url ?? '#'}
        download={fileName}
        onClick={(e) => { if (!instance.url) e.preventDefault(); }}
        className="no-underline"
      >
        <button
          disabled={instance.loading || !instance.url}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
        >
          <Download className="w-3.5 h-3.5" />
          {instance.loading ? 'Preparing...' : 'Download PDF'}
        </button>
      </a>

      {/* Server PDF (iText7) */}
      <button
        onClick={handleServerPdf}
        disabled={serverPdfBusy}
        title="Generate PDF server-side using iText7"
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 border border-indigo-300 rounded-lg hover:bg-indigo-50 transition-colors disabled:opacity-60"
      >
        {serverPdfBusy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Cloud className="w-3.5 h-3.5" />
        )}
        {serverPdfBusy ? 'Generating…' : 'Server PDF'}
      </button>

      {/* FOP PDF (Apache FOP) */}
      <button
        onClick={handleFopPdf}
        disabled={fopPdfBusy}
        title="Generate PDF server-side using Apache FOP with selected document type data"
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-700 border border-green-300 rounded-lg hover:bg-green-50 transition-colors disabled:opacity-60"
      >
        {fopPdfBusy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <FileText className="w-3.5 h-3.5" />
        )}
        {fopPdfBusy ? 'Generating…' : 'FOP PDF'}
      </button>

      {/* Debug button */}
      <button
        onClick={handleDebug}
        title="Debug: Log XSL and XML to console"
        className="flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-gray-500 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
      >
        Debug
      </button>

      {/* Server Template Modal */}
      {showServerModal && (
        <ServerTemplateModal onClose={() => setShowServerModal(false)} />
      )}
    </header>
  );
}
