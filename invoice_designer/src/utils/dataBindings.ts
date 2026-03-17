import { NumberFormat, TableSortDirection, ColumnSummaryType, GroupByConfig, TableColumn, ConditionConfig, ConditionOperator, SwitchCase } from '../types/invoice';

/**
 * Gets a nested value from an object using dot-notation path.
 * e.g. getNestedValue({a: {b: 42}}, "a.b") => 42
 */
export function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  if (!path || !obj) return undefined;
  return path.split('.').reduce<unknown>((current, key) => {
    if (current === null || current === undefined) return undefined;
    return (current as Record<string, unknown>)[key];
  }, obj);
}

// ============================================================
// GROUP BY UTILITIES
// ============================================================

export interface GroupedData {
  groupKey: string;
  groupValue: unknown;
  rows: Record<string, unknown>[];
}

/**
 * Groups rows by a specified column key.
 * Returns an array of groups, each containing the group value and its rows.
 */
export function groupRowsByKey(
  rows: Record<string, unknown>[],
  groupByKey: string
): GroupedData[] {
  if (!groupByKey || rows.length === 0) return [];

  const groupMap = new Map<string, Record<string, unknown>[]>();
  const groupOrder: string[] = [];

  for (const row of rows) {
    const value = row[groupByKey];
    const key = String(value ?? 'undefined');

    if (!groupMap.has(key)) {
      groupMap.set(key, []);
      groupOrder.push(key);
    }
    groupMap.get(key)!.push(row);
  }

  return groupOrder.map((key) => ({
    groupKey: key,
    groupValue: rows.find((r) => String(r[groupByKey] ?? 'undefined') === key)?.[groupByKey],
    rows: groupMap.get(key) || [],
  }));
}

/**
 * Calculates subtotals for a group based on column summaries.
 * Auto-sums numeric columns (currency, decimal, integer) if no explicit summary is set.
 * Respects showInSubtotal property - if false, column is excluded from subtotals.
 */
export function getGroupSubtotals(
  groupRows: Record<string, unknown>[],
  columns: TableColumn[]
): Record<string, number | string | null> {
  const subtotals: Record<string, number | string | null> = {};

  for (const col of columns) {
    // Skip if showInSubtotal is explicitly false
    if (col.showInSubtotal === false) continue;

    const summaryType = col.summary ?? 'none';
    const isNumericFormat = ['currency', 'decimal', 'integer'].includes(col.format);
    // Use explicit summary if set, otherwise auto-sum numeric columns
    const effectiveSummary = summaryType !== 'none' ? summaryType : (isNumericFormat ? 'sum' : 'none');

    if (effectiveSummary !== 'none') {
      subtotals[col.dataKey] = getColumnSummary(groupRows, col.dataKey, effectiveSummary as ColumnSummaryType);
    }
  }

  return subtotals;
}

/**
 * Replaces {{variable.path}} placeholders in a string with actual data values.
 * e.g. resolveTemplate("Hello {{company.name}}", data) => "Hello Acme Corp"
 */
export function resolveTemplate(template: string, data: Record<string, unknown>): string {
  if (!template) return '';
  return template.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
    const value = getNestedValue(data, path.trim());
    if (value === undefined || value === null) return match;
    return String(value);
  });
}

/**
 * Formats a value based on its format type.
 */
