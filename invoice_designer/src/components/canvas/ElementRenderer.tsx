import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Trash2, Copy, Plus, Type, Table2, Image, Minus, ArrowUpDown, GitBranch, X } from 'lucide-react';
import { v4 as uuid } from 'uuid';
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
  ColumnSummaryType,
  ElementType,
} from '../../types/invoice';
import { useInvoiceStore, SectionTarget, createElement } from '../../store/invoiceStore';
import { DATA_PATH_DRAG_TYPE } from '../../constants/drag';
import { resolveTemplate, resolveDataSource, formatValue, sortRows, getColumnSummary, groupRowsByKey, getGroupSubtotals, evaluateCondition, evaluateSwitchCondition } from '../../utils/dataBindings';

interface ElementRendererProps {
  element: InvoiceElement;
  sectionTarget: SectionTarget;
  isSelected?: boolean; // when omitted, reads from store (used by nested children)
  nested?: boolean;     // true = no drag handle, no sortable
}

// ── Single unified element renderer (top-level + nested) ─────
export function ElementRenderer({
  element,
  sectionTarget,
  isSelected: isSelectedProp,
  nested = false,
}: ElementRendererProps) {
  const { selectElement, removeElement, addElement, selectedId } = useInvoiceStore();
  const data = useInvoiceStore((s) => s.data);

  // Always call useSortable (hooks must not be conditional); disable when nested
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: element.id,
    disabled: nested,
  });

  const isSelected = isSelectedProp ?? (selectedId === element.id);

  const style = nested
    ? undefined
    : { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };

  function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    selectElement(element.id);
  }

  function handleDelete(e: React.MouseEvent) {
    e.stopPropagation();
    removeElement(element.id);
  }

  function handleDuplicate(e: React.MouseEvent) {
    e.stopPropagation();
    const cloned = JSON.parse(JSON.stringify(element));
    cloned.id = uuid();
    addElement(sectionTarget, cloned);
  }

  return (
    <div
      ref={nested ? undefined : setNodeRef}
      style={style}
      onClick={handleClick}
      className={`group relative rounded transition-all ${nested ? 'cursor-pointer' : ''} ${
        isSelected
          ? 'ring-2 ring-blue-500 ring-offset-1'
          : 'hover:ring-1 hover:ring-blue-300 hover:ring-offset-1'
      }`}
    >
      <div
        className={`absolute -top-7 right-0 flex items-center gap-0.5 bg-white border border-gray-200 rounded shadow-sm px-1 py-0.5 z-10 transition-opacity ${
          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
      >
        {!nested && (
          <button
            {...attributes}
            {...listeners}
            className="p-1 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing"
            title="Drag to reorder"
          >
            <GripVertical className="w-3 h-3" />
          </button>
        )}
        <button onClick={handleDuplicate} className="p-1 text-gray-400 hover:text-blue-500" title="Duplicate">
          <Copy className="w-3 h-3" />
        </button>
        <button onClick={handleDelete} className="p-1 text-gray-400 hover:text-red-500" title="Delete">
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
      <ElementContent element={element} data={data} sectionTarget={sectionTarget} />
    </div>
  );
}

// ── Content dispatcher ─────────────────────────────────────────
function ElementContent({
  element,
  data,
  sectionTarget,
}: {
  element: InvoiceElement;
  data: Record<string, unknown>;
  sectionTarget: SectionTarget;
}) {
  switch (element.type) {
    case 'text':             return <TextElementView el={element} data={data} sectionTarget={sectionTarget} />;
    case 'conditional-text': return <ConditionalTextElementView el={element} data={data} />;
    case 'table':            return <TableElementView el={element} data={data} />;
    case 'image':            return <ImageElementView el={element} />;
    case 'divider':          return <DividerElementView el={element} />;
    case 'spacer':           return <SpacerElementView el={element} />;
    case 'two-column':       return <TwoColumnElementView el={element} data={data} sectionTarget={sectionTarget} />;
    case 'multi-column':     return <MultiColumnElementView el={element} data={data} sectionTarget={sectionTarget} />;
    default:                 return null;
  }
}

// ── Text (with drop target for data path binding) ───────────────
function TextElementView({
  el,
  data,
  sectionTarget,
}: {
  el: TextElement;
  data: Record<string, unknown>;
  sectionTarget: SectionTarget;
}) {
  const updateElement = useInvoiceStore((s) => s.updateElement);
  const [isDragOver, setIsDragOver] = React.useState(false);
  const resolved = resolveTemplate(el.content, data);
  const fontWeightMap: Record<string, string> = { normal: '400', light: '300', semibold: '600', bold: '700' };

  function handleDragOver(e: React.DragEvent) {
    if (e.dataTransfer.types.includes(DATA_PATH_DRAG_TYPE) || (e.dataTransfer.types.includes('text/plain') && e.dataTransfer.getData('text/plain').startsWith('{{'))) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      setIsDragOver(true);
    }
  }
  function handleDragLeave() {
    setIsDragOver(false);
  }
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
    const binding = e.dataTransfer.getData(DATA_PATH_DRAG_TYPE)
      ? `{{${e.dataTransfer.getData(DATA_PATH_DRAG_TYPE)}}}`
      : e.dataTransfer.getData('text/plain');
    if (binding && (binding.startsWith('{{') && binding.endsWith('}}'))) {
      const newContent = (el.content || '') + (el.content ? ' ' : '') + binding;
      updateElement(el.id, { content: newContent });
    }
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded transition-colors ${isDragOver ? 'ring-2 ring-blue-400 ring-inset bg-blue-50/50' : ''}`}
    >
      <p
        style={{
          display: 'block',
          fontSize: `${el.fontSize * 1.333}px`,
          fontWeight: fontWeightMap[el.fontWeight] ?? '400',
          textAlign: el.textAlign,
          color: el.color,
          fontStyle: el.italic ? 'italic' : 'normal',
          textDecoration: el.underline ? 'underline' : 'none',
          marginTop: el.marginTop,
          marginBottom: el.marginBottom,
          backgroundColor: el.backgroundColor,
          padding: el.padding,
          whiteSpace: 'pre-wrap',
          lineHeight: 1.5,
        }}
      >
        {resolved}
      </p>
    </div>
  );
}

