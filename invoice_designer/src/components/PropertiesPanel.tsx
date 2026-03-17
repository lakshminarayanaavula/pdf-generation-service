import React, { useRef, useState } from 'react';
import { v4 as uuid } from 'uuid';
import { DATA_PATH_DRAG_TYPE } from '../constants/drag';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Bold,
  Italic,
  Underline,
  Plus,
  Trash2,
  Settings,
  FileText,
  Zap,
} from 'lucide-react';
import { useInvoiceStore } from '../store/invoiceStore';
import {
  InvoiceElement,
  TextElement,
  TableElement,
  ImageElement,
  DividerElement,
  SpacerElement,
  TwoColumnElement,
  MultiColumnElement,
  ConditionalTextElement,
  TableColumn,
  ColumnConfig,
  TextAlign,
  FontWeight,
  NumberFormat,
  ColumnSummaryType,
  TableSortDirection,
  GroupByConfig,
  MergedCell,
  TableTitleRow,
  ConditionOperator,
  ConditionalMode,
  SwitchCase,
} from '../types/invoice';
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

function findElementById(
  elements: InvoiceElement[],
  id: string
): InvoiceElement | null {
  for (const el of elements) {
    if (el.id === id) return el;
    if (el.type === 'two-column') {
      const found =
        findElementById(el.leftElements, id) ||
        findElementById(el.rightElements, id);
      if (found) return found;
    }
    if (el.type === 'multi-column') {
      for (const col of el.columns) {
        const found = findElementById(col.elements, id);
        if (found) return found;
      }
    }
  }
  return null;
}

