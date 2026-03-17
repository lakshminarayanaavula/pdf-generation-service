import React from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { useInvoiceStore } from '../../store/invoiceStore';
import { SectionContainer } from './SectionContainer';

// A4 dimensions in pixels at 96dpi: 794 x 1123
const CANVAS_WIDTH = 794;

export function InvoiceCanvas() {
  const { template, selectedId, selectedSection, selectElement, selectSection, addBodySection, reorderElements } =
    useInvoiceStore();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    // Find which section contains the active element
    function findSection(id: string) {
      if (template.header.elements.some((e) => e.id === id)) return 'header';
      if (template.footer.elements.some((e) => e.id === id)) return 'footer';
      for (const s of template.sections) {
        if (s.elements.some((e) => e.id === id)) return s.id;
      }
      return null;
    }

    const sectionTarget = findSection(activeId);
    if (sectionTarget) {
      reorderElements(sectionTarget, activeId, overId);
    }
  }

  const { margins } = template;
  const canvasPaddingPx = {
    top: margins.top,
    bottom: margins.bottom,
    left: margins.left,
    right: margins.right,
  };

  return (
    <div
      className="flex-1 overflow-auto bg-gray-200 flex justify-center py-8"
      onClick={() => {
        selectElement(null);
        selectSection(null);
      }}
    >
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        {/* Page shadow — align-self: flex-start so the white background grows with content instead of being stretched to viewport */}
        <div
          className="shadow-2xl bg-white relative flex-shrink-0"
          style={{
            width: CANVAS_WIDTH,
            minHeight: 1123,
            alignSelf: 'flex-start',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Page content with margins */}
          <div
            style={{
              paddingTop: canvasPaddingPx.top,
              paddingBottom: canvasPaddingPx.bottom,
              paddingLeft: canvasPaddingPx.left,
              paddingRight: canvasPaddingPx.right,
            }}
          >
            {/* HEADER SECTION */}
            <div
              style={{
                paddingBottom: template.header.paddingBottom,
                borderBottom: template.header.borderBottomWidth
                  ? `${template.header.borderBottomWidth}px solid ${template.header.borderBottomColor}`
                  : undefined,
                backgroundColor: template.header.backgroundColor,
                marginBottom: 0,
              }}
            >
              <SectionContainer
                sectionTarget="header"
                label="Header — repeats on every page"
                elements={template.header.elements}
                isFixed
              />
            </div>

            {/* BODY SECTIONS */}
            <div className="my-2">
              {template.sections.map((section, idx) => (
                <SectionContainer
                  key={section.id}
                  sectionTarget={section.id}
                  label={section.label}
                  elements={section.elements}
                  isBodySection
                  pageBreakBefore={section.pageBreakBefore}
                  sectionIndex={idx}
                  totalSections={template.sections.length}
                  marginTop={section.marginTop}
                  marginBottom={section.marginBottom}
                  paddingTop={section.paddingTop}
                  paddingBottom={section.paddingBottom}
                  backgroundColor={section.backgroundColor}
                />
              ))}

              {/* Add section button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  addBodySection();
                }}
                className="w-full mt-2 py-2 flex items-center justify-center gap-1.5 text-xs text-gray-400 hover:text-blue-500 border-2 border-dashed border-gray-200 hover:border-blue-300 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Section
              </button>
            </div>

            {/* FOOTER SECTION */}
            <div
              style={{
                paddingTop: template.footer.paddingTop,
                borderTop: template.footer.borderTopWidth
                  ? `${template.footer.borderTopWidth}px solid ${template.footer.borderTopColor}`
                  : undefined,
                backgroundColor: template.footer.backgroundColor,
              }}
            >
              <SectionContainer
                sectionTarget="footer"
                label="Footer — repeats on every page"
                elements={template.footer.elements}
                isFixed
              />
              {/* Page number preview */}
              {template.footer.showPageNumbers && (
                <p
                  style={{
                    fontSize: `${template.footer.pageNumberFontSize * 1.333}px`,
                    color: template.footer.pageNumberColor,
                    textAlign: template.footer.pageNumberAlign,
                    marginTop: 4,
                  }}
                >
                  {template.footer.pageNumberFormat
                    .replace('{n}', '1')
                    .replace('{total}', '1')}
                </p>
              )}
            </div>
          </div>
        </div>
      </DndContext>
    </div>
  );
}
