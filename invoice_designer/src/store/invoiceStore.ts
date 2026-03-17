import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { v4 as uuid } from 'uuid';
import {
  InvoiceTemplate,
  InvoiceElement,
  BodySection,
  ElementType,
  TextElement,
  TableElement,
  ImageElement,
  DividerElement,
  SpacerElement,
  TwoColumnElement,
  MultiColumnElement,
  ConditionalTextElement,
} from '../types/invoice';
import { createDefaultTemplate, createDefaultTemplateForType, defaultData } from '../utils/defaults';

// ─── Element creation helpers ─────────────────────────────────

export function createElement(type: ElementType): InvoiceElement {
  const id = uuid();
  switch (type) {
    case 'text':
      return {
        id,
        type: 'text',
        content: 'Text block',
        fontSize: 11,
        fontWeight: 'normal',
        textAlign: 'left',
        color: '#374151',
        italic: false,
        underline: false,
        marginTop: 0,
        marginBottom: 4,
      } as TextElement;

    case 'table':
      return {
        id,
        type: 'table',
        columns: [
          { id: uuid(), label: 'Description', dataKey: 'description', width: 2, align: 'left', format: 'none' },
          { id: uuid(), label: 'Quantity', dataKey: 'quantity', width: 1, align: 'right', format: 'none' },
          { id: uuid(), label: 'Unit Price', dataKey: 'unitPrice', width: 1, align: 'right', format: 'none' },
          { id: uuid(), label: 'Amount', dataKey: 'grossAmount', width: 1, align: 'right', format: 'none' },
        ],
        dataSource: 'invoice.billItems',
        showTotalsRow: false,
        totalsLabel: 'Total',
        totalsColumn: 'amount',
        styles: {
          headerBg: '#2563EB',
          headerColor: '#FFFFFF',
          headerFontSize: 10,
          rowFontSize: 10,
          rowBg: '#FFFFFF',
          altRowBg: '#F9FAFB',
          rowColor: '#374151',
          borderColor: '#E5E7EB',
          showBorder: true,
          showAlternateRows: true,
          cellPaddingH: 8,
          cellPaddingV: 6,
        },
        marginTop: 0,
        marginBottom: 8,
      } as TableElement;

    case 'image':
      return {
        id,
        type: 'image',
        src: '',
        alt: 'Image',
        width: 120,
        alignment: 'left',
        marginTop: 0,
        marginBottom: 0,
      } as ImageElement;

    case 'divider':
      return {
        id,
        type: 'divider',
        color: '#E5E7EB',
        thickness: 1,
        marginTop: 8,
        marginBottom: 8,
      } as DividerElement;

    case 'spacer':
      return { id, type: 'spacer', height: 16 } as SpacerElement;

    case 'two-column':
      return {
        id,
        type: 'two-column',
        leftRatio: 1,
        rightRatio: 1,
        leftElements: [],
        rightElements: [],
        marginTop: 0,
        marginBottom: 0,
        gap: 16,
      } as TwoColumnElement;

    case 'multi-column':
      return {
        id,
        type: 'multi-column',
        columns: [
          { id: uuid(), width: 1, elements: [] },
          { id: uuid(), width: 1, elements: [] },
          { id: uuid(), width: 1, elements: [] },
        ],
        gap: 16,
        marginTop: 0,
        marginBottom: 0,
      } as MultiColumnElement;

    case 'conditional-text':
      return {
        id,
        type: 'conditional-text',
        mode: 'if',
        condition: {
          dataPath: '',
          operator: 'equals',
          value: '',
        },
        trueContent: 'Content when true',
        falseContent: 'Content when false',
        switchDataPath: '',
        cases: [],
        defaultContent: 'Default content',
        fontSize: 11,
        fontWeight: 'normal',
        textAlign: 'left',
        color: '#374151',
        italic: false,
        underline: false,
        marginTop: 0,
        marginBottom: 4,
      } as ConditionalTextElement;
  }
}

// ─── Section type for targeting ────────────────────────────────

export type SectionTarget = 'header' | 'footer' | string; // string = body section id

// ─── Store state + actions ─────────────────────────────────────

export type DocumentType = 'INVOICE' | 'SALES_ORDER' | 'PAYMENT_RECEIPT' | 'EMPTY';

interface InvoiceStore {
  template: InvoiceTemplate;
  data: Record<string, unknown>;
  selectedId: string | null;
  selectedSection: SectionTarget | null;
  activeSidebarTab: 'elements' | 'data';
  showPdfPreview: boolean;
  documentType: DocumentType;

  // Selection
  selectElement: (id: string | null) => void;
  selectSection: (target: SectionTarget | null) => void;

  // Template settings
  updateTemplate: (updates: Partial<Omit<InvoiceTemplate, 'header' | 'footer' | 'sections'>>) => void;

