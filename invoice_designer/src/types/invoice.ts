// ============================================================
// PRIMITIVE / SHARED TYPES
// ============================================================

export type ElementType =
  | 'text'
  | 'table'
  | 'image'
  | 'divider'
  | 'spacer'
  | 'two-column'
  | 'multi-column'
  | 'conditional-text';

export type FontWeight = 'normal' | 'bold' | 'semibold' | 'light';
export type TextAlign = 'left' | 'center' | 'right' | 'justify';
export type ImageAlign = 'left' | 'center' | 'right';
export type NumberFormat = 'currency' | 'decimal' | 'integer' | 'percent' | 'none';
export type PageSize = 'A4' | 'LETTER' | 'LEGAL';

// ============================================================
// BASE ELEMENT
// ============================================================

export interface BaseElement {
  id: string;
  type: ElementType;
}

// ============================================================
// TEXT ELEMENT
// ============================================================

export interface TextElement extends BaseElement {
  type: 'text';
  content: string;       // supports {{variable.path}} bindings
  fontSize: number;      // pt
  fontWeight: FontWeight;
  textAlign: TextAlign;
  color: string;         // hex
  italic: boolean;
  underline: boolean;
  marginTop: number;
  marginBottom: number;
  backgroundColor?: string;
  padding?: number;
}

// ============================================================
// CONDITIONAL TEXT ELEMENT
// ============================================================

export type ConditionOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'greaterThan'
  | 'lessThan'
  | 'greaterThanOrEqual'
  | 'lessThanOrEqual'
  | 'isEmpty'
  | 'isNotEmpty';

export type ConditionalMode = 'if' | 'switch';

export interface ConditionConfig {
  dataPath: string;           // path to data field, e.g. "invoice.feeType"
  operator: ConditionOperator;
  value: string;              // value to compare against (ignored for isEmpty/isNotEmpty)
}

// Switch case branch - used when mode is 'switch'
export interface SwitchCase {
  id: string;
  value: string;              // value to match against dataPath
  content: string;            // content to display when matched (supports {{bindings}})
}

export interface ConditionalTextElement extends BaseElement {
  type: 'conditional-text';
  mode: ConditionalMode;      // 'if' for binary, 'switch' for multiple branches
  // IF mode fields
  condition: ConditionConfig;
  trueContent: string;        // content to show when condition is true (supports {{bindings}})
  falseContent: string;       // content to show when condition is false (supports {{bindings}})
  // SWITCH mode fields
  switchDataPath: string;     // path to data field to match against
  cases: SwitchCase[];        // list of value/content pairs
  defaultContent: string;     // content when no case matches (supports {{bindings}})
  // Common styling
  fontSize: number;
  fontWeight: FontWeight;
  textAlign: TextAlign;
  color: string;
  italic: boolean;
  underline: boolean;
  marginTop: number;
  marginBottom: number;
  backgroundColor?: string;
  padding?: number;
}

// ============================================================
// TABLE ELEMENT
// ============================================================

export type ColumnSummaryType = 'none' | 'sum' | 'count' | 'average';

export interface TableColumn {
  id: string;
  label: string;
  dataKey: string;
  width: number;         // flex ratio (e.g. 1, 2, 3) or 0 for auto
  align: TextAlign;
  format: NumberFormat;
  currencySymbol?: string;
  summary?: ColumnSummaryType;  // summary type for totals/subtotals
  showInSubtotal?: boolean;    // show in group subtotals (default: true for numeric columns)
  showInTotals?: boolean;      // show in totals row (default: true for numeric columns)
}

export type TableSortDirection = 'asc' | 'desc';

// ============================================================
// GROUP BY CONFIGURATION
// ============================================================

export interface GroupByConfig {
  enabled: boolean;
  columnKey: string;           // dataKey to group by
  showGroupHeader: boolean;    // show group header row
  showGroupSubtotals: boolean; // show subtotals per group
  groupHeaderBg: string;       // background color for group header
  groupHeaderColor: string;    // text color for group header
  collapseGroups: boolean;     // for future: collapsible groups in UI
}

// ============================================================
// MERGED CELLS CONFIGURATION
// ============================================================

export interface MergedCell {
  id: string;
  rowIndex: number;      // row index (0-based, -1 for header, -2 for totals)
  colIndex: number;      // starting column index
  colSpan: number;       // number of columns to span
  rowSpan?: number;      // number of rows to span (optional, default 1)
  content?: string;      // optional override content
  align?: TextAlign;     // optional alignment override
}

// ============================================================
// TABLE TITLE ROW (Super Header before column headers)
// ============================================================

export interface TableTitleRow {
  enabled: boolean;
  content: string;           // Title text (supports {{bindings}})
  backgroundColor: string;
  textColor: string;
  fontSize: number;
  fontWeight: FontWeight;
  textAlign: TextAlign;
}

