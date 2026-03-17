import React from 'react';
import {
  Document,
  Page,
  View,
  Text,
  Image,
  StyleSheet,
  Font,
} from '@react-pdf/renderer';
import {
  InvoiceTemplate,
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
} from '../../types/invoice';
import { resolveTemplate, resolveDataSource, formatValue, sumColumn, sortRows, getColumnSummary, evaluateCondition, evaluateSwitchCondition } from '../../utils/dataBindings';

// @react-pdf/renderer uses points (pt) for sizing
// Our element sizes are already in pt

interface InvoicePDFProps {
  template: InvoiceTemplate;
  data: Record<string, unknown>;
}

export function InvoicePDF({ template, data }: InvoicePDFProps) {
  const { margins, header, footer, sections, pageSize, orientation } = template;

  // Build base styles
  const styles = StyleSheet.create({
    page: {
      fontFamily: 'Helvetica',
      paddingTop: margins.top,
      paddingBottom: margins.bottom,
      paddingLeft: margins.left,
      paddingRight: margins.right,
    },
    header: {
      paddingBottom: header.paddingBottom,
      borderBottomWidth: header.borderBottomWidth ?? 0,
      borderBottomColor: header.borderBottomColor ?? '#E5E7EB',
      borderBottomStyle: 'solid',
      backgroundColor: header.backgroundColor,
      marginBottom: 0,
    },
    body: {
      flex: 1,
    },
    footer: {
      paddingTop: footer.paddingTop,
      borderTopWidth: footer.borderTopWidth ?? 0,
      borderTopColor: footer.borderTopColor ?? '#E5E7EB',
      borderTopStyle: 'solid',
      backgroundColor: footer.backgroundColor,
    },
  });

  return (
    <Document title={template.name}>
      <Page
        size={pageSize}
        orientation={orientation}
        style={styles.page}
      >
        {/* Fixed Header — repeats on every page */}
        <View fixed style={styles.header}>
          {renderElements(header.elements, data)}
        </View>

        {/* Body sections */}
        <View style={styles.body}>
          {sections.map((section) => (
            <View
              key={section.id}
              break={section.pageBreakBefore}
              style={{
                marginTop: section.marginTop ?? 0,
                marginBottom: section.marginBottom ?? 0,
                paddingTop: section.paddingTop ?? 0,
                paddingBottom: section.paddingBottom ?? 0,
                backgroundColor: section.backgroundColor || undefined,
              }}
            >
              {renderElements(section.elements, data)}
            </View>
          ))}
        </View>

        {/* Fixed Footer — repeats on every page */}
        <View fixed style={styles.footer}>
          {renderElements(footer.elements, data)}
          {footer.showPageNumbers && (
            <Text
              style={{
                fontSize: footer.pageNumberFontSize,
                color: footer.pageNumberColor,
                textAlign: footer.pageNumberAlign,
                marginTop: 2,
              }}
              render={({ pageNumber, totalPages }) =>
                footer.pageNumberFormat
                  .replace('{n}', String(pageNumber))
                  .replace('{total}', String(totalPages))
              }
            />
          )}
        </View>
      </Page>
    </Document>
  );
}

// ─── Element renderer router ──────────────────────────────────

function renderElements(elements: InvoiceElement[], data: Record<string, unknown>): React.ReactNode {
  return elements.map((el) => renderElement(el, data));
}

function renderElement(el: InvoiceElement, data: Record<string, unknown>): React.ReactNode {
  switch (el.type) {
    case 'text':
      return <PdfText key={el.id} el={el} data={data} />;
    case 'conditional-text':
      return <PdfConditionalText key={el.id} el={el} data={data} />;
    case 'table':
      return <PdfTable key={el.id} el={el} data={data} />;
    case 'image':
      return <PdfImage key={el.id} el={el} />;
    case 'divider':
      return <PdfDivider key={el.id} el={el} />;
    case 'spacer':
      return <PdfSpacer key={el.id} el={el} />;
    case 'two-column':
      return <PdfTwoColumn key={el.id} el={el} data={data} />;
    case 'multi-column':
      return <PdfMultiColumn key={el.id} el={el} data={data} />;
    default:
      return null;
  }
}

// ─── PDF Text ─────────────────────────────────────────────────
// Each text is wrapped in a View so multiple text blocks (e.g. address lines) stack vertically
// instead of merging onto one line (react-pdf behavior for sibling Text components).