export function PropertiesPanel() {
  const { template, selectedId, selectedSection, updateElement, updateBodySection, updateHeader, updateFooter } =
    useInvoiceStore();

  const allElements = [
    ...template.header.elements,
    ...template.sections.flatMap((s) => s.elements),
    ...template.footer.elements,
  ];

  const selectedElement = selectedId ? findElementById(allElements, selectedId) : null;

  const selectedBodySection =
    selectedSection &&
    selectedSection !== 'header' &&
    selectedSection !== 'footer'
      ? template.sections.find((s) => s.id === selectedSection)
      : null;

  if (!selectedElement && !selectedSection) {
    return (
      <aside className="w-72 min-w-[18rem] bg-white border-l border-gray-200 flex flex-col shrink-0">
        <div className="p-4 border-b border-gray-100">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Properties</h2>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
          <Settings className="w-8 h-8 text-gray-200 mb-3" />
          <p className="text-sm text-gray-400">Select an element or section to edit its properties</p>
          <p className="text-xs text-gray-400 mt-2">Click a <strong>table</strong> on the canvas to see sorting, column order, and summary options</p>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-72 min-w-[18rem] bg-white border-l border-gray-200 flex flex-col shrink-0 overflow-hidden">
      <div className="p-3 border-b border-gray-100 flex items-center gap-2">
        {selectedElement ? (
          <>
            <FileText className="w-3.5 h-3.5 text-blue-500" />
            <h2 className="text-xs font-semibold text-gray-700 capitalize">
              {selectedElement.type.replace('-', ' ')} Properties
            </h2>
          </>
        ) : (
          <>
            <Zap className="w-3.5 h-3.5 text-blue-500" />
            <h2 className="text-xs font-semibold text-gray-700">
              {selectedSection === 'header'
                ? 'Header Settings'
                : selectedSection === 'footer'
                ? 'Footer Settings'
                : 'Section Settings'}
            </h2>
          </>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {selectedElement && (
          <ElementProperties element={selectedElement} onUpdate={(updates) => updateElement(selectedElement.id, updates)} />
        )}

        {!selectedElement && selectedSection === 'header' && (
          <HeaderProperties />
        )}

        {!selectedElement && selectedSection === 'footer' && (
          <FooterProperties />
        )}

        {!selectedElement && selectedBodySection && (
          <BodySectionProperties section={selectedBodySection} />
        )}
      </div>
    </aside>
  );
}

// ─── Section property panels ──────────────────────────────────

function HeaderProperties() {
  const { template, updateHeader } = useInvoiceStore();
  const h = template.header;
  return (
    <div className="p-3 space-y-3">
      <Field label="Border Bottom Color">
        <input type="color" value={h.borderBottomColor ?? '#E5E7EB'} onChange={(e) => updateHeader({ borderBottomColor: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
      </Field>
      <Field label="Border Thickness">
        <input type="number" min={0} max={10} value={h.borderBottomWidth ?? 1} onChange={(e) => updateHeader({ borderBottomWidth: Number(e.target.value) })} className={inputCls} />
      </Field>
      <Field label="Padding Bottom">
        <input type="number" min={0} value={h.paddingBottom} onChange={(e) => updateHeader({ paddingBottom: Number(e.target.value) })} className={inputCls} />
      </Field>
    </div>
  );
}

function FooterProperties() {
  const { template, updateFooter } = useInvoiceStore();
  const f = template.footer;
  return (
    <div className="p-3 space-y-3">
      <Field label="Show Page Numbers">
        <Toggle value={f.showPageNumbers} onChange={(v) => updateFooter({ showPageNumbers: v })} />
      </Field>
      {f.showPageNumbers && (
        <>
          <Field label="Page Number Format">
            <input value={f.pageNumberFormat} onChange={(e) => updateFooter({ pageNumberFormat: e.target.value })} className={inputCls} placeholder="Page {n} of {total}" />
          </Field>
          <Field label="Alignment">
            <AlignButtons value={f.pageNumberAlign} onChange={(v) => updateFooter({ pageNumberAlign: v })} />
          </Field>
          <Field label="Font Size (pt)">
            <input type="number" min={6} max={20} value={f.pageNumberFontSize} onChange={(e) => updateFooter({ pageNumberFontSize: Number(e.target.value) })} className={inputCls} />
          </Field>
          <Field label="Font Weight">
            <select value={f.pageNumberFontWeight ?? 'normal'} onChange={(e) => updateFooter({ pageNumberFontWeight: e.target.value as FontWeight })} className={inputCls}>
              <option value="light">Light</option>
              <option value="normal">Normal</option>
              <option value="semibold">Semibold</option>
              <option value="bold">Bold</option>
            </select>
          </Field>
          <Field label="Italic">
            <Toggle value={f.pageNumberItalic ?? false} onChange={(v) => updateFooter({ pageNumberItalic: v })} />
          </Field>
          <Field label="Text Color">
            <input type="color" value={f.pageNumberColor} onChange={(e) => updateFooter({ pageNumberColor: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
          </Field>
          <Field label="Background Color">
            <div className="flex items-center gap-2">
              <input type="color" value={f.pageNumberBackgroundColor ?? '#FFFFFF'} onChange={(e) => updateFooter({ pageNumberBackgroundColor: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
              <button
                onClick={() => updateFooter({ pageNumberBackgroundColor: undefined })}
                className="text-xs text-gray-400 hover:text-gray-600"
              >
                Clear
              </button>
            </div>
          </Field>
          <Field label="Padding">
            <input type="number" min={0} max={20} value={f.pageNumberPadding ?? 0} onChange={(e) => updateFooter({ pageNumberPadding: Number(e.target.value) })} className={inputCls} />
          </Field>
        </>
      )}
      <Field label="Border Top Color">
        <input type="color" value={f.borderTopColor ?? '#E5E7EB'} onChange={(e) => updateFooter({ borderTopColor: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
      </Field>
      <Field label="Padding Top">
        <input type="number" min={0} value={f.paddingTop} onChange={(e) => updateFooter({ paddingTop: Number(e.target.value) })} className={inputCls} />
      </Field>
      <div className="border-t border-gray-100 pt-2 mt-2">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Footer Position</p>
        <Field label="Height (pt)">
          <input type="number" min={20} max={200} value={f.height ?? 40} onChange={(e) => updateFooter({ height: Number(e.target.value) })} className={inputCls} title="Increases space reserved for footer, pushing it down from body content" />
        </Field>
        <Field label="Align to Bottom">
          <Toggle value={f.alignToBottom ?? false} onChange={(v) => updateFooter({ alignToBottom: v })} />
        </Field>
      </div>
    </div>
  );
}

function BodySectionProperties({ section }: { section: { id: string; label: string; pageBreakBefore: boolean; marginTop?: number; marginBottom?: number; paddingTop?: number; paddingBottom?: number; backgroundColor?: string } }) {
  const { updateBodySection } = useInvoiceStore();
  return (
    <div className="p-3 space-y-3">
      <Field label="Section Name">
        <input value={section.label} onChange={(e) => updateBodySection(section.id, { label: e.target.value })} className={inputCls} />
      </Field>
      <Field label="Page Break Before">
        <Toggle value={section.pageBreakBefore} onChange={(v) => updateBodySection(section.id, { pageBreakBefore: v })} />
      </Field>

      <Section label="Spacing">
        <Field label="Margin Top (pt)">
          <input
            type="number"
            min={0}
            max={100}
            value={section.marginTop ?? 0}
            onChange={(e) => updateBodySection(section.id, { marginTop: Number(e.target.value) })}
            className={inputCls}
          />
        </Field>
        <Field label="Margin Bottom (pt)">
          <input
            type="number"
            min={0}
            max={100}
            value={section.marginBottom ?? 0}
            onChange={(e) => updateBodySection(section.id, { marginBottom: Number(e.target.value) })}
            className={inputCls}
          />
        </Field>
        <Field label="Padding Top (pt)">
          <input
            type="number"
            min={0}
            max={50}
            value={section.paddingTop ?? 0}
            onChange={(e) => updateBodySection(section.id, { paddingTop: Number(e.target.value) })}
            className={inputCls}
          />
        </Field>
        <Field label="Padding Bottom (pt)">
          <input
            type="number"
            min={0}
            max={50}
            value={section.paddingBottom ?? 0}
            onChange={(e) => updateBodySection(section.id, { paddingBottom: Number(e.target.value) })}
            className={inputCls}
          />
        </Field>
      </Section>

      <Section label="Styling">
        <Field label="Background Color">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={section.backgroundColor ?? '#FFFFFF'}
              onChange={(e) => updateBodySection(section.id, { backgroundColor: e.target.value })}
              className="w-8 h-8 rounded cursor-pointer border border-gray-200"
            />
            <button
              onClick={() => updateBodySection(section.id, { backgroundColor: undefined })}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Clear
            </button>
          </div>
        </Field>
      </Section>
    </div>
  );
}

// ─── Element property panels ──────────────────────────────────

function ElementProperties({
  element,
  onUpdate,
}: {
  element: InvoiceElement;
  onUpdate: (updates: Partial<InvoiceElement>) => void;
}) {
  switch (element.type) {
    case 'text':
      return <TextProperties el={element} onUpdate={onUpdate as (u: Partial<TextElement>) => void} />;
    case 'conditional-text':
      return <ConditionalTextProperties el={element} onUpdate={onUpdate as (u: Partial<ConditionalTextElement>) => void} />;
    case 'table':
      return <TableProperties el={element} onUpdate={onUpdate as (u: Partial<TableElement>) => void} />;
    case 'image':
      return <ImageProperties el={element} onUpdate={onUpdate as (u: Partial<ImageElement>) => void} />;
    case 'divider':
      return <DividerProperties el={element} onUpdate={onUpdate as (u: Partial<DividerElement>) => void} />;
    case 'spacer':
      return <SpacerProperties el={element} onUpdate={onUpdate as (u: Partial<SpacerElement>) => void} />;
    case 'two-column':
      return <TwoColumnProperties el={element} onUpdate={onUpdate as (u: Partial<TwoColumnElement>) => void} />;
    case 'multi-column':
      return <MultiColumnProperties el={element} onUpdate={onUpdate as (u: Partial<MultiColumnElement>) => void} />;
    default:
      return null;
  }
}

// ─── Text Properties ──────────────────────────────────────────

function TextProperties({ el, onUpdate }: { el: TextElement; onUpdate: (u: Partial<TextElement>) => void }) {
  const [contentDropOver, setContentDropOver] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  function getBindingFromDrop(e: React.DragEvent): string | null {
    if (e.dataTransfer.types.includes(DATA_PATH_DRAG_TYPE))
      return `{{${e.dataTransfer.getData(DATA_PATH_DRAG_TYPE)}}}`;
    const t = e.dataTransfer.getData('text/plain');
    return t && t.startsWith('{{') && t.endsWith('}}') ? t : null;
  }
  function handleContentDragOver(e: React.DragEvent) {
    if (e.dataTransfer.types.includes(DATA_PATH_DRAG_TYPE) || e.dataTransfer.types.includes('text/plain')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      setContentDropOver(true);
    }
  }
  function handleContentDrop(e: React.DragEvent) {
    e.preventDefault();
    setContentDropOver(false);
    const binding = getBindingFromDrop(e);
    if (!binding) return;
    const ta = contentRef.current;
    if (ta && document.activeElement === ta && typeof ta.selectionStart === 'number') {
      const start = ta.selectionStart;
      const end = ta.selectionEnd ?? start;
      const newContent = (el.content || '').slice(0, start) + binding + (el.content || '').slice(end);
      onUpdate({ content: newContent });
    } else {
      const newContent = (el.content || '') + (el.content ? ' ' : '') + binding;
      onUpdate({ content: newContent });
    }
  }
  return (
    <div className="p-3 space-y-3">
      <Field label="Content">
        <div
          onDragOver={handleContentDragOver}
          onDragLeave={() => setContentDropOver(false)}
          onDrop={handleContentDrop}
          className={contentDropOver ? 'ring-2 ring-blue-400 ring-inset rounded bg-blue-50/50' : ''}
        >
          <textarea
            ref={contentRef}
            value={el.content}
            onChange={(e) => onUpdate({ content: e.target.value })}
            className={`${inputCls} min-h-[80px] resize-y font-mono text-xs w-full`}
            placeholder="Text content. Use {{variable}} or drop from Data tree"
          />
        </div>
      </Field>

      <Field label="Font Size (pt)">
        <input type="number" min={6} max={72} value={el.fontSize} onChange={(e) => onUpdate({ fontSize: Number(e.target.value) })} className={inputCls} />
      </Field>

      <Field label="Font Weight">
        <select value={el.fontWeight} onChange={(e) => onUpdate({ fontWeight: e.target.value as FontWeight })} className={inputCls}>
          <option value="light">Light</option>
          <option value="normal">Normal</option>
          <option value="semibold">Semibold</option>
          <option value="bold">Bold</option>
        </select>
      </Field>

      <Field label="Alignment">
        <AlignButtons value={el.textAlign} onChange={(v) => onUpdate({ textAlign: v })} />
      </Field>

      <Field label="Color">
        <div className="flex items-center gap-2">
          <input type="color" value={el.color} onChange={(e) => onUpdate({ color: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
          <input value={el.color} onChange={(e) => onUpdate({ color: e.target.value })} className={`${inputCls} font-mono uppercase`} />
        </div>
      </Field>

      <div className="flex gap-2">
        <button
          onClick={() => onUpdate({ italic: !el.italic })}
          className={`flex items-center gap-1 px-2 py-1 rounded text-xs border transition-colors ${el.italic ? 'bg-blue-50 border-blue-300 text-blue-600' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
        >
          <Italic className="w-3 h-3" /> Italic
        </button>
        <button
          onClick={() => onUpdate({ underline: !el.underline })}
          className={`flex items-center gap-1 px-2 py-1 rounded text-xs border transition-colors ${el.underline ? 'bg-blue-50 border-blue-300 text-blue-600' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
        >
          <Underline className="w-3 h-3" /> Underline
        </button>
      </div>

      <Section label="Spacing">
        <Field label="Margin Top">
          <input type="number" min={0} value={el.marginTop} onChange={(e) => onUpdate({ marginTop: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Margin Bottom">
          <input type="number" min={0} value={el.marginBottom} onChange={(e) => onUpdate({ marginBottom: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Background">
          <input type="color" value={el.backgroundColor ?? '#ffffff'} onChange={(e) => onUpdate({ backgroundColor: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
        </Field>
        <Field label="Padding">
          <input type="number" min={0} value={el.padding ?? 0} onChange={(e) => onUpdate({ padding: Number(e.target.value) })} className={inputCls} />
        </Field>
      </Section>
    </div>
  );
}

// ─── Conditional Text Properties ───────────────────────────────

const CONDITION_OPERATORS: { value: ConditionOperator; label: string }[] = [
  { value: 'equals', label: 'Equals' },
  { value: 'notEquals', label: 'Not Equals' },
  { value: 'contains', label: 'Contains' },
  { value: 'notContains', label: 'Does Not Contain' },
  { value: 'greaterThan', label: 'Greater Than' },
  { value: 'lessThan', label: 'Less Than' },
  { value: 'greaterThanOrEqual', label: 'Greater Than or Equal' },
  { value: 'lessThanOrEqual', label: 'Less Than or Equal' },
  { value: 'isEmpty', label: 'Is Empty' },
  { value: 'isNotEmpty', label: 'Is Not Empty' },
];

function ConditionalTextProperties({ el, onUpdate }: { el: ConditionalTextElement; onUpdate: (u: Partial<ConditionalTextElement>) => void }) {
  const [trueContentDropOver, setTrueContentDropOver] = useState(false);
  const [falseContentDropOver, setFalseContentDropOver] = useState(false);
  const [defaultContentDropOver, setDefaultContentDropOver] = useState(false);

  function getBindingFromDrop(e: React.DragEvent): string | null {
    if (e.dataTransfer.types.includes(DATA_PATH_DRAG_TYPE))
      return `{{${e.dataTransfer.getData(DATA_PATH_DRAG_TYPE)}}}`;
    const t = e.dataTransfer.getData('text/plain');
    return t && t.startsWith('{{') && t.endsWith('}}') ? t : null;
  }

  function handleContentDragOver(e: React.DragEvent, setDropOver: (v: boolean) => void) {
    if (e.dataTransfer.types.includes(DATA_PATH_DRAG_TYPE) || e.dataTransfer.types.includes('text/plain')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      setDropOver(true);
    }
  }

  function handleContentDrop(
    e: React.DragEvent,
    currentContent: string,
    updateKey: 'trueContent' | 'falseContent' | 'defaultContent',
    setDropOver: (v: boolean) => void
  ) {
    e.preventDefault();
    setDropOver(false);
    const binding = getBindingFromDrop(e);
    if (!binding) return;
    const newContent = (currentContent || '') + (currentContent ? ' ' : '') + binding;
    onUpdate({ [updateKey]: newContent });
  }

  function addSwitchCase() {
    onUpdate({
      cases: [
        ...el.cases,
        { id: uuid(), value: '', content: '' },
      ],
    });
  }

  function updateSwitchCase(caseId: string, updates: Partial<SwitchCase>) {
    onUpdate({
      cases: el.cases.map((c) => (c.id === caseId ? { ...c, ...updates } : c)),
    });
  }

  function removeSwitchCase(caseId: string) {
    onUpdate({ cases: el.cases.filter((c) => c.id !== caseId) });
  }

  const showValueInput = el.condition.operator !== 'isEmpty' && el.condition.operator !== 'isNotEmpty';

  return (
    <div className="p-3 space-y-3">
      <Field label="Mode">
        <select
          value={el.mode}
          onChange={(e) => onUpdate({ mode: e.target.value as ConditionalMode })}
          className={inputCls}
        >
          <option value="if">IF / Else (Binary)</option>
          <option value="switch">SWITCH (Multiple Cases)</option>
        </select>
      </Field>

      {el.mode === 'if' ? (
        <>
          <Section label="Condition">
            <Field label="Data Path">
              <input
                value={el.condition.dataPath}
                onChange={(e) => onUpdate({ condition: { ...el.condition, dataPath: e.target.value } })}
                className={`${inputCls} font-mono`}
                placeholder="e.g. invoice.feeType"
              />
            </Field>
            <Field label="Operator">
              <select
                value={el.condition.operator}
                onChange={(e) => onUpdate({ condition: { ...el.condition, operator: e.target.value as ConditionOperator } })}
                className={inputCls}
              >
                {CONDITION_OPERATORS.map((op) => (
                  <option key={op.value} value={op.value}>{op.label}</option>
                ))}
              </select>
            </Field>
            {showValueInput && (
              <Field label="Value">
                <input
                  value={el.condition.value}
                  onChange={(e) => onUpdate({ condition: { ...el.condition, value: e.target.value } })}
                  className={inputCls}
                  placeholder="Value to compare against"
                />
              </Field>
            )}
          </Section>

          <Section label="Content">
            <Field label="When TRUE">
              <div
                onDragOver={(e) => handleContentDragOver(e, setTrueContentDropOver)}
                onDragLeave={() => setTrueContentDropOver(false)}
                onDrop={(e) => handleContentDrop(e, el.trueContent, 'trueContent', setTrueContentDropOver)}
                className={trueContentDropOver ? 'ring-2 ring-green-400 ring-inset rounded bg-green-50/50' : ''}
              >
                <textarea
                  value={el.trueContent}
                  onChange={(e) => onUpdate({ trueContent: e.target.value })}
                  className={`${inputCls} min-h-[60px] resize-y font-mono text-xs w-full`}
                  placeholder="Content when condition is true"
                />
              </div>
            </Field>
            <Field label="When FALSE">
              <div
                onDragOver={(e) => handleContentDragOver(e, setFalseContentDropOver)}
                onDragLeave={() => setFalseContentDropOver(false)}
                onDrop={(e) => handleContentDrop(e, el.falseContent, 'falseContent', setFalseContentDropOver)}
                className={falseContentDropOver ? 'ring-2 ring-red-400 ring-inset rounded bg-red-50/50' : ''}
              >
                <textarea
                  value={el.falseContent}
                  onChange={(e) => onUpdate({ falseContent: e.target.value })}
                  className={`${inputCls} min-h-[60px] resize-y font-mono text-xs w-full`}
                  placeholder="Content when condition is false"
                />
              </div>
            </Field>
          </Section>
        </>
      ) : (
        <>
          <Section label="Switch Configuration">
            <Field label="Data Path to Match">
              <input
                value={el.switchDataPath}
                onChange={(e) => onUpdate({ switchDataPath: e.target.value })}
                className={`${inputCls} font-mono`}
                placeholder="e.g. invoice.feeType"
              />
            </Field>
          </Section>

          <Section label="Cases">
            <p className="text-[10px] text-gray-500 mb-2">
              Add value/content pairs. First matching case wins.
            </p>
            {el.cases.map((switchCase, idx) => (
              <div key={switchCase.id} className="border border-gray-200 rounded-md p-2 bg-gray-50 space-y-2 mb-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-gray-400">CASE {idx + 1}</span>
                  <button
                    onClick={() => removeSwitchCase(switchCase.id)}
                    className="text-gray-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <Field label="When Value Equals">
                  <input
                    value={switchCase.value}
                    onChange={(e) => updateSwitchCase(switchCase.id, { value: e.target.value })}
                    className={inputCls}
                    placeholder="e.g. earned"
                  />
                </Field>
                <Field label="Display Content">
                  <textarea
                    value={switchCase.content}
                    onChange={(e) => updateSwitchCase(switchCase.id, { content: e.target.value })}
                    className={`${inputCls} min-h-[50px] resize-y font-mono text-xs w-full`}
                    placeholder="Content to display for this case"
                  />
                </Field>
              </div>
            ))}
            <button
              onClick={addSwitchCase}
              className="w-full flex items-center justify-center gap-1 py-1.5 text-xs text-blue-500 border border-dashed border-blue-300 rounded-md hover:bg-blue-50 transition-colors"
            >
              <Plus className="w-3 h-3" /> Add Case
            </button>
          </Section>

          <Section label="Default Content">
            <Field label="When No Case Matches">
              <div
                onDragOver={(e) => handleContentDragOver(e, setDefaultContentDropOver)}
                onDragLeave={() => setDefaultContentDropOver(false)}
                onDrop={(e) => handleContentDrop(e, el.defaultContent, 'defaultContent', setDefaultContentDropOver)}
                className={defaultContentDropOver ? 'ring-2 ring-blue-400 ring-inset rounded bg-blue-50/50' : ''}
              >
                <textarea
                  value={el.defaultContent}
                  onChange={(e) => onUpdate({ defaultContent: e.target.value })}
                  className={`${inputCls} min-h-[60px] resize-y font-mono text-xs w-full`}
                  placeholder="Content when no case matches"
                />
              </div>
            </Field>
          </Section>
        </>
      )}

      <Section label="Typography">
        <Field label="Font Size (pt)">
          <input type="number" min={6} max={72} value={el.fontSize} onChange={(e) => onUpdate({ fontSize: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Font Weight">
          <select value={el.fontWeight} onChange={(e) => onUpdate({ fontWeight: e.target.value as FontWeight })} className={inputCls}>
            <option value="light">Light</option>
            <option value="normal">Normal</option>
            <option value="semibold">Semibold</option>
            <option value="bold">Bold</option>
          </select>
        </Field>
        <Field label="Alignment">
          <AlignButtons value={el.textAlign} onChange={(v) => onUpdate({ textAlign: v })} />
        </Field>
        <Field label="Color">
          <div className="flex items-center gap-2">
            <input type="color" value={el.color} onChange={(e) => onUpdate({ color: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
            <input value={el.color} onChange={(e) => onUpdate({ color: e.target.value })} className={`${inputCls} font-mono uppercase`} />
          </div>
        </Field>
        <div className="flex gap-2">
          <button
            onClick={() => onUpdate({ italic: !el.italic })}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs border transition-colors ${el.italic ? 'bg-blue-50 border-blue-300 text-blue-600' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
          >
            <Italic className="w-3 h-3" /> Italic
          </button>
          <button
            onClick={() => onUpdate({ underline: !el.underline })}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs border transition-colors ${el.underline ? 'bg-blue-50 border-blue-300 text-blue-600' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
          >
            <Underline className="w-3 h-3" /> Underline
          </button>
        </div>
      </Section>

      <Section label="Spacing">
        <Field label="Margin Top">
          <input type="number" min={0} value={el.marginTop} onChange={(e) => onUpdate({ marginTop: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Margin Bottom">
          <input type="number" min={0} value={el.marginBottom} onChange={(e) => onUpdate({ marginBottom: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Background">
          <input type="color" value={el.backgroundColor ?? '#ffffff'} onChange={(e) => onUpdate({ backgroundColor: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
        </Field>
        <Field label="Padding">
          <input type="number" min={0} value={el.padding ?? 0} onChange={(e) => onUpdate({ padding: Number(e.target.value) })} className={inputCls} />
        </Field>
      </Section>
    </div>
  );
}

// ─── Table Properties (with sortable columns) ──────────────────

function SortableColumnCard({
  col,
  index,
  onUpdateColumn,
  onRemove,
}: {
  col: TableColumn;
  index: number;
  onUpdateColumn: (id: string, u: Partial<TableColumn>) => void;
  onRemove: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: col.id });
  const style = transform ? { transform: CSS.Transform.toString(transform), transition } : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`border border-gray-200 rounded-md p-2 bg-gray-50 space-y-2 ${isDragging ? 'opacity-80 shadow-md z-10' : ''}`}
    >
      <div className="flex items-center justify-between gap-1">
        <span
          {...attributes}
          {...listeners}
          className="p-0.5 rounded text-gray-400 hover:text-blue-500 hover:bg-blue-50 cursor-grab active:cursor-grabbing touch-none"
          title="Drag to reorder column"
        >
          <GripVertical className="w-3 h-3" />
        </span>
        <span className="text-[10px] font-semibold text-gray-400">COLUMN {index + 1}</span>
        <button onClick={() => onRemove(col.id)} className="text-gray-300 hover:text-red-500 transition-colors ml-auto">
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
      <Field label="Header Label">
        <input value={col.label} onChange={(e) => onUpdateColumn(col.id, { label: e.target.value })} className={inputCls} />
      </Field>
      <Field label="Data Key">
        <input value={col.dataKey} onChange={(e) => onUpdateColumn(col.id, { dataKey: e.target.value })} className={`${inputCls} font-mono`} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Width (ratio)">
          <input type="number" min={1} value={col.width} onChange={(e) => onUpdateColumn(col.id, { width: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Format">
          <select value={col.format} onChange={(e) => onUpdateColumn(col.id, { format: e.target.value as NumberFormat })} className={inputCls}>
            <option value="none">Text</option>
            <option value="currency">Currency</option>
            <option value="decimal">Decimal</option>
            <option value="integer">Integer</option>
            <option value="percent">Percent</option>
          </select>
        </Field>
      </div>
      <Field label="Summary (totals row)">
        <select
          value={col.summary ?? 'none'}
          onChange={(e) => onUpdateColumn(col.id, { summary: e.target.value as ColumnSummaryType })}
          className={inputCls}
        >
          <option value="none">None</option>
          <option value="sum">Sum</option>
          <option value="count">Count</option>
          <option value="average">Average</option>
        </select>
      </Field>
      <Field label="Show in Totals">
        <Toggle
          value={col.showInTotals ?? true}
          onChange={(v) => onUpdateColumn(col.id, { showInTotals: v })}
        />
      </Field>
      <Field label="Show in Subtotals">
        <Toggle
          value={col.showInSubtotal ?? true}
          onChange={(v) => onUpdateColumn(col.id, { showInSubtotal: v })}
        />
      </Field>
      <Field label="Alignment">
        <AlignButtons value={col.align} onChange={(v) => onUpdateColumn(col.id, { align: v })} />
      </Field>
    </div>
  );
}

function TableProperties({ el, onUpdate }: { el: TableElement; onUpdate: (u: Partial<TableElement>) => void }) {
  function addColumn() {
    onUpdate({
      columns: [
        ...el.columns,
        { id: uuid(), label: 'New Column', dataKey: 'field', width: 1, align: 'left', format: 'none', summary: 'none' },
      ],
    });
  }

  function updateColumn(colId: string, updates: Partial<TableColumn>) {
    onUpdate({
      columns: el.columns.map((c) => (c.id === colId ? { ...c, ...updates } : c)),
    });
  }

  function removeColumn(colId: string) {
    onUpdate({ columns: el.columns.filter((c) => c.id !== colId) });
  }

  function reorderColumns(activeId: string, overId: string) {
    const fromIdx = el.columns.findIndex((c) => c.id === activeId);
    const toIdx = el.columns.findIndex((c) => c.id === overId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...el.columns];
    const [removed] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, removed);
    onUpdate({ columns: next });
  }

  function handleColumnDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) reorderColumns(String(active.id), String(over.id));
  }

  const [dataSourceDropOver, setDataSourceDropOver] = useState(false);
  function getPathFromDrop(e: React.DragEvent): string | null {
    if (e.dataTransfer.types.includes(DATA_PATH_DRAG_TYPE))
      return e.dataTransfer.getData(DATA_PATH_DRAG_TYPE);
    const t = e.dataTransfer.getData('text/plain');
    if (t && t.startsWith('{{') && t.endsWith('}}')) return t.slice(2, -2);
    return null;
  }
  function handleDataSourceDragOver(e: React.DragEvent) {
    if (e.dataTransfer.types.includes(DATA_PATH_DRAG_TYPE) || e.dataTransfer.types.includes('text/plain')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      setDataSourceDropOver(true);
    }
  }
  function handleDataSourceDrop(e: React.DragEvent) {
    e.preventDefault();
    setDataSourceDropOver(false);
    const path = getPathFromDrop(e);
    if (path) onUpdate({ dataSource: path });
  }
  return (
    <div className="p-3 space-y-3">
      <p className="text-xs text-gray-500 mb-1">
        Set data source, sort rows, drag columns to reorder, and set summary (Sum/Count/Average) per column.
      </p>
      <Field label="Data Source (JSON key path)">
        <div
          onDragOver={handleDataSourceDragOver}
          onDragLeave={() => setDataSourceDropOver(false)}
          onDrop={handleDataSourceDrop}
          className={dataSourceDropOver ? 'ring-2 ring-blue-400 ring-inset rounded bg-blue-50/50' : ''}
        >
          <input
            value={el.dataSource}
            onChange={(e) => onUpdate({ dataSource: e.target.value })}
            className={`${inputCls} font-mono w-full`}
            placeholder="e.g. items or drop from Data tree"
          />
        </div>
      </Field>

      <Section label="Title Row">
        <p className="text-[10px] text-gray-500 mb-1">
          Add a merged title row above column headers.
        </p>
        <Field label="Enable Title Row">
          <Toggle
            value={el.titleRow?.enabled ?? false}
            onChange={(v) => onUpdate({
              titleRow: {
                enabled: v,
                content: el.titleRow?.content ?? 'Table Title',
                backgroundColor: el.titleRow?.backgroundColor ?? '#1E40AF',
                textColor: el.titleRow?.textColor ?? '#FFFFFF',
                fontSize: el.titleRow?.fontSize ?? 12,
                fontWeight: el.titleRow?.fontWeight ?? 'bold',
                textAlign: el.titleRow?.textAlign ?? 'center',
              },
            })}
          />
        </Field>
        {el.titleRow?.enabled && (
          <>
            <Field label="Title Content">
              <input
                value={el.titleRow.content}
                onChange={(e) => onUpdate({ titleRow: { ...el.titleRow!, content: e.target.value } })}
                className={inputCls}
                placeholder="Table Title or {{binding}}"
              />
            </Field>
            <Field label="Background Color">
              <input
                type="color"
                value={el.titleRow.backgroundColor}
                onChange={(e) => onUpdate({ titleRow: { ...el.titleRow!, backgroundColor: e.target.value } })}
                className="w-8 h-8 rounded cursor-pointer border border-gray-200"
              />
            </Field>
            <Field label="Text Color">
              <input
                type="color"
                value={el.titleRow.textColor}
                onChange={(e) => onUpdate({ titleRow: { ...el.titleRow!, textColor: e.target.value } })}
                className="w-8 h-8 rounded cursor-pointer border border-gray-200"
              />
            </Field>
            <Field label="Font Size (pt)">
              <input
                type="number"
                min={8}
                max={24}
                value={el.titleRow.fontSize}
                onChange={(e) => onUpdate({ titleRow: { ...el.titleRow!, fontSize: Number(e.target.value) } })}
                className={inputCls}
              />
            </Field>
            <Field label="Font Weight">
              <select
                value={el.titleRow.fontWeight}
                onChange={(e) => onUpdate({ titleRow: { ...el.titleRow!, fontWeight: e.target.value as FontWeight } })}
                className={inputCls}
              >
                <option value="light">Light</option>
                <option value="normal">Normal</option>
                <option value="semibold">Semibold</option>
                <option value="bold">Bold</option>
              </select>
            </Field>
            <Field label="Alignment">
              <AlignButtons
                value={el.titleRow.textAlign}
                onChange={(v) => onUpdate({ titleRow: { ...el.titleRow!, textAlign: v } })}
              />
            </Field>
          </>
        )}
      </Section>

      <Section label="Sorting">
        <Field label="Sort by column">
          <select
            value={el.sortBy ?? ''}
            onChange={(e) => onUpdate({ sortBy: e.target.value || undefined })}
            className={inputCls}
          >
            <option value="">None</option>
            {el.columns.map((c) => (
              <option key={c.id} value={c.dataKey}>{c.label || c.dataKey}</option>
            ))}
          </select>
        </Field>
        {el.sortBy && (
          <Field label="Direction">
            <select
              value={el.sortDirection ?? 'asc'}
              onChange={(e) => onUpdate({ sortDirection: e.target.value as TableSortDirection })}
              className={inputCls}
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </Field>
        )}
      </Section>

      <Section label="Columns">
        <p className="text-[10px] text-gray-500 mb-1">Drag <GripVertical className="w-3 h-3 inline" /> to reorder.</p>
        <DndContext collisionDetection={closestCenter} onDragEnd={handleColumnDragEnd}>
          <SortableContext items={el.columns.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {el.columns.map((col, i) => (
                <SortableColumnCard
                  key={col.id}
                  col={col}
                  index={i}
                  onUpdateColumn={updateColumn}
                  onRemove={removeColumn}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
        <button onClick={addColumn} className="w-full flex items-center justify-center gap-1 py-1.5 text-xs text-blue-500 border border-dashed border-blue-300 rounded-md hover:bg-blue-50 transition-colors mt-2">
          <Plus className="w-3 h-3" /> Add Column
        </button>
      </Section>

      <Section label="Group By">
        <Field label="Enable Grouping">
          <Toggle
            value={el.groupBy?.enabled ?? false}
            onChange={(v) => onUpdate({
              groupBy: {
                enabled: v,
                columnKey: el.groupBy?.columnKey ?? '',
                showGroupHeader: el.groupBy?.showGroupHeader ?? true,
                showGroupSubtotals: el.groupBy?.showGroupSubtotals ?? true,
                groupHeaderBg: el.groupBy?.groupHeaderBg ?? '#E5E7EB',
                groupHeaderColor: el.groupBy?.groupHeaderColor ?? '#1F2937',
                collapseGroups: el.groupBy?.collapseGroups ?? false,
              },
            })}
          />
        </Field>
        {el.groupBy?.enabled && (
          <>
            <Field label="Group By Column">
              <select
                value={el.groupBy.columnKey}
                onChange={(e) => onUpdate({ groupBy: { ...el.groupBy!, columnKey: e.target.value } })}
                className={inputCls}
              >
                <option value="">Select column...</option>
                {el.columns.map((c) => (
                  <option key={c.id} value={c.dataKey}>{c.label || c.dataKey}</option>
                ))}
              </select>
            </Field>
            <Field label="Show Group Headers">
              <Toggle
                value={el.groupBy.showGroupHeader}
                onChange={(v) => onUpdate({ groupBy: { ...el.groupBy!, showGroupHeader: v } })}
              />
            </Field>
            <Field label="Show Group Subtotals">
              <Toggle
                value={el.groupBy.showGroupSubtotals}
                onChange={(v) => onUpdate({ groupBy: { ...el.groupBy!, showGroupSubtotals: v } })}
              />
            </Field>
            <Field label="Group Header Background">
              <input
                type="color"
                value={el.groupBy.groupHeaderBg}
                onChange={(e) => onUpdate({ groupBy: { ...el.groupBy!, groupHeaderBg: e.target.value } })}
                className="w-8 h-8 rounded cursor-pointer border border-gray-200"
              />
            </Field>
            <Field label="Group Header Text Color">
              <input
                type="color"
                value={el.groupBy.groupHeaderColor}
                onChange={(e) => onUpdate({ groupBy: { ...el.groupBy!, groupHeaderColor: e.target.value } })}
                className="w-8 h-8 rounded cursor-pointer border border-gray-200"
              />
            </Field>
          </>
        )}
      </Section>

      <Section label="Merged Cells">
        <p className="text-[10px] text-gray-500 mb-2">
          Merge cells to span multiple columns. Row -1 = header, -2 = totals row.
        </p>
        {(el.mergedCells ?? []).map((mc, idx) => (
          <div key={mc.id} className="border border-gray-200 rounded-md p-2 bg-gray-50 space-y-2 mb-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-gray-400">MERGE {idx + 1}</span>
              <button
                onClick={() => onUpdate({ mergedCells: (el.mergedCells ?? []).filter((m) => m.id !== mc.id) })}
                className="text-gray-300 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Row">
                <input
                  type="number"
                  value={mc.rowIndex}
                  onChange={(e) => onUpdate({
                    mergedCells: (el.mergedCells ?? []).map((m) =>
                      m.id === mc.id ? { ...m, rowIndex: Number(e.target.value) } : m
                    ),
                  })}
                  className={inputCls}
                  title="-1 for header, -2 for totals"
                />
              </Field>
              <Field label="Col">
                <input
                  type="number"
                  min={0}
                  max={el.columns.length - 1}
                  value={mc.colIndex}
                  onChange={(e) => onUpdate({
                    mergedCells: (el.mergedCells ?? []).map((m) =>
                      m.id === mc.id ? { ...m, colIndex: Number(e.target.value) } : m
                    ),
                  })}
                  className={inputCls}
                />
              </Field>
              <Field label="Span">
                <input
                  type="number"
                  min={1}
                  max={el.columns.length}
                  value={mc.colSpan}
                  onChange={(e) => onUpdate({
                    mergedCells: (el.mergedCells ?? []).map((m) =>
                      m.id === mc.id ? { ...m, colSpan: Number(e.target.value) } : m
                    ),
                  })}
                  className={inputCls}
                />
              </Field>
            </div>
            <Field label="Content (optional)">
              <input
                value={mc.content ?? ''}
                onChange={(e) => onUpdate({
                  mergedCells: (el.mergedCells ?? []).map((m) =>
                    m.id === mc.id ? { ...m, content: e.target.value || undefined } : m
                  ),
                })}
                className={inputCls}
                placeholder="Leave empty for default"
              />
            </Field>
            <Field label="Alignment">
              <AlignButtons
                value={mc.align ?? 'left'}
                onChange={(v) => onUpdate({
                  mergedCells: (el.mergedCells ?? []).map((m) =>
                    m.id === mc.id ? { ...m, align: v } : m
                  ),
                })}
              />
            </Field>
          </div>
        ))}
        <button
          onClick={() => onUpdate({
            mergedCells: [
              ...(el.mergedCells ?? []),
              { id: uuid(), rowIndex: 0, colIndex: 0, colSpan: 2 },
            ],
          })}
          className="w-full flex items-center justify-center gap-1 py-1.5 text-xs text-blue-500 border border-dashed border-blue-300 rounded-md hover:bg-blue-50 transition-colors"
        >
          <Plus className="w-3 h-3" /> Add Merged Cell
        </button>
      </Section>

      <Section label="Totals Row">
        <Field label="Show Totals">
          <Toggle value={el.showTotalsRow} onChange={(v) => onUpdate({ showTotalsRow: v })} />
        </Field>
        {el.showTotalsRow && (
          <>
            <Field label="Label">
              <input value={el.totalsLabel} onChange={(e) => onUpdate({ totalsLabel: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Sum Column (dataKey)">
              <input value={el.totalsColumn} onChange={(e) => onUpdate({ totalsColumn: e.target.value })} className={`${inputCls} font-mono`} />
            </Field>
          </>
        )}
      </Section>

      <Section label="Styles">
        <Field label="Header Background">
          <input type="color" value={el.styles.headerBg} onChange={(e) => onUpdate({ styles: { ...el.styles, headerBg: e.target.value } })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
        </Field>
        <Field label="Header Text Color">
          <input type="color" value={el.styles.headerColor} onChange={(e) => onUpdate({ styles: { ...el.styles, headerColor: e.target.value } })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
        </Field>
        <Field label="Alternate Row Bg">
          <div className="flex items-center gap-2">
            <Toggle value={el.styles.showAlternateRows} onChange={(v) => onUpdate({ styles: { ...el.styles, showAlternateRows: v } })} />
            {el.styles.showAlternateRows && (
              <input type="color" value={el.styles.altRowBg} onChange={(e) => onUpdate({ styles: { ...el.styles, altRowBg: e.target.value } })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
            )}
          </div>
        </Field>
        <Field label="Show Border">
          <div className="flex items-center gap-2">
            <Toggle value={el.styles.showBorder} onChange={(v) => onUpdate({ styles: { ...el.styles, showBorder: v } })} />
            {el.styles.showBorder && (
              <input type="color" value={el.styles.borderColor} onChange={(e) => onUpdate({ styles: { ...el.styles, borderColor: e.target.value } })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
            )}
          </div>
        </Field>
        <Field label="Cell Padding H">
          <input type="number" min={0} value={el.styles.cellPaddingH} onChange={(e) => onUpdate({ styles: { ...el.styles, cellPaddingH: Number(e.target.value) } })} className={inputCls} />
        </Field>
        <Field label="Cell Padding V">
          <input type="number" min={0} value={el.styles.cellPaddingV} onChange={(e) => onUpdate({ styles: { ...el.styles, cellPaddingV: Number(e.target.value) } })} className={inputCls} />
        </Field>
      </Section>

      <Section label="Spacing">
        <Field label="Margin Top">
          <input type="number" min={0} value={el.marginTop} onChange={(e) => onUpdate({ marginTop: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Margin Bottom">
          <input type="number" min={0} value={el.marginBottom} onChange={(e) => onUpdate({ marginBottom: Number(e.target.value) })} className={inputCls} />
        </Field>
      </Section>
    </div>
  );
}

// ─── Image Properties ─────────────────────────────────────────

function ImageProperties({ el, onUpdate }: { el: ImageElement; onUpdate: (u: Partial<ImageElement>) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onUpdate({ src: reader.result as string });
    reader.readAsDataURL(file);
  }

  return (
    <div className="p-3 space-y-3">
      <Field label="Image Source">
        <div className="space-y-2">
          <input
            value={el.src.startsWith('data:') ? '(uploaded file)' : el.src}
            readOnly={el.src.startsWith('data:')}
            onChange={(e) => onUpdate({ src: e.target.value })}
            className={inputCls}
            placeholder="https://... or upload below"
          />
          <input type="file" accept="image/*" ref={fileRef} className="hidden" onChange={handleFileUpload} />
          <button onClick={() => fileRef.current?.click()} className="w-full py-1.5 text-xs border border-dashed border-gray-300 rounded hover:border-blue-400 hover:text-blue-500 transition-colors text-gray-500">
            Upload Image
          </button>
        </div>
      </Field>

      <Field label="Alt Text">
        <input value={el.alt} onChange={(e) => onUpdate({ alt: e.target.value })} className={inputCls} />
      </Field>

      <Field label="Width (px)">
        <input type="number" min={10} max={700} value={el.width} onChange={(e) => onUpdate({ width: Number(e.target.value) })} className={inputCls} />
        <input type="range" min={10} max={700} value={el.width} onChange={(e) => onUpdate({ width: Number(e.target.value) })} className="w-full mt-1" />
      </Field>

      <Field label="Height (px, leave empty for auto)">
        <input type="number" min={10} value={el.height ?? ''} onChange={(e) => onUpdate({ height: e.target.value ? Number(e.target.value) : undefined })} className={inputCls} placeholder="auto" />
      </Field>

      <Field label="Alignment">
        <AlignButtons value={el.alignment} onChange={(v) => onUpdate({ alignment: v as 'left' | 'center' | 'right' })} justify={false} />
      </Field>

      <Section label="Spacing">
        <Field label="Margin Top">
          <input type="number" min={0} value={el.marginTop} onChange={(e) => onUpdate({ marginTop: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Margin Bottom">
          <input type="number" min={0} value={el.marginBottom} onChange={(e) => onUpdate({ marginBottom: Number(e.target.value) })} className={inputCls} />
        </Field>
      </Section>
    </div>
  );
}

// ─── Divider Properties ───────────────────────────────────────

function DividerProperties({ el, onUpdate }: { el: DividerElement; onUpdate: (u: Partial<DividerElement>) => void }) {
  return (
    <div className="p-3 space-y-3">
      <Field label="Color">
        <div className="flex items-center gap-2">
          <input type="color" value={el.color} onChange={(e) => onUpdate({ color: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
          <input value={el.color} onChange={(e) => onUpdate({ color: e.target.value })} className={`${inputCls} font-mono uppercase`} />
        </div>
      </Field>
      <Field label="Thickness (px)">
        <input type="number" min={1} max={20} value={el.thickness} onChange={(e) => onUpdate({ thickness: Number(e.target.value) })} className={inputCls} />
      </Field>
      <Field label="Margin Top">
        <input type="number" min={0} value={el.marginTop} onChange={(e) => onUpdate({ marginTop: Number(e.target.value) })} className={inputCls} />
      </Field>
      <Field label="Margin Bottom">
        <input type="number" min={0} value={el.marginBottom} onChange={(e) => onUpdate({ marginBottom: Number(e.target.value) })} className={inputCls} />
      </Field>
    </div>
  );
}

// ─── Spacer Properties ────────────────────────────────────────

function SpacerProperties({ el, onUpdate }: { el: SpacerElement; onUpdate: (u: Partial<SpacerElement>) => void }) {
  return (
    <div className="p-3 space-y-3">
      <Field label="Height (px)">
        <input type="number" min={4} max={200} value={el.height} onChange={(e) => onUpdate({ height: Number(e.target.value) })} className={inputCls} />
        <input type="range" min={4} max={200} value={el.height} onChange={(e) => onUpdate({ height: Number(e.target.value) })} className="w-full mt-1" />
      </Field>
    </div>
  );
}

// ─── Two Column Properties ────────────────────────────────────

function TwoColumnProperties({ el, onUpdate }: { el: TwoColumnElement; onUpdate: (u: Partial<TwoColumnElement>) => void }) {
  return (
    <div className="p-3 space-y-3">
      <Field label="Column Ratio">
        <div className="flex items-center gap-2">
          <input type="number" min={1} max={10} value={el.leftRatio} onChange={(e) => onUpdate({ leftRatio: Number(e.target.value) })} className={`${inputCls} w-16`} />
          <span className="text-gray-400 text-sm">:</span>
          <input type="number" min={1} max={10} value={el.rightRatio} onChange={(e) => onUpdate({ rightRatio: Number(e.target.value) })} className={`${inputCls} w-16`} />
        </div>
        <p className="text-[10px] text-gray-400 mt-1">e.g. 2:1 makes left column twice as wide</p>
      </Field>
      <Field label="Gap (px)">
        <input type="number" min={0} max={80} value={el.gap} onChange={(e) => onUpdate({ gap: Number(e.target.value) })} className={inputCls} />
      </Field>
      <Field label="Margin Top">
        <input type="number" min={0} value={el.marginTop} onChange={(e) => onUpdate({ marginTop: Number(e.target.value) })} className={inputCls} />
      </Field>
      <Field label="Margin Bottom">
        <input type="number" min={0} value={el.marginBottom} onChange={(e) => onUpdate({ marginBottom: Number(e.target.value) })} className={inputCls} />
      </Field>
      <p className="text-[10px] text-gray-400 bg-gray-50 rounded p-2">
        To edit elements inside each column, click them directly on the canvas.
      </p>
    </div>
  );
}

// ─── Multi-Column Properties ──────────────────────────────────

function MultiColumnProperties({ el, onUpdate }: { el: MultiColumnElement; onUpdate: (u: Partial<MultiColumnElement>) => void }) {
  function addColumn() {
    onUpdate({
      columns: [
        ...el.columns,
        { id: uuid(), width: 1, elements: [] },
      ],
    });
  }

  function removeColumn(colId: string) {
    if (el.columns.length <= 1) return; // Keep at least 1 column
    onUpdate({ columns: el.columns.filter((c) => c.id !== colId) });
  }

  function updateColumnWidth(colId: string, width: number) {
    onUpdate({
      columns: el.columns.map((c) => (c.id === colId ? { ...c, width } : c)),
    });
  }

  return (
    <div className="p-3 space-y-3">
      <p className="text-xs text-gray-500 mb-1">
        Configure columns with flexible widths. Click elements inside columns to edit them.
      </p>

      <Section label="Columns">
        <p className="text-[10px] text-gray-500 mb-2">
          {el.columns.length} column{el.columns.length > 1 ? 's' : ''}. Width ratios determine relative sizes.
        </p>
        <div className="space-y-2">
          {el.columns.map((col, idx) => (
            <div key={col.id} className="border border-gray-200 rounded-md p-2 bg-gray-50">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-gray-400">COLUMN {idx + 1}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-gray-400">{col.elements.length} element{col.elements.length !== 1 ? 's' : ''}</span>
                  {el.columns.length > 1 && (
                    <button
                      onClick={() => removeColumn(col.id)}
                      className="text-gray-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2">
                <Field label="Width Ratio">
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={col.width}
                    onChange={(e) => updateColumnWidth(col.id, Number(e.target.value))}
                    className={inputCls}
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={addColumn}
          className="w-full flex items-center justify-center gap-1 py-1.5 text-xs text-blue-500 border border-dashed border-blue-300 rounded-md hover:bg-blue-50 transition-colors mt-2"
        >
          <Plus className="w-3 h-3" /> Add Column
        </button>
      </Section>

      <Section label="Layout">
        <Field label="Gap Between Columns (px)">
          <input type="number" min={0} max={80} value={el.gap} onChange={(e) => onUpdate({ gap: Number(e.target.value) })} className={inputCls} />
        </Field>
      </Section>

      <Section label="Spacing">
        <Field label="Margin Top">
          <input type="number" min={0} value={el.marginTop} onChange={(e) => onUpdate({ marginTop: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Margin Bottom">
          <input type="number" min={0} value={el.marginBottom} onChange={(e) => onUpdate({ marginBottom: Number(e.target.value) })} className={inputCls} />
        </Field>
      </Section>

      <p className="text-[10px] text-gray-400 bg-gray-50 rounded p-2">
        To add elements to a column, click the "+" button inside that column on the canvas.
      </p>
    </div>
  );
}

// ─── Shared UI primitives ─────────────────────────────────────

const inputCls =
  'w-full px-2 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] font-medium text-gray-500 mb-1 uppercase tracking-wider">
        {label}
      </label>
      {children}
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-gray-100 pt-3">
      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">{label}</p>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`relative w-10 h-5 rounded-full transition-colors ${value ? 'bg-blue-500' : 'bg-gray-200'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-5' : ''}`}
      />
    </button>
  );
}

function AlignButtons({
  value,
  onChange,
  justify = true,
}: {
  value: TextAlign | string;
  onChange: (v: TextAlign) => void;
  justify?: boolean;
}) {
  const options: { val: TextAlign; icon: React.ReactNode }[] = [
    { val: 'left', icon: <AlignLeft className="w-3 h-3" /> },
    { val: 'center', icon: <AlignCenter className="w-3 h-3" /> },
    { val: 'right', icon: <AlignRight className="w-3 h-3" /> },
    ...(justify ? [{ val: 'justify' as TextAlign, icon: <AlignJustify className="w-3 h-3" /> }] : []),
  ];

  return (
    <div className="flex gap-0.5">
      {options.map(({ val, icon }) => (
        <button
          key={val}
          onClick={() => onChange(val)}
          className={`p-1.5 rounded transition-colors ${
            value === val
              ? 'bg-blue-100 text-blue-600 border border-blue-300'
              : 'border border-gray-200 text-gray-500 hover:bg-gray-50'
          }`}
        >
          {icon}
        </button>
      ))}
    </div>
  );
}