export interface TableStyleConfig {
  headerBg: string;
  headerColor: string;
  headerFontSize: number;
  rowFontSize: number;
  rowBg: string;
  altRowBg: string;
  rowColor: string;
  borderColor: string;
  showBorder: boolean;
  showAlternateRows: boolean;
  cellPaddingH: number;
  cellPaddingV: number;
}

export interface TableElement extends BaseElement {
  type: 'table';
  columns: TableColumn[];
  dataSource: string;     // key path in data, e.g. "items"
  showTotalsRow: boolean;
  totalsLabel: string;    // label for totals row first cell, e.g. "Total"
  totalsColumn: string;   // dataKey to sum for totals (legacy; prefer column.summary)
  sortBy?: string;        // dataKey to sort by
  sortDirection?: TableSortDirection;
  groupBy?: GroupByConfig; // GROUP BY configuration
  mergedCells?: MergedCell[]; // merged cells configuration
  titleRow?: TableTitleRow;   // title row before column headers
  styles: TableStyleConfig;
  marginTop: number;
  marginBottom: number;
}

// ============================================================
// IMAGE ELEMENT
// ============================================================

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;            // base64 data URI or URL
  alt: string;
  width: number;          // px
  height?: number;        // px, auto if undefined
  alignment: ImageAlign;
  marginTop: number;
  marginBottom: number;
}

// ============================================================
// DIVIDER ELEMENT
// ============================================================

export interface DividerElement extends BaseElement {
  type: 'divider';
  color: string;
  thickness: number;
  marginTop: number;
  marginBottom: number;
}

// ============================================================
// SPACER ELEMENT
// ============================================================

export interface SpacerElement extends BaseElement {
  type: 'spacer';
  height: number;
}

// ============================================================
// TWO-COLUMN ELEMENT
// ============================================================

export interface TwoColumnElement extends BaseElement {
  type: 'two-column';
  leftRatio: number;      // e.g. 1 for equal, 2 for 2:1 left heavy
  rightRatio: number;     // e.g. 1
  leftElements: InvoiceElement[];
  rightElements: InvoiceElement[];
  marginTop: number;
  marginBottom: number;
  gap: number;
}

// ============================================================
// MULTI-COLUMN ELEMENT (N columns)
// ============================================================

export interface ColumnConfig {
  id: string;
  width: number;          // flex ratio (e.g. 1, 2, 3)
  elements: InvoiceElement[];
}

export interface MultiColumnElement extends BaseElement {
  type: 'multi-column';
  columns: ColumnConfig[];  // array of columns, each with width ratio and elements
  gap: number;              // gap between columns in px
  marginTop: number;
  marginBottom: number;
}

// ============================================================
// UNION TYPE
// ============================================================

export type InvoiceElement =
  | TextElement
  | TableElement
  | ImageElement
  | DividerElement
  | SpacerElement
  | TwoColumnElement
  | MultiColumnElement
  | ConditionalTextElement;

// ============================================================
// SECTIONS
// ============================================================

export interface HeaderSection {
  elements: InvoiceElement[];
  backgroundColor?: string;
  paddingBottom: number;
  borderBottomColor?: string;
  borderBottomWidth?: number;
  height?: number;           // header region height in pt (default: 60)
}

export interface FooterSection {
  elements: InvoiceElement[];
  backgroundColor?: string;
  paddingTop: number;
  borderTopColor?: string;
  borderTopWidth?: number;
  showPageNumbers: boolean;
  pageNumberFormat: string; // e.g. "Page {n} of {total}"
  pageNumberAlign: TextAlign;
  pageNumberFontSize: number;
  pageNumberColor: string;
  pageNumberFontWeight?: FontWeight;
  pageNumberItalic?: boolean;
  pageNumberBackgroundColor?: string;
  pageNumberPadding?: number;
  height?: number;           // footer region height in pt (default: 40)
  alignToBottom?: boolean;   // align footer content to bottom of region
}

export interface BodySection {
  id: string;
  label: string;
  elements: InvoiceElement[];
  pageBreakBefore: boolean;
  backgroundColor?: string;
  paddingTop?: number;
  paddingBottom?: number;
  marginTop?: number;      // space before this section
  marginBottom?: number;   // space after this section
}

// ============================================================
// TEMPLATE
// ============================================================

export interface PageMargins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface InvoiceTemplate {
  id: string;
  name: string;
  pageSize: PageSize;
  orientation: 'portrait' | 'landscape';
  margins: PageMargins;
  primaryColor: string;
  fontFamily: string;
  header: HeaderSection;
  footer: FooterSection;
  sections: BodySection[];
}
