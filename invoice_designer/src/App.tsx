import React from 'react';
import { Toolbar } from './components/Toolbar';
import { ElementsSidebar } from './components/ElementsSidebar';
import { InvoiceCanvas } from './components/canvas/InvoiceCanvas';
import { PropertiesPanel } from './components/PropertiesPanel';
import { PdfPreviewModal } from './components/PdfPreviewModal';

export default function App() {
  return (
    <div className="h-screen flex flex-col bg-gray-100 overflow-hidden">
      {/* Top Toolbar */}
      <Toolbar />

      {/* Main 3-column layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar: Elements + Data */}
        <ElementsSidebar />

        {/* Center: Invoice Canvas */}
        <InvoiceCanvas />

        {/* Right: Properties Panel — select an element (e.g. table) to see its options */}
        <PropertiesPanel />
      </div>

      {/* PDF Preview Modal */}
      <PdfPreviewModal />
    </div>
  );
}