// ── Conditional Text ───────────────────────────────────────────
function ConditionalTextElementView({
  el,
  data,
}: {
  el: ConditionalTextElement;
  data: Record<string, unknown>;
}) {
  const fontWeightMap: Record<string, string> = { normal: '400', light: '300', semibold: '600', bold: '700' };

  // Get actual value from data for debugging
  const getActualValue = (path: string) => {
    if (!path) return '<no path set>';
    const value = path.split('.').reduce<unknown>((current, key) => {
      if (current === null || current === undefined) return undefined;
      return (current as Record<string, unknown>)[key];
    }, data);
    return value === undefined ? '<not found>' : String(value);
  };

  // Determine which content to display based on mode
  let content: string;
  let conditionInfo: string;

  if (el.mode === 'if') {
    const conditionResult = evaluateCondition(el.condition, data);
    const actualValue = getActualValue(el.condition.dataPath);
    content = conditionResult ? el.trueContent : el.falseContent;
    conditionInfo = `IF "${actualValue}" ${el.condition.operator} "${el.condition.value || ''}" → ${conditionResult ? 'TRUE' : 'FALSE'}`;
  } else {
    content = evaluateSwitchCondition(el.switchDataPath, el.cases, el.defaultContent, data);
    const actualValue = getActualValue(el.switchDataPath);
    const matchedCase = el.cases.find((c) => c.content === content);
    conditionInfo = `SWITCH "${actualValue}" → ${matchedCase ? `case "${matchedCase.value}"` : 'default'}`;
  }

  const resolved = resolveTemplate(content, data);

  return (
    <div className="relative">
      {/* Condition indicator badge */}
      <div className="absolute -top-5 left-0 text-[9px] font-mono text-purple-500 bg-purple-50 px-1.5 py-0.5 rounded truncate max-w-full">
        {conditionInfo}
      </div>
      <p
        style={{
          display: 'block',
          fontSize: `${el.fontSize * 1.333}px`,
          fontWeight: fontWeightMap[el.fontWeight] ?? '400',
          textAlign: el.textAlign,
          color: el.color,
          fontStyle: el.italic ? 'italic' : 'normal',
          textDecoration: el.underline ? 'underline' : 'none',
          marginTop: el.marginTop,
          marginBottom: el.marginBottom,
          backgroundColor: el.backgroundColor,
          padding: el.padding,
          whiteSpace: 'pre-wrap',
          lineHeight: 1.5,
        }}
      >
        {resolved || <span className="text-gray-400 italic">No content to display</span>}
      </p>
    </div>
  );
}