function PdfText({ el, data }: { el: TextElement; data: Record<string, unknown> }) {
  const resolved = resolveTemplate(el.content, data);

  const fontWeightMap: Record<string, string> = {
    normal: 'Helvetica',
    light: 'Helvetica',
    semibold: 'Helvetica-Bold',
    bold: 'Helvetica-Bold',
  };

  return (
    <View>
      <Text
        style={{
          fontSize: el.fontSize,
          fontFamily: fontWeightMap[el.fontWeight] ?? 'Helvetica',
          textAlign: el.textAlign,
          color: el.color,
          fontStyle: el.italic ? 'italic' : 'normal',
          textDecoration: el.underline ? 'underline' : 'none',
          marginTop: el.marginTop,
          marginBottom: el.marginBottom,
          backgroundColor: el.backgroundColor,
          padding: el.padding,
        }}
      >
        {resolved}
      </Text>
    </View>
  );
}

// ─── PDF Conditional Text ──────────────────────────────────────

function PdfConditionalText({ el, data }: { el: ConditionalTextElement; data: Record<string, unknown> }) {
  // Determine which content to display based on mode
  let content: string;

  if (el.mode === 'if') {
    const conditionResult = evaluateCondition(el.condition, data);
    content = conditionResult ? el.trueContent : el.falseContent;
  } else {
    content = evaluateSwitchCondition(el.switchDataPath, el.cases, el.defaultContent, data);
  }

  const resolved = resolveTemplate(content, data);

  const fontWeightMap: Record<string, string> = {
    normal: 'Helvetica',
    light: 'Helvetica',
    semibold: 'Helvetica-Bold',
    bold: 'Helvetica-Bold',
  };

  return (
    <View>
      <Text
        style={{
          fontSize: el.fontSize,
          fontFamily: fontWeightMap[el.fontWeight] ?? 'Helvetica',
          textAlign: el.textAlign,
          color: el.color,
          fontStyle: el.italic ? 'italic' : 'normal',
          textDecoration: el.underline ? 'underline' : 'none',
          marginTop: el.marginTop,
          marginBottom: el.marginBottom,
          backgroundColor: el.backgroundColor,
          padding: el.padding,
        }}
      >
        {resolved}
      </Text>
    </View>
  );
}

// ─── PDF Table ────────────────────────────────────────────────

