import React from 'react';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useDroppable,
} from '@dnd-kit/core';
import {
  ChevronUp,
  ChevronDown,
  Trash2,
  Plus,
  Zap,
  Lock,
} from 'lucide-react';
import { InvoiceElement } from '../../types/invoice';
import { ElementRenderer } from './ElementRenderer';
import { useInvoiceStore, SectionTarget } from '../../store/invoiceStore';

interface SectionContainerProps {
  sectionTarget: SectionTarget;
  label: string;
  elements: InvoiceElement[];
  isFixed?: boolean;
  pageBreakBefore?: boolean;
  isBodySection?: boolean;
  sectionIndex?: number;
  totalSections?: number;
  marginTop?: number;
  marginBottom?: number;
  paddingTop?: number;
  paddingBottom?: number;
  backgroundColor?: string;
}

export function SectionContainer({
  sectionTarget,
  label,
  elements,
  isFixed = false,
  pageBreakBefore = false,
  isBodySection = false,
  sectionIndex = 0,
  totalSections = 1,
  marginTop = 0,
  marginBottom = 0,
  paddingTop = 0,
  paddingBottom = 0,
  backgroundColor,
}: SectionContainerProps) {
  const {
    selectedSection,
    selectedId,
    selectSection,
    removeBodySection,
    moveSectionUp,
    moveSectionDown,
    updateBodySection,
  } = useInvoiceStore();

  const isSelected = selectedSection === sectionTarget;
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: `drop-${sectionTarget}` });

  function handleSectionClick(e: React.MouseEvent) {
    e.stopPropagation();
    selectSection(sectionTarget);
  }

  const badgeColors: Record<string, string> = {
    header: 'bg-purple-100 text-purple-700 border-purple-200',
    footer: 'bg-green-100 text-green-700 border-green-200',
    body: 'bg-blue-100 text-blue-700 border-blue-200',
  };
  const badgeType = sectionTarget === 'header' ? 'header' : sectionTarget === 'footer' ? 'footer' : 'body';

  // Section style for margins/padding/background
  const sectionStyle: React.CSSProperties = isBodySection
    ? {
        marginTop: marginTop > 0 ? `${marginTop}px` : undefined,
        marginBottom: marginBottom > 0 ? `${marginBottom}px` : undefined,
        paddingTop: paddingTop > 0 ? `${paddingTop}px` : undefined,
        paddingBottom: paddingBottom > 0 ? `${paddingBottom}px` : undefined,
        backgroundColor: backgroundColor || undefined,
      }
    : {};

  return (
    <div className="group/section" style={sectionStyle}>
      {/* Page break indicator */}
      {isBodySection && pageBreakBefore && (
        <div className="flex items-center gap-2 my-1 px-1">
          <div className="flex-1 border-t-2 border-dashed border-orange-300" />
          <span className="flex items-center gap-1 text-[10px] text-orange-500 font-medium">
            <Zap className="w-3 h-3" />
            Page Break
          </span>
          <div className="flex-1 border-t-2 border-dashed border-orange-300" />
        </div>
      )}

      <div
        onClick={handleSectionClick}
        className={`border-2 rounded-lg transition-all ${
          isSelected
            ? 'border-blue-400 bg-blue-50/30 shadow-sm'
            : 'border-transparent hover:border-gray-200'
        }`}
      >
        {/* Section header */}
        <div
          className={`flex items-center justify-between px-3 py-1.5 rounded-t-md transition-colors ${
            isSelected ? 'bg-blue-50' : 'bg-gray-50 group-hover/section:bg-gray-100'
          }`}
        >
          <div className="flex items-center gap-2">
            {isFixed && <Lock className="w-3 h-3 text-gray-400" />}
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border ${badgeColors[badgeType]}`}
            >
              {badgeType}
            </span>
            <span className="text-xs font-medium text-gray-600">{label}</span>
          </div>

          <div className="flex items-center gap-0.5">
            {isBodySection && (
              <>
                {/* Page break toggle */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (typeof sectionTarget === 'string') {
                      updateBodySection(sectionTarget, {
                        pageBreakBefore: !pageBreakBefore,
                      });
                    }
                  }}
                  title={pageBreakBefore ? 'Remove page break' : 'Add page break before'}
                  className={`p-1 rounded text-[10px] font-medium transition-colors ${
                    pageBreakBefore
                      ? 'text-orange-500 bg-orange-50 hover:bg-orange-100'
                      : 'text-gray-400 hover:text-orange-500 hover:bg-orange-50'
                  }`}
                >
                  <Zap className="w-3 h-3" />
                </button>

                {/* Move up/down */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (typeof sectionTarget === 'string') moveSectionUp(sectionTarget);
                  }}
                  disabled={sectionIndex === 0}
                  className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                  title="Move up"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (typeof sectionTarget === 'string') moveSectionDown(sectionTarget);
                  }}
                  disabled={sectionIndex === totalSections - 1}
                  className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                  title="Move down"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {/* Delete section */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (typeof sectionTarget === 'string') removeBodySection(sectionTarget);
                  }}
                  className="p-1 text-gray-400 hover:text-red-500"
                  title="Delete section"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Drop zone / elements */}
        <div
          ref={setDropRef}
          className={`p-3 min-h-[40px] transition-colors rounded-b-lg ${
            isOver ? 'bg-blue-50 ring-2 ring-blue-300 ring-inset' : ''
          }`}
        >
          <SortableContext
            items={elements.map((e) => e.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-1">
              {elements.map((el) => (
                <ElementRenderer
                  key={el.id}
                  element={el}
                  sectionTarget={sectionTarget}
                  isSelected={selectedId === el.id}
                />
              ))}
            </div>
          </SortableContext>

          {elements.length === 0 && (
            <div
              className={`flex flex-col items-center justify-center py-4 text-center ${
                isSelected
                  ? 'border-2 border-dashed border-blue-300 rounded-md'
                  : 'border-2 border-dashed border-gray-200 rounded-md'
              }`}
            >
              <Plus
                className={`w-4 h-4 mb-1 ${isSelected ? 'text-blue-400' : 'text-gray-300'}`}
              />
              <p className={`text-xs ${isSelected ? 'text-blue-400' : 'text-gray-400'}`}>
                {isSelected
                  ? 'Click an element in the sidebar to add'
                  : 'Click section to select, then add elements'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
