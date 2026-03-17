import React, { useState } from 'react';
import { X, Download, Loader2 } from 'lucide-react';
import { PDFViewer, pdf } from '@react-pdf/renderer';
import { useInvoiceStore } from '../store/invoiceStore';
import { InvoicePDF } from './pdf/InvoicePDF';

export function PdfPreviewModal() {
  const { template, data, showPdfPreview, setShowPdfPreview } = useInvoiceStore();
  const [downloading, setDownloading] = useState(false);

  if (!showPdfPreview) return null;

  const fileName = `${template.name.replace(/\s+/g, '_') || 'invoice'}.pdf`;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await pdf(<InvoicePDF template={template} data={data} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={() => setShowPdfPreview(false)}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-[90vw] h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 shrink-0">
          <h2 className="font-semibold text-gray-800">PDF Preview</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {downloading ? 'Generating...' : 'Download PDF'}
            </button>
            <button
              onClick={() => setShowPdfPreview(false)}
              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PDF Viewer */}
        <div className="flex-1 overflow-hidden">
          <PDFViewer width="100%" height="100%" showToolbar={false}>
            <InvoicePDF template={template} data={data} />
          </PDFViewer>
        </div>
      </div>
    </div>
  );
}
