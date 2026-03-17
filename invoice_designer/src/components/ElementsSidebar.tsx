import React from 'react';
import {
  Type,
  Table2,
  Image,
  Minus,
  ArrowUpDown,
  Columns2,
  Columns3,
  Database,
  ChevronRight,
  GitBranch,
} from 'lucide-react';
import { useInvoiceStore, createElement } from '../store/invoiceStore';
import { ElementType } from '../types/invoice';
import { DataTab } from './DataTab';

const ELEMENT_PALETTE: { type: ElementType; label: string; description: string; icon: React.ReactNode }[] = [
  { type: 'text',             label: 'Text Block',        description: 'Paragraph, heading, or label with {{variable}} binding', icon: <Type className="w-4 h-4" /> },
  { type: 'conditional-text', label: 'Conditional Text',  description: 'Show different text based on data conditions (if/switch)', icon: <GitBranch className="w-4 h-4" /> },
  { type: 'table',            label: 'Data Table',        description: 'Dynamic table bound to an array in your data',           icon: <Table2 className="w-4 h-4" /> },
  { type: 'image',            label: 'Image / Logo',      description: 'Upload an image or paste a URL',                         icon: <Image className="w-4 h-4" /> },
  { type: 'divider',          label: 'Horizontal Rule',   description: 'Decorative divider line between sections',               icon: <Minus className="w-4 h-4" /> },
  { type: 'spacer',           label: 'Spacer',            description: 'Empty vertical space',                                   icon: <ArrowUpDown className="w-4 h-4" /> },
  { type: 'two-column',       label: 'Two Columns',       description: 'Side-by-side content columns',                           icon: <Columns2 className="w-4 h-4" /> },
  { type: 'multi-column',     label: 'Multi-Column',      description: 'Flexible N-column layout with any elements',             icon: <Columns3 className="w-4 h-4" /> },
];

export function ElementsSidebar() {
  const { activeSidebarTab, setSidebarTab, selectedSection } = useInvoiceStore();
  const addElement = useInvoiceStore((s) => s.addElement);

  function handleAddElement(type: ElementType) {
    const target = selectedSection ?? (useInvoiceStore.getState().template.sections[0]?.id ?? 'header');
    addElement(target, createElement(type));
  }

  return (
    <aside className="w-64 min-w-[16rem] bg-white border-r border-gray-200 flex flex-col shrink-0">
      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setSidebarTab('elements')}
          className={`flex-1 py-2.5 text-xs font-medium transition-colors ${
            activeSidebarTab === 'elements'
              ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          Elements
        </button>
        <button
          onClick={() => setSidebarTab('data')}
          className={`flex-1 py-2.5 text-xs font-medium transition-colors flex items-center justify-center gap-1 ${
            activeSidebarTab === 'data'
              ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Database className="w-3.5 h-3.5" /> Data
        </button>
      </div>

      {activeSidebarTab === 'elements' ? (
        <div className="flex-1 overflow-y-auto p-3">
          {/* Active section hint */}
          <div className="mb-3 px-2 py-1.5 bg-gray-50 rounded-md text-xs text-gray-500">
            {selectedSection ? (
              <>
                <span className="font-medium text-gray-700">Adding to:</span>{' '}
                {selectedSection === 'header'
                  ? 'Header'
                  : selectedSection === 'footer'
                  ? 'Footer'
                  : useInvoiceStore.getState().template.sections.find((s) => s.id === selectedSection)?.label ?? 'Section'}
              </>
            ) : (
              <span className="text-gray-400 italic">Click a section to select it, then add elements</span>
            )}
          </div>

          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">Elements</p>

          <div className="space-y-1">
            {ELEMENT_PALETTE.map(({ type, label, description, icon }) => (
              <button
                key={type}
                onClick={() => handleAddElement(type)}
                disabled={!selectedSection}
                title={description}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left hover:bg-blue-50 hover:text-blue-700 transition-colors group disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="text-gray-400 group-hover:text-blue-500 transition-colors shrink-0">{icon}</span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-700 group-hover:text-blue-700 truncate">{label}</p>
                  <p className="text-[10px] text-gray-400 truncate mt-0.5">{description}</p>
                </div>
                <ChevronRight className="w-3 h-3 text-gray-300 group-hover:text-blue-400 shrink-0 ml-auto" />
              </button>
            ))}
          </div>

          <div className="mt-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">Tips</p>
            <div className="space-y-1.5 text-[10px] text-gray-400 px-1">
              <p>• Click a section header to select it</p>
              <p>• Then click an element above to add it</p>
              <p>• Use <code className="bg-gray-100 px-0.5 rounded">{'{{variable}}'}</code> in text</p>
              <p>• Drag elements within a section to reorder</p>
            </div>
          </div>
        </div>
      ) : (
        <DataTab />
      )}
    </aside>
  );
}