  // Element CRUD
  addElement: (sectionTarget: SectionTarget, element: InvoiceElement) => void;
  addElementToColumn: (twoColId: string, side: 'left' | 'right', element: InvoiceElement) => void;
  addElementToMultiColumn: (multiColId: string, columnId: string, element: InvoiceElement) => void;
  updateElement: (elementId: string, updates: Partial<InvoiceElement>) => void;
  removeElement: (elementId: string) => void;
  reorderElements: (sectionTarget: SectionTarget, activeId: string, overId: string) => void;

  // Body section management
  addBodySection: () => void;
  removeBodySection: (sectionId: string) => void;
  updateBodySection: (sectionId: string, updates: Partial<BodySection>) => void;
  moveSectionUp: (sectionId: string) => void;
  moveSectionDown: (sectionId: string) => void;

  // Header/footer settings
  updateHeader: (updates: Partial<InvoiceTemplate['header']>) => void;
  updateFooter: (updates: Partial<InvoiceTemplate['footer']>) => void;

  // Data
  updateData: (data: Record<string, unknown>) => void;

  // Template import / export
  loadTemplate: (template: InvoiceTemplate) => void;
  resetTemplate: () => void;

  // UI
  setSidebarTab: (tab: 'elements' | 'data') => void;
  setShowPdfPreview: (show: boolean) => void;

  // Document type
  setDocumentType: (type: DocumentType) => void;
}

// Helper: find element in a list by id
function findAndUpdateElement(
  elements: InvoiceElement[],
  id: string,
  updates: Partial<InvoiceElement>
): boolean {
  for (let i = 0; i < elements.length; i++) {
    if (elements[i].id === id) {
      Object.assign(elements[i], updates);
      return true;
    }
    // Search inside two-column elements
    if (elements[i].type === 'two-column') {
      const twoCol = elements[i] as TwoColumnElement;
      if (findAndUpdateElement(twoCol.leftElements, id, updates)) return true;
      if (findAndUpdateElement(twoCol.rightElements, id, updates)) return true;
    }
    // Search inside multi-column elements
    if (elements[i].type === 'multi-column') {
      const multiCol = elements[i] as MultiColumnElement;
      for (const col of multiCol.columns) {
        if (findAndUpdateElement(col.elements, id, updates)) return true;
      }
    }
  }
  return false;
}

function findAndRemoveElement(elements: InvoiceElement[], id: string): boolean {
  const idx = elements.findIndex((e) => e.id === id);
  if (idx !== -1) {
    elements.splice(idx, 1);
    return true;
  }
  for (const el of elements) {
    if (el.type === 'two-column') {
      const twoCol = el as TwoColumnElement;
      if (findAndRemoveElement(twoCol.leftElements, id)) return true;
      if (findAndRemoveElement(twoCol.rightElements, id)) return true;
    }
    if (el.type === 'multi-column') {
      const multiCol = el as MultiColumnElement;
      for (const col of multiCol.columns) {
        if (findAndRemoveElement(col.elements, id)) return true;
      }
    }
  }
  return false;
}

function findTwoColumnElement(elements: InvoiceElement[], id: string): TwoColumnElement | null {
  for (const el of elements) {
    if (el.id === id && el.type === 'two-column') return el as TwoColumnElement;
    if (el.type === 'two-column') {
      const twoCol = el as TwoColumnElement;
      const found = findTwoColumnElement(twoCol.leftElements, id) || findTwoColumnElement(twoCol.rightElements, id);
      if (found) return found;
    }
    if (el.type === 'multi-column') {
      const multiCol = el as MultiColumnElement;
      for (const col of multiCol.columns) {
        const found = findTwoColumnElement(col.elements, id);
        if (found) return found;
      }
    }
  }
  return null;
}

function findMultiColumnElement(elements: InvoiceElement[], id: string): MultiColumnElement | null {
  for (const el of elements) {
    if (el.id === id && el.type === 'multi-column') return el as MultiColumnElement;
    if (el.type === 'two-column') {
      const twoCol = el as TwoColumnElement;
      const found = findMultiColumnElement(twoCol.leftElements, id) || findMultiColumnElement(twoCol.rightElements, id);
      if (found) return found;
    }
    if (el.type === 'multi-column') {
      const multiCol = el as MultiColumnElement;
      for (const col of multiCol.columns) {
        const found = findMultiColumnElement(col.elements, id);
        if (found) return found;
      }
    }
  }
  return null;
}

function reorderInList(list: InvoiceElement[], activeId: string, overId: string) {
  const fromIdx = list.findIndex((e) => e.id === activeId);
  const toIdx = list.findIndex((e) => e.id === overId);
  if (fromIdx === -1 || toIdx === -1) return;
  const [removed] = list.splice(fromIdx, 1);
  list.splice(toIdx, 0, removed);
}