// ── Table ─────────────────────────────────────────────────────
function TableElementView({ el, data }: { el: TableElement; data: Record<string, unknown> }) {
  let rows = resolveDataSource(data, el.dataSource);
  if (el.sortBy) {
    rows = sortRows(rows, el.sortBy, el.sortDirection ?? 'asc');
  }
  const { styles } = el;
  const totalCols = el.columns.reduce((sum, c) => sum + (c.width || 1), 0);
  const colWidth = (col: typeof el.columns[0]) => `${((col.width || 1) / totalCols) * 100}%`;

  const legacyTotal =
    el.showTotalsRow && el.totalsColumn
      ? rows.reduce((sum, row) => sum + Number(row[el.totalsColumn] ?? 0), 0)
      : null;

  // GROUP BY logic
  const groupByEnabled = el.groupBy?.enabled && el.groupBy?.columnKey;
  const groups = groupByEnabled ? groupRowsByKey(rows, el.groupBy!.columnKey) : null;

  // Helper to check if a cell is merged (covered by another cell's span)
  const isCellMerged = (rowIdx: number, colIdx: number): boolean => {
    if (!el.mergedCells) return false;
    return el.mergedCells.some((mc) => {
      if (mc.rowIndex !== rowIdx) return false;
      return colIdx > mc.colIndex && colIdx < mc.colIndex + mc.colSpan;
    });
  };

  // Helper to get merge info for a cell
  const getMergeInfo = (rowIdx: number, colIdx: number) => {
    if (!el.mergedCells) return null;
    return el.mergedCells.find((mc) => mc.rowIndex === rowIdx && mc.colIndex === colIdx);
  };

  // Render a single data row
  const renderDataRow = (row: Record<string, unknown>, rowIdx: number, globalRowIdx: number) => (
    <tr
      key={`row-${globalRowIdx}`}
      style={{
        backgroundColor:
          styles.showAlternateRows && globalRowIdx % 2 === 1 ? styles.altRowBg : styles.rowBg,
      }}
    >
      {el.columns.map((col, colIdx) => {
        if (isCellMerged(rowIdx, colIdx)) return null;
        const mergeInfo = getMergeInfo(rowIdx, colIdx);
        return (
          <td
            key={col.id}
            colSpan={mergeInfo?.colSpan}
            rowSpan={mergeInfo?.rowSpan}
            style={{
              textAlign: mergeInfo?.align ?? col.align,
              color: styles.rowColor,
              padding: `${styles.cellPaddingV}px ${styles.cellPaddingH}px`,
              border: styles.showBorder ? `1px solid ${styles.borderColor}` : 'none',
            }}
          >
            {mergeInfo?.content ?? formatValue(row[col.dataKey], col.format, col.currencySymbol)}
          </td>
        );
      })}
    </tr>
  );

  // Render group header row
  const renderGroupHeader = (groupValue: unknown, groupKey: string) => (
    <tr
      key={`group-header-${groupKey}`}
      style={{
        backgroundColor: el.groupBy?.groupHeaderBg ?? '#E5E7EB',
      }}
    >
      <td
        colSpan={el.columns.length}
        style={{
          color: el.groupBy?.groupHeaderColor ?? '#1F2937',
          padding: `${styles.cellPaddingV}px ${styles.cellPaddingH}px`,
          border: styles.showBorder ? `1px solid ${styles.borderColor}` : 'none',
          fontWeight: 600,
        }}
      >
        {el.groupBy?.columnKey}: {String(groupValue)}
      </td>
    </tr>
  );

  // Render group subtotals row
  const renderGroupSubtotals = (groupRows: Record<string, unknown>[], groupKey: string) => {
    const subtotals = getGroupSubtotals(groupRows, el.columns);
    return (
      <tr
        key={`group-subtotal-${groupKey}`}
        style={{
          backgroundColor: styles.rowBg,
          fontWeight: 600,
          fontStyle: 'italic',
        }}
      >
        {el.columns.map((col, colIdx) => {
          const subtotalVal = subtotals[col.dataKey];
          const displayVal = subtotalVal !== undefined && subtotalVal !== null
            ? typeof subtotalVal === 'number'
              ? formatValue(subtotalVal, col.format, col.currencySymbol)
              : String(subtotalVal)
            : colIdx === 0
              ? 'Subtotal'
              : '';
          return (
            <td
              key={col.id}
              style={{
                textAlign: col.align,
                color: styles.rowColor,
                padding: `${styles.cellPaddingV}px ${styles.cellPaddingH}px`,
                border: styles.showBorder ? `1px solid ${styles.borderColor}` : 'none',
              }}
            >
              {displayVal}
            </td>
          );
        })}
      </tr>
    );
  };

  // Render totals row
  const renderTotalsRow = (allRows: Record<string, unknown>[]) => (
    <tr style={{ backgroundColor: styles.rowBg, fontWeight: 700 }}>
      {el.columns.map((col, colIdx) => {
        if (isCellMerged(-2, colIdx)) return null;
        const mergeInfo = getMergeInfo(-2, colIdx);
        const summaryType = col.summary ?? 'none';
        // Auto-sum numeric columns if no explicit summary set
        // Respect showInTotals - if false, don't show value
        const showInTotals = col.showInTotals !== false;
        const isNumericFormat = ['currency', 'decimal', 'integer'].includes(col.format);
        const effectiveSummary = showInTotals
          ? (summaryType !== 'none' ? summaryType : (isNumericFormat ? 'sum' : 'none'))
          : 'none';
        const hasSummary = effectiveSummary !== 'none';
        const summaryVal = hasSummary ? getColumnSummary(allRows, col.dataKey, effectiveSummary as ColumnSummaryType) : null;
        const displayVal = mergeInfo?.content ?? (hasSummary && summaryVal !== null
          ? typeof summaryVal === 'number'
            ? formatValue(summaryVal, col.format, col.currencySymbol)
            : String(summaryVal)
          : colIdx === 0
            ? el.totalsLabel
            : '');
        return (
          <td
            key={col.id}
            colSpan={mergeInfo?.colSpan}
            rowSpan={mergeInfo?.rowSpan}
            style={{
              textAlign: mergeInfo?.align ?? col.align,
              color: styles.rowColor,
              padding: `${styles.cellPaddingV}px ${styles.cellPaddingH}px`,
              border: styles.showBorder ? `1px solid ${styles.borderColor}` : 'none',
            }}
          >
            {displayVal}
          </td>
        );
      })}
    </tr>
  );

  // Font weight mapping for title row
  const fontWeightMap: Record<string, string> = { normal: '400', light: '300', semibold: '600', bold: '700' };

  return (
    <div style={{ marginTop: el.marginTop, marginBottom: el.marginBottom, fontSize: `${styles.rowFontSize * 1.333}px` }}>
      <table className="w-full border-collapse">
        <thead>
          {/* Title Row (merged super header) */}
          {el.titleRow?.enabled && (
            <tr>
              <th
                colSpan={el.columns.length}
                style={{
                  backgroundColor: el.titleRow.backgroundColor,
                  color: el.titleRow.textColor,
                  fontSize: `${el.titleRow.fontSize * 1.333}px`,
                  fontWeight: fontWeightMap[el.titleRow.fontWeight] ?? '700',
                  textAlign: el.titleRow.textAlign,
                  padding: `${styles.cellPaddingV}px ${styles.cellPaddingH}px`,
                  border: styles.showBorder ? `1px solid ${styles.borderColor}` : 'none',
                }}
              >
                {resolveTemplate(el.titleRow.content, data)}
              </th>
            </tr>
          )}
          {/* Column Headers */}
          <tr>
            {el.columns.map((col, colIdx) => {
              if (isCellMerged(-1, colIdx)) return null;
              const mergeInfo = getMergeInfo(-1, colIdx);
              return (
                <th
                  key={col.id}
                  colSpan={mergeInfo?.colSpan}
                  rowSpan={mergeInfo?.rowSpan}
                  style={{
                    width: colWidth(col),
                    backgroundColor: styles.headerBg,
                    color: styles.headerColor,
                    textAlign: mergeInfo?.align ?? col.align,
                    fontSize: `${styles.headerFontSize * 1.333}px`,
                    padding: `${styles.cellPaddingV}px ${styles.cellPaddingH}px`,
                    border: styles.showBorder ? `1px solid ${styles.borderColor}` : 'none',
                    fontWeight: 600,
                  }}
                >
                  {mergeInfo?.content ?? col.label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={el.columns.length}
                style={{
                  textAlign: 'center',
                  padding: `${styles.cellPaddingV * 2}px`,
                  color: '#9CA3AF',
                  border: styles.showBorder ? `1px solid ${styles.borderColor}` : 'none',
                }}
              >
                No data — bind to <code className="bg-gray-100 px-1 rounded">"{el.dataSource}"</code> in your data JSON
              </td>
            </tr>
          ) : groupByEnabled && groups ? (
            // Render grouped rows
            groups.map((group, groupIdx) => (
              <React.Fragment key={`group-${groupIdx}`}>
                {el.groupBy?.showGroupHeader && renderGroupHeader(group.groupValue, group.groupKey)}
                {group.rows.map((row, rowIdx) => {
                  const globalIdx = groups.slice(0, groupIdx).reduce((sum, g) => sum + g.rows.length, 0) + rowIdx;
                  return renderDataRow(row, globalIdx, globalIdx);
                })}
                {el.groupBy?.showGroupSubtotals && renderGroupSubtotals(group.rows, group.groupKey)}
              </React.Fragment>
            ))
          ) : (
            // Render flat rows
            rows.map((row, rowIdx) => renderDataRow(row, rowIdx, rowIdx))
          )}
          {el.showTotalsRow && (legacyTotal !== null || el.columns.some((c) =>
            (c.summary ?? 'none') !== 'none' || ['currency', 'decimal', 'integer'].includes(c.format)
          )) && renderTotalsRow(rows)}
        </tbody>
      </table>
    </div>
  );
}

// ── Image ─────────────────────────────────────────────────────
function ImageElementView({ el }: { el: ImageElement }) {
  const alignMap: Record<string, string> = { left: 'flex-start', center: 'center', right: 'flex-end' };
  return (
    <div style={{ display: 'flex', justifyContent: alignMap[el.alignment], marginTop: el.marginTop, marginBottom: el.marginBottom }}>
      {el.src ? (
        <img src={el.src} alt={el.alt} style={{ width: el.width, height: el.height, objectFit: 'contain' }} />
      ) : (
        <div
          style={{ width: el.width, height: el.height ?? 60 }}
          className="bg-gray-100 border-2 border-dashed border-gray-300 rounded flex items-center justify-center text-gray-400 text-xs"
        >
          <span>Image / Logo</span>
        </div>
      )}
    </div>
  );
}

// ── Divider ───────────────────────────────────────────────────
function DividerElementView({ el }: { el: DividerElement }) {
  return (
    <div
      style={{
        marginTop: el.marginTop,
        marginBottom: el.marginBottom,
        borderTop: `${el.thickness}px solid ${el.color}`,
      }}
    />
  );
}

// ── Spacer ────────────────────────────────────────────────────
function SpacerElementView({ el }: { el: SpacerElement }) {
  return (
    <div
      style={{ height: el.height }}
      className="relative flex items-center justify-center group-hover:bg-blue-50 group-hover:border-dashed group-hover:border group-hover:border-blue-200 rounded transition-all"
    >
      <span className="text-[9px] text-gray-300 group-hover:text-blue-300">{el.height}px spacer</span>
    </div>
  );
}

// ── Two Column ────────────────────────────────────────────────
function TwoColumnElementView({
  el,
  data,
  sectionTarget,
}: {
  el: TwoColumnElement;
  data: Record<string, unknown>;
  sectionTarget: SectionTarget;
}) {
  const { addElementToColumn } = useInvoiceStore();
  const [pickerSide, setPickerSide] = useState<'left' | 'right' | null>(null);

  function handleAddElement(side: 'left' | 'right', type: ElementType, e?: React.MouseEvent) {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const newEl = createElement(type);
    addElementToColumn(el.id, side, newEl);
    setPickerSide(null);
  }

  function togglePicker(side: 'left' | 'right', e: React.MouseEvent) {
    e.stopPropagation();
    setPickerSide(pickerSide === side ? null : side);
  }

  function ColumnAddButton({ side }: { side: 'left' | 'right' }) {
    return (
      <div className="relative">
        <button
          onClick={(e) => togglePicker(side, e)}
          className="w-full mt-1 py-1 flex items-center justify-center gap-1 text-[10px] text-gray-300 hover:text-blue-400 border border-dashed border-gray-200 hover:border-blue-300 rounded transition-colors"
        >
          <Plus className="w-2.5 h-2.5" /> Add element
        </button>
        {pickerSide === side && (
          <ElementTypePicker
            onSelect={(type, e) => handleAddElement(side, type, e)}
            onClose={() => setPickerSide(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: el.gap, marginTop: el.marginTop, marginBottom: el.marginBottom }}>
      <div style={{ flex: el.leftRatio, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {el.leftElements.length === 0 ? (
          <div className="relative">
            <button
              onClick={(e) => togglePicker('left', e)}
              className="w-full border-2 border-dashed border-gray-200 hover:border-blue-300 rounded p-3 text-xs text-gray-400 hover:text-blue-400 text-center min-h-[40px] flex items-center justify-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" /> Add to left column
            </button>
            {pickerSide === 'left' && (
              <ElementTypePicker
                onSelect={(type, e) => handleAddElement('left', type, e)}
                onClose={() => setPickerSide(null)}
              />
            )}
          </div>
        ) : (
          <>
            {el.leftElements.map((child) => (
              <ElementRenderer key={child.id} element={child} sectionTarget={sectionTarget} nested />
            ))}
            <ColumnAddButton side="left" />
          </>
        )}
      </div>
      <div style={{ flex: el.rightRatio, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {el.rightElements.length === 0 ? (
          <div className="relative">
            <button
              onClick={(e) => togglePicker('right', e)}
              className="w-full border-2 border-dashed border-gray-200 hover:border-blue-300 rounded p-3 text-xs text-gray-400 hover:text-blue-400 text-center min-h-[40px] flex items-center justify-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" /> Add to right column
            </button>
            {pickerSide === 'right' && (
              <ElementTypePicker
                onSelect={(type, e) => handleAddElement('right', type, e)}
                onClose={() => setPickerSide(null)}
              />
            )}
          </div>
        ) : (
          <>
            {el.rightElements.map((child) => (
              <ElementRenderer key={child.id} element={child} sectionTarget={sectionTarget} nested />
            ))}
            <ColumnAddButton side="right" />
          </>
        )}
      </div>
    </div>
  );
}

// ── Element Type Picker (for adding elements to columns) ─────
const ADDABLE_ELEMENT_TYPES: { type: ElementType; label: string; icon: React.ReactNode }[] = [
  { type: 'text', label: 'Text', icon: <Type className="w-3.5 h-3.5" /> },
  { type: 'image', label: 'Image', icon: <Image className="w-3.5 h-3.5" /> },
  { type: 'conditional-text', label: 'Conditional', icon: <GitBranch className="w-3.5 h-3.5" /> },
  { type: 'table', label: 'Table', icon: <Table2 className="w-3.5 h-3.5" /> },
  { type: 'divider', label: 'Divider', icon: <Minus className="w-3.5 h-3.5" /> },
  { type: 'spacer', label: 'Spacer', icon: <ArrowUpDown className="w-3.5 h-3.5" /> },
];

function ElementTypePicker({
  onSelect,
  onClose,
}: {
  onSelect: (type: ElementType, e: React.MouseEvent) => void;
  onClose: () => void;
}) {
  function handleSelect(type: ElementType, e: React.MouseEvent) {
    e.stopPropagation();
    e.preventDefault();
    onSelect(type, e);
  }

  function handleClose(e: React.MouseEvent) {
    e.stopPropagation();
    e.preventDefault();
    onClose();
  }

  return (
    <div
      className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between mb-2 pb-1 border-b border-gray-100">
        <span className="text-[10px] font-semibold text-gray-500 uppercase">Add Element</span>
        <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
          <X className="w-3 h-3" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1">
        {ADDABLE_ELEMENT_TYPES.map(({ type, label, icon }) => (
          <button
            key={type}
            onClick={(e) => handleSelect(type, e)}
            className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded transition-colors"
          >
            <span className="text-gray-400">{icon}</span>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Multi-Column ─────────────────────────────────────────────
function MultiColumnElementView({
  el,
  data,
  sectionTarget,
}: {
  el: MultiColumnElement;
  data: Record<string, unknown>;
  sectionTarget: SectionTarget;
}) {
  const { addElementToMultiColumn } = useInvoiceStore();
  const [pickerColumnId, setPickerColumnId] = useState<string | null>(null);

  function handleAddElement(columnId: string, type: ElementType, e?: React.MouseEvent) {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const newEl = createElement(type);
    addElementToMultiColumn(el.id, columnId, newEl);
    setPickerColumnId(null);
  }

  function togglePicker(columnId: string, e: React.MouseEvent) {
    e.stopPropagation();
    setPickerColumnId(pickerColumnId === columnId ? null : columnId);
  }

  const totalWidth = el.columns.reduce((sum, c) => sum + c.width, 0);

  return (
    <div style={{ display: 'flex', gap: el.gap, marginTop: el.marginTop, marginBottom: el.marginBottom }}>
      {el.columns.map((col, idx) => (
        <div
          key={col.id}
          style={{ flex: col.width, minWidth: 0, display: 'flex', flexDirection: 'column' }}
          className="relative"
        >
          {/* Column header indicator */}
          <div className="text-[9px] text-gray-400 mb-1 text-center">
            Col {idx + 1} ({Math.round((col.width / totalWidth) * 100)}%)
          </div>
          {col.elements.length === 0 ? (
            <div className="relative">
              <button
                onClick={(e) => togglePicker(col.id, e)}
                className="w-full border-2 border-dashed border-gray-200 hover:border-blue-300 rounded p-3 text-xs text-gray-400 hover:text-blue-400 text-center min-h-[40px] flex items-center justify-center gap-1 transition-colors"
              >
                <Plus className="w-3 h-3" /> Add element
              </button>
              {pickerColumnId === col.id && (
                <ElementTypePicker
                  onSelect={(type, e) => handleAddElement(col.id, type, e)}
                  onClose={() => setPickerColumnId(null)}
                />
              )}
            </div>
          ) : (
            <>
              {col.elements.map((child) => (
                <ElementRenderer key={child.id} element={child} sectionTarget={sectionTarget} nested />
              ))}
              <div className="relative">
                <button
                  onClick={(e) => togglePicker(col.id, e)}
                  className="w-full mt-1 py-1 flex items-center justify-center gap-1 text-[10px] text-gray-300 hover:text-blue-400 border border-dashed border-gray-200 hover:border-blue-300 rounded transition-colors"
                >
                  <Plus className="w-2.5 h-2.5" /> Add element
                </button>
                {pickerColumnId === col.id && (
                  <ElementTypePicker
                    onSelect={(type, e) => handleAddElement(col.id, type, e)}
                    onClose={() => setPickerColumnId(null)}
                  />
                )}
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
