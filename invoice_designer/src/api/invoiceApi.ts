import { InvoiceTemplate } from '../types/invoice';

const BASE = '/api';
// Use same origin - works for both dev proxy and production
const PDF_SERVICE_BASE = '/api';

// ─── Document Types ────────────────────────────────────────────
export type DocumentType = 'INVOICE' | 'SALES_ORDER' | 'PAYMENT_RECEIPT' | 'EMPTY';

/** Fetch available document types from pdf-generation-service */
export async function fetchDocumentTypes(): Promise<{ types: DocumentType[] }> {
  const res = await fetch(`${PDF_SERVICE_BASE}/pdf/types`);
  if (!res.ok) throw new Error(`Failed to fetch document types (${res.status})`);
  return res.json();
}

/** Fetch document details/data by type from pdf-generation-service */
export async function fetchDocumentDetailsByType(type: DocumentType): Promise<Record<string, unknown>> {
  const res = await fetch(`${PDF_SERVICE_BASE}/document-details/${type}`);
  if (!res.ok) throw new Error(`Failed to fetch ${type} details (${res.status})`);
  return res.json();
}

/** Generate XSL from template JSON via pdf-generation-service */
export async function generateXslFromTemplate(template: InvoiceTemplate): Promise<Blob> {
  const res = await fetch(`${PDF_SERVICE_BASE}/pdf/generate-xsl`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(template),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`XSL generation failed (${res.status}): ${text}`);
  }
  return res.blob();
}

/** Generate PDF from template JSON, document type, and optional data via pdf-generation-service.
 * If data is provided, it will be used directly instead of loading from resources.
 */
export async function downloadPdfWithTemplate(
  template: InvoiceTemplate,
  type: DocumentType,
  data?: Record<string, unknown>
): Promise<Blob> {
  const res = await fetch(`${PDF_SERVICE_BASE}/pdf/download-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ template, type, data }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`PDF generation failed (${res.status}): ${text}`);
  }
  return res.blob();
}

/** Debug: get generated XSL and XML without rendering PDF */
export async function debugPdfGeneration(
  template: InvoiceTemplate,
  type: DocumentType,
  data?: Record<string, unknown>
): Promise<{ xsl: string; xml: string; dataKeys: string; structure: string; error?: string }> {
  const res = await fetch(`${PDF_SERVICE_BASE}/pdf/debug`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ template, type, data }),
  });
  return res.json();
}

// ─── Types ────────────────────────────────────────────────────

export interface TemplateListItem {
  id: number;
  name: string;
  updatedAt: string;
}

export interface InvoiceListItem {
  id: number;
  /** Generic display name – works for invoice, quote, receipt, or any data type */
  name: string;
  invoiceNumber: string;
  clientName: string;
  invoiceDate: string;
}

// ─── Generic fetch helper ──────────────────────────────────────

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`API ${options?.method ?? 'GET'} ${path} failed (${res.status}): ${text}`);
  }
  // 204 No Content
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

// ─── Template API ─────────────────────────────────────────────

/** List all saved templates (name + date, no full JSON) */
export async function fetchTemplates(): Promise<TemplateListItem[]> {
  return apiFetch<TemplateListItem[]>('/templates');
}

/** Load a full template by ID to restore in the designer */
export async function fetchTemplate(id: number): Promise<InvoiceTemplate> {
  return apiFetch<InvoiceTemplate>(`/templates/${id}`);
}

/** Save the current template design to the server */
export async function saveTemplate(
  name: string,
  template: InvoiceTemplate
): Promise<TemplateListItem> {
  return apiFetch<TemplateListItem>('/templates', {
    method: 'POST',
    body: JSON.stringify({ name, templateJson: template }),
  });
}

/** Update an existing template on the server */
export async function updateTemplate(
  id: number,
  name: string,
  template: InvoiceTemplate
): Promise<TemplateListItem> {
  return apiFetch<TemplateListItem>(`/templates/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name, templateJson: template }),
  });
}

/** Delete a template from the server */
export async function deleteTemplate(id: number): Promise<void> {
  return apiFetch<void>(`/templates/${id}`, { method: 'DELETE' });
}