export const useInvoiceStore = create<InvoiceStore>()(
  immer((set) => ({
    template: createDefaultTemplateForType('INVOICE'),
    data: defaultData,
    selectedId: null,
    selectedSection: null,
    activeSidebarTab: 'elements',
    showPdfPreview: false,
    documentType: 'INVOICE' as DocumentType,

    selectElement: (id) =>
      set((state) => {
        state.selectedId = id;
      }),

    selectSection: (target) =>
      set((state) => {
        state.selectedSection = target;
        state.selectedId = null;
      }),

    updateTemplate: (updates) =>
      set((state) => {
        Object.assign(state.template, updates);
      }),

    addElement: (sectionTarget, element) =>
      set((state) => {
        if (sectionTarget === 'header') {
          state.template.header.elements.push(element);
        } else if (sectionTarget === 'footer') {
          state.template.footer.elements.push(element);
        } else {
          const section = state.template.sections.find((s) => s.id === sectionTarget);
          if (section) section.elements.push(element);
        }
        state.selectedId = element.id;
      }),

    addElementToColumn: (twoColId, side, element) =>
      set((state) => {
        const allLists = [
          state.template.header.elements,
          state.template.footer.elements,
          ...state.template.sections.map((s) => s.elements),
        ];
        for (const list of allLists) {
          const twoCol = findTwoColumnElement(list, twoColId);
          if (twoCol) {
            if (side === 'left') twoCol.leftElements.push(element);
            else twoCol.rightElements.push(element);
            break;
          }
        }
        state.selectedId = element.id;
      }),

    addElementToMultiColumn: (multiColId, columnId, element) =>
      set((state) => {
        const allLists = [
          state.template.header.elements,
          state.template.footer.elements,
          ...state.template.sections.map((s) => s.elements),
        ];
        for (const list of allLists) {
          const multiCol = findMultiColumnElement(list, multiColId);
          if (multiCol) {
            const column = multiCol.columns.find((c) => c.id === columnId);
            if (column) {
              column.elements.push(element);
            }
            break;
          }
        }
        state.selectedId = element.id;
      }),

    updateElement: (elementId, updates) =>
      set((state) => {
        findAndUpdateElement(state.template.header.elements, elementId, updates) ||
          findAndUpdateElement(state.template.footer.elements, elementId, updates) ||
          state.template.sections.some((s) =>
            findAndUpdateElement(s.elements, elementId, updates)
          );
      }),

    removeElement: (elementId) =>
      set((state) => {
        findAndRemoveElement(state.template.header.elements, elementId) ||
          findAndRemoveElement(state.template.footer.elements, elementId) ||
          state.template.sections.some((s) =>
            findAndRemoveElement(s.elements, elementId)
          );
        if (state.selectedId === elementId) state.selectedId = null;
      }),

    reorderElements: (sectionTarget, activeId, overId) =>
      set((state) => {
        if (sectionTarget === 'header') {
          reorderInList(state.template.header.elements, activeId, overId);
        } else if (sectionTarget === 'footer') {
          reorderInList(state.template.footer.elements, activeId, overId);
        } else {
          const section = state.template.sections.find((s) => s.id === sectionTarget);
          if (section) reorderInList(section.elements, activeId, overId);
        }
      }),

    addBodySection: () =>
      set((state) => {
        const newSection: BodySection = {
          id: uuid(),
          label: `Section ${state.template.sections.length + 1}`,
          elements: [],
          pageBreakBefore: false,
        };
        state.template.sections.push(newSection);
      }),

    removeBodySection: (sectionId) =>
      set((state) => {
        const idx = state.template.sections.findIndex((s) => s.id === sectionId);
        if (idx !== -1) state.template.sections.splice(idx, 1);
        if (state.selectedSection === sectionId) state.selectedSection = null;
      }),

    updateBodySection: (sectionId, updates) =>
      set((state) => {
        const section = state.template.sections.find((s) => s.id === sectionId);
        if (section) Object.assign(section, updates);
      }),

    moveSectionUp: (sectionId) =>
      set((state) => {
        const idx = state.template.sections.findIndex((s) => s.id === sectionId);
        if (idx > 0) {
          const [removed] = state.template.sections.splice(idx, 1);
          state.template.sections.splice(idx - 1, 0, removed);
        }
      }),

    moveSectionDown: (sectionId) =>
      set((state) => {
        const idx = state.template.sections.findIndex((s) => s.id === sectionId);
        if (idx < state.template.sections.length - 1) {
          const [removed] = state.template.sections.splice(idx, 1);
          state.template.sections.splice(idx + 1, 0, removed);
        }
      }),

    updateHeader: (updates) =>
      set((state) => {
        Object.assign(state.template.header, updates);
      }),

    updateFooter: (updates) =>
      set((state) => {
        Object.assign(state.template.footer, updates);
      }),

    updateData: (data) =>
      set((state) => {
        state.data = data;
      }),

    loadTemplate: (template) =>
      set((state) => {
        state.template = template;
        state.selectedId = null;
        state.selectedSection = null;
      }),

    resetTemplate: () =>
      set((state) => {
        state.template = createDefaultTemplateForType(state.documentType);
        state.selectedId = null;
        state.selectedSection = null;
      }),

    setSidebarTab: (tab) =>
      set((state) => {
        state.activeSidebarTab = tab;
      }),

    setShowPdfPreview: (show) =>
      set((state) => {
        state.showPdfPreview = show;
      }),

    setDocumentType: (type) =>
      set((state) => {
        state.documentType = type;
      }),
  }))
);