export function formatValue(
  value: unknown,
  format: NumberFormat,
  currencySymbol = '$'
): string {
  if (value === undefined || value === null) return '';
  const num = Number(value);

  switch (format) {
    case 'currency':
      if (isNaN(num)) return String(value);
      return `${currencySymbol}${num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    case 'decimal':
      if (isNaN(num)) return String(value);
      return num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    case 'integer':
      if (isNaN(num)) return String(value);
      return Math.round(num).toLocaleString('en-US');
    case 'percent':
      if (isNaN(num)) return String(value);
      return `${num.toFixed(1)}%`;
    case 'none':
    default:
      return String(value);
  }
}

/**
 * Resolves data source path to an array of row objects.
 * Returns empty array if path doesn't exist or is not an array.
 */
export function resolveDataSource(
  data: Record<string, unknown>,
  dataSource: string
): Record<string, unknown>[] {
  const value = getNestedValue(data, dataSource);
  if (!Array.isArray(value)) return [];
  return value as Record<string, unknown>[];
}

/**
 * Calculates the sum of a column in data rows.
 */
export function sumColumn(
  rows: Record<string, unknown>[],
  columnKey: string
): number {
  return rows.reduce((sum, row) => {
    const val = Number(row[columnKey]);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);
}

/**
 * Sorts rows by a column key. Supports string and number comparison.
 */
export function sortRows(
  rows: Record<string, unknown>[],
  sortBy: string | undefined,
  sortDirection: TableSortDirection = 'asc'
): Record<string, unknown>[] {
  if (!sortBy || rows.length === 0) return rows;
  const dir = sortDirection === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = a[sortBy];
    const vb = b[sortBy];
    const na = Number(va);
    const nb = Number(vb);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return dir * (na - nb);
    const sa = String(va ?? '');
    const sb = String(vb ?? '');
    return dir * sa.localeCompare(sb);
  });
}

/**
 * Returns the summary value for a column (sum, count, or average).
 */
export function getColumnSummary(
  rows: Record<string, unknown>[],
  dataKey: string,
  summaryType: ColumnSummaryType
): number | string | null {
  if (summaryType === 'none' || !summaryType) return null;
  if (summaryType === 'count') return rows.length;
  if (summaryType === 'sum') return sumColumn(rows, dataKey);
  if (summaryType === 'average') {
    if (rows.length === 0) return 0;
    return sumColumn(rows, dataKey) / rows.length;
  }
  return null;
}

// ============================================================
// CONDITIONAL TEXT UTILITIES
// ============================================================

/**
 * Evaluates a condition against data.
 * Used for IF mode conditional text elements.
 */
export function evaluateCondition(
  condition: ConditionConfig,
  data: Record<string, unknown>
): boolean {
  const { dataPath, operator, value } = condition;
  const actualValue = getNestedValue(data, dataPath);

  // Convert values for comparison
  const actualStr = actualValue === null || actualValue === undefined ? '' : String(actualValue);
  const compareStr = value ?? '';
  const actualNum = Number(actualValue);
  const compareNum = Number(value);

  switch (operator) {
    case 'equals':
      return actualStr === compareStr;
    case 'notEquals':
      return actualStr !== compareStr;
    case 'contains':
      return actualStr.toLowerCase().includes(compareStr.toLowerCase());
    case 'notContains':
      return !actualStr.toLowerCase().includes(compareStr.toLowerCase());
    case 'greaterThan':
      if (!isNaN(actualNum) && !isNaN(compareNum)) {
        return actualNum > compareNum;
      }
      return actualStr > compareStr;
    case 'lessThan':
      if (!isNaN(actualNum) && !isNaN(compareNum)) {
        return actualNum < compareNum;
      }
      return actualStr < compareStr;
    case 'greaterThanOrEqual':
      if (!isNaN(actualNum) && !isNaN(compareNum)) {
        return actualNum >= compareNum;
      }
      return actualStr >= compareStr;
    case 'lessThanOrEqual':
      if (!isNaN(actualNum) && !isNaN(compareNum)) {
        return actualNum <= compareNum;
      }
      return actualStr <= compareStr;
    case 'isEmpty':
      return actualValue === null || actualValue === undefined || actualStr === '';
    case 'isNotEmpty':
      return actualValue !== null && actualValue !== undefined && actualStr !== '';
    default:
      return false;
  }
}

/**
 * Evaluates a switch condition against data.
 * Returns the content of the matching case, or defaultContent if no match.
 * Used for SWITCH mode conditional text elements.
 */
export function evaluateSwitchCondition(
  switchDataPath: string,
  cases: SwitchCase[],
  defaultContent: string,
  data: Record<string, unknown>
): string {
  const actualValue = getNestedValue(data, switchDataPath);
  const actualStr = actualValue === null || actualValue === undefined ? '' : String(actualValue);

  // Find matching case
  for (const switchCase of cases) {
    if (actualStr === switchCase.value) {
      return switchCase.content;
    }
  }

  return defaultContent;
}