// ─── Server Data Records API (Browse Records – no file upload) ─

export interface RecordSummary {
  type: string;
  label?: string;
}

/** List server data records (types + labels) for UI browse/select */
export async function fetchRecords(): Promise<RecordSummary[]> {
  return apiFetch<RecordSummary[]>('/records');
}

/** Get full document details JSON for a record type (INVOICE, SALES_ORDER, PAYMENT_RECEIPT) */
export async function fetchRecordByType(type: string): Promise<Record<string, unknown>> {
  const res = await fetch(`${BASE}/records/${encodeURIComponent(type)}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string })?.error ?? (text || `Failed to load record (${res.status})`));
  }
  return res.json() as Promise<Record<string, unknown>>;
}

/** Import JSON: send data to server (validation/echo). Use response as imported data. */
export async function importJson(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  return apiFetch<Record<string, unknown>>('/data/import', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ─── Legacy Invoice Data API (optional fallback) ───────────────

/** List all invoices (summary only) – legacy; prefer fetchRecords() */
export async function fetchInvoices(): Promise<InvoiceListItem[]> {
  return apiFetch<InvoiceListItem[]>('/invoices');
}

/** Get the full data JSON for a record – legacy; prefer fetchRecordByType(type) */
export async function fetchInvoiceData(id: number): Promise<Record<string, unknown>> {
  return apiFetch<Record<string, unknown>>(`/invoices/${id}`);
}

/** Save any JSON data to the server; optional name label */
export async function saveDataRecord(
  data: Record<string, unknown>,
  name?: string
): Promise<InvoiceListItem> {
  const qs = name ? `?name=${encodeURIComponent(name)}` : '';
  return apiFetch<InvoiceListItem>(`/invoices${qs}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ─── PDF Generation API ───────────────────────────────────────

/**
 * Generate a PDF server-side and return a Blob for downloading.
 * Accepts inline template + data, or DB IDs, or a mix.
 */
export async function generatePdfOnServer(
  template: InvoiceTemplate,
  data: Record<string, unknown>
): Promise<Blob> {
  const res = await fetch(`${BASE}/pdf/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ template, data }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`Server PDF generation failed (${res.status}): ${text}`);
  }
  return res.blob();
}

/**
 * Generate a PDF from IDs stored in the database.
 */
export async function generatePdfFromDb(templateId: number, invoiceId: number): Promise<Blob> {
  const res = await fetch(`${BASE}/pdf/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ templateId, invoiceId }),
  });
  if (!res.ok) throw new Error(`Server PDF generation failed (${res.status})`);
  return res.blob();
}

// ─── GZ Data File API ─────────────────────────────────────────

export interface GzFileRecord {
  id: number;
  filename: string;
  createdAt: string;
}

/** Export data JSON → XLS workbook → .gz blob ready for download */
export async function exportDataAsGz(data: Record<string, unknown>): Promise<Blob> {
  const res = await fetch(`${BASE}/datafile/export-gz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`GZ export failed (${res.status}): ${text}`);
  }
  return res.blob();
}

/** Upload a .gz file (containing an XLS) to the server; returns the stored record */
export async function uploadGzFile(file: File): Promise<GzFileRecord> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${BASE}/datafile/upload`, { method: 'POST', body: form });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`GZ upload failed (${res.status}): ${text}`);
  }
  return res.json() as Promise<GzFileRecord>;
}

/**
 * Generate a PDF from a stored .gz file.
 * Supply either a templateId (stored JSON template → XSL) or an xslFile (raw XSL).
 */
export async function downloadPdfFromGz(
  fileId: number,
  options: { templateId?: number; xslFile?: File }
): Promise<Blob> {
  const form = new FormData();
  if (options.xslFile) form.append('xsl', options.xslFile);

  const qs = options.templateId != null ? `?templateId=${options.templateId}` : '';
  const res = await fetch(`${BASE}/datafile/${fileId}/pdf${qs}`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`PDF from GZ failed (${res.status}): ${text}`);
  }
  return res.blob();
}

// ─── Blob download helper ──────────────────────────────────────

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