function PdfTable({ el, data }: { el: TableElement; data: Record<string, unknown> }) {
  let rows = resolveDataSource(data, el.dataSource);
  if (el.sortBy) {
    rows = sortRows(rows, el.sortBy, el.sortDirection ?? 'asc');
  }
  const { styles } = el;

  const totalWidth = el.columns.reduce((sum, c) => sum + (c.width || 1), 0);
  const getColFlex = (col: typeof el.columns[0]) => (col.width || 1) / totalWidth;

  const legacyTotal = el.showTotalsRow && el.totalsColumn
    ? sumColumn(rows, el.totalsColumn)
    : null;
  // Show totals row if any column has explicit summary OR is a numeric format (auto-sum)
  const hasSummary = el.showTotalsRow && (legacyTotal !== null || el.columns.some((c) =>
    (c.summary ?? 'none') !== 'none' || ['currency', 'decimal', 'integer'].includes(c.format)
  ));

  return (
    <View style={{ marginTop: el.marginTop, marginBottom: el.marginBottom }}>
      {/* Header row */}
      <View style={{ flexDirection: 'row' }}>
        {el.columns.map((col) => (
          <View
            key={col.id}
            style={{
              flex: getColFlex(col),
              backgroundColor: styles.headerBg,
              padding: `${styles.cellPaddingV}pt ${styles.cellPaddingH}pt`,
              borderWidth: styles.showBorder ? 1 : 0,
              borderColor: styles.borderColor,
              borderStyle: 'solid',
            }}
          >
            <Text
              style={{
                fontSize: styles.headerFontSize,
                color: styles.headerColor,
                textAlign: col.align,
                fontFamily: 'Helvetica-Bold',
              }}
            >
              {col.label}
            </Text>
          </View>
        ))}
      </View>

      {/* Data rows */}
      {rows.map((row, rowIdx) => (
        <View
          key={rowIdx}
          style={{
            flexDirection: 'row',
            backgroundColor:
              styles.showAlternateRows && rowIdx % 2 === 1
                ? styles.altRowBg
                : styles.rowBg,
          }}
        >
          {el.columns.map((col) => (
            <View
              key={col.id}
              style={{
                flex: getColFlex(col),
                padding: `${styles.cellPaddingV}pt ${styles.cellPaddingH}pt`,
                borderWidth: styles.showBorder ? 1 : 0,
                borderColor: styles.borderColor,
                borderStyle: 'solid',
              }}
            >
              <Text
                style={{
                  fontSize: styles.rowFontSize,
                  color: styles.rowColor,
                  textAlign: col.align,
                }}
              >
                {formatValue(row[col.dataKey], col.format, col.currencySymbol)}
              </Text>
            </View>
          ))}
        </View>
      ))}

      {/* Totals row */}
      {hasSummary && (
        <View style={{ flexDirection: 'row', backgroundColor: styles.rowBg }}>
          {el.columns.map((col, colIdx) => {
            const summaryType = col.summary ?? 'none';
            // Auto-sum numeric columns if no explicit summary set
            // Respect showInTotals - if false, don't show value
            const showInTotals = col.showInTotals !== false;
            const isNumericFormat = ['currency', 'decimal', 'integer'].includes(col.format);
            const effectiveSummary = showInTotals
              ? (summaryType !== 'none' ? summaryType : (isNumericFormat ? 'sum' : 'none'))
              : 'none';
            const hasColSummary = effectiveSummary !== 'none';
            const summaryVal = hasColSummary ? getColumnSummary(rows, col.dataKey, effectiveSummary as ColumnSummaryType) : null;
            const displayVal = hasColSummary && summaryVal !== null
              ? typeof summaryVal === 'number'
                ? formatValue(summaryVal, col.format, col.currencySymbol)
                : String(summaryVal)
              : colIdx === 0
                ? el.totalsLabel
                : '';
            return (
              <View
                key={col.id}
                style={{
                  flex: getColFlex(col),
                  padding: `${styles.cellPaddingV}pt ${styles.cellPaddingH}pt`,
                  borderWidth: styles.showBorder ? 1 : 0,
                  borderColor: styles.borderColor,
                  borderStyle: 'solid',
                }}
              >
                <Text
                  style={{
                    fontSize: styles.rowFontSize,
                    color: styles.rowColor,
                    fontFamily: 'Helvetica-Bold',
                    textAlign: col.align,
                  }}
                >
                  {displayVal}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// ─── PDF Image ────────────────────────────────────────────────

function PdfImage({ el }: { el: ImageElement }) {
  const alignMap: Record<string, 'flex-start' | 'center' | 'flex-end'> = {
    left: 'flex-start',
    center: 'center',
    right: 'flex-end',
  };

  // If no image source, render empty placeholder space
  if (!el.src) {
    return (
      <View
        style={{
          alignItems: alignMap[el.alignment] ?? 'flex-start',
          marginTop: el.marginTop,
          marginBottom: el.marginBottom,
        }}
      >
        <View
          style={{
            width: el.width,
            height: el.height ?? 40,
            backgroundColor: '#F3F4F6',
            borderWidth: 1,
            borderColor: '#E5E7EB',
            borderStyle: 'dashed',
          }}
        />
      </View>
    );
  }

  return (
    <View
      style={{
        alignItems: alignMap[el.alignment] ?? 'flex-start',
        marginTop: el.marginTop,
        marginBottom: el.marginBottom,
      }}
    >
      <Image
        src={el.src}
        style={{
          width: el.width,
          height: el.height,
          objectFit: 'contain',
        }}
      />
    </View>
  );
}

// ─── PDF Divider ──────────────────────────────────────────────

function PdfDivider({ el }: { el: DividerElement }) {
  return (
    <View
      style={{
        marginTop: el.marginTop,
        marginBottom: el.marginBottom,
        borderBottomWidth: el.thickness,
        borderBottomColor: el.color,
        borderBottomStyle: 'solid',
      }}
    />
  );
}

// ─── PDF Spacer ───────────────────────────────────────────────

function PdfSpacer({ el }: { el: SpacerElement }) {
  return <View style={{ height: el.height }} />;
}

// ─── PDF Two Column ───────────────────────────────────────────

function PdfTwoColumn({ el, data }: { el: TwoColumnElement; data: Record<string, unknown> }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: el.gap,
        marginTop: el.marginTop,
        marginBottom: el.marginBottom,
      }}
    >
      <View style={{ flex: el.leftRatio, flexDirection: 'column' }}>
        {renderElements(el.leftElements, data)}
      </View>
      <View style={{ flex: el.rightRatio, flexDirection: 'column' }}>
        {renderElements(el.rightElements, data)}
      </View>
    </View>
  );
}

// ─── PDF Multi Column ──────────────────────────────────────────

function PdfMultiColumn({ el, data }: { el: MultiColumnElement; data: Record<string, unknown> }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: el.gap,
        marginTop: el.marginTop,
        marginBottom: el.marginBottom,
      }}
    >
      {el.columns.map((col) => (
        <View key={col.id} style={{ flex: col.width, flexDirection: 'column' }}>
          {renderElements(col.elements, data)}
        </View>
      ))}
    </View>
  );
}
