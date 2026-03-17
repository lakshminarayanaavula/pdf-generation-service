import { v4 as uuid } from 'uuid';
import {
  InvoiceTemplate,
  InvoiceElement,
  TextElement,
  TableElement,
  ImageElement,
  DividerElement,
  SpacerElement,
  TwoColumnElement,
} from '../types/invoice';

// ─── Default sample data ──────────────────────────────────────

export const defaultData: Record<string, unknown> = {
  invoice: {
    number: 'INV-2024-001',
    date: 'January 15, 2024',
    dueDate: 'February 15, 2024',
    status: 'Due',
    feeType: 'earned',  // Use 'earned' or 'charged' to test conditional text
  },
  company: {
    name: 'Acme Corporation',
    address: '123 Business Street, Suite 100',
    city: 'San Francisco, CA 94105',
    phone: '+1 (555) 123-4567',
    email: 'billing@acme.com',
    website: 'www.acme.com',
  },
  client: {
    name: 'Client Corp Ltd.',
    address: '456 Client Avenue',
    city: 'New York, NY 10001',
    email: 'accounts@clientcorp.com',
    phone: '+1 (555) 987-6543',
  },
  items: [
    { description: 'Web Development', qty: 40, rate: 150, amount: 6000 },
    { description: 'UI/UX Design', qty: 20, rate: 120, amount: 2400 },
    { description: 'Consulting', qty: 5, rate: 200, amount: 1000 },
    { description: 'Project Management', qty: 10, rate: 100, amount: 1000 },
  ],
  subtotal: '$10,400.00',
  tax: '$1,040.00',
  total: '$11,440.00',
  taxRate: '10%',
  notes:
    'Payment is due within 30 days. Please include the invoice number on your payment.\n\nBank: First National Bank\nAccount: 0012345678\nRouting: 021000021',
  terms: 'Net 30',
};

// ─── Element factories ─────────────────────────────────────────

function makeText(
  content: string,
  options: Partial<TextElement> = {}
): TextElement {
  return {
    id: uuid(),
    type: 'text',
    content,
    fontSize: 11,
    fontWeight: 'normal',
    textAlign: 'left',
    color: '#374151',
    italic: false,
    underline: false,
    marginTop: 0,
    marginBottom: 4,
    ...options,
  };
}

function makeImage(options: Partial<ImageElement> = {}): ImageElement {
  return {
    id: uuid(),
    type: 'image',
    src: '',
    alt: 'Logo',
    width: 120,
    alignment: 'left',
    marginTop: 0,
    marginBottom: 0,
    ...options,
  };
}

function makeDivider(options: Partial<DividerElement> = {}): DividerElement {
  return {
    id: uuid(),
    type: 'divider',
    color: '#E5E7EB',
    thickness: 1,
    marginTop: 8,
    marginBottom: 8,
    ...options,
  };
}

function makeSpacer(height = 12): SpacerElement {
  return { id: uuid(), type: 'spacer', height };
}

/** Address as separate text blocks (one per line) for companyAddress or billToAddress. */
function makeAddressLines(prefix: 'companyAddress' | 'billToAddress'): TextElement[] {
  const opts = { fontSize: 10 as const, color: '#374151' as const, marginBottom: 2 };
  return [
    makeText(`{{${prefix}.line1}}`, opts),
    makeText(`{{${prefix}.line2}}`, opts),
    makeText(`{{${prefix}.city}}, {{${prefix}.state}} {{${prefix}.postalCode}}`, opts),
    makeText(`{{${prefix}.country}}`, { ...opts, marginBottom: 0 }),
  ];
}

function makeTwoColumn(
  leftEls: InvoiceElement[],
  rightEls: InvoiceElement[],
  options: Partial<TwoColumnElement> = {}
): TwoColumnElement {
  return {
    id: uuid(),
    type: 'two-column',
    leftRatio: 1,
    rightRatio: 1,
    leftElements: leftEls,
    rightElements: rightEls,
    marginTop: 0,
    marginBottom: 0,
    gap: 16,
    ...options,
  };
}

function makeTable(options: Partial<TableElement> = {}): TableElement {
  return {
    id: uuid(),
    type: 'table',
    columns: [
      { id: uuid(), label: 'Description', dataKey: 'description', width: 3, align: 'left', format: 'none' },
      { id: uuid(), label: 'Qty', dataKey: 'qty', width: 1, align: 'center', format: 'integer' },
      { id: uuid(), label: 'Rate', dataKey: 'rate', width: 1, align: 'right', format: 'currency' },
      { id: uuid(), label: 'Amount', dataKey: 'amount', width: 1, align: 'right', format: 'currency' },
    ],
    dataSource: 'items',
    showTotalsRow: false,
    totalsLabel: 'Subtotal',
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
    ...options,
  };
}

// ─── Document type for default templates ───────────────────────

export type DefaultTemplateType = 'INVOICE' | 'SALES_ORDER' | 'PAYMENT_RECEIPT' | 'EMPTY';

// ─── Default template (legacy: returns invoice) ────────────────

export function createDefaultTemplate(): InvoiceTemplate {
  return createDefaultTemplateForType('INVOICE');
}

/** Returns a beautiful, professional default template for the given document type. */
export function createDefaultTemplateForType(type: DefaultTemplateType): InvoiceTemplate {
  switch (type) {
    case 'INVOICE':
      return createDefaultInvoiceTemplate();
    case 'SALES_ORDER':
      return createDefaultSalesOrderTemplate();
    case 'PAYMENT_RECEIPT':
      return createDefaultPaymentReceiptTemplate();
    case 'EMPTY':
      return createEmptyTemplate();
    default:
      return createDefaultInvoiceTemplate();
  }
}

// ─── Invoice template ─────────────────────────────────────────

function createDefaultInvoiceTemplate(): InvoiceTemplate {
  // Header: logo placeholder + invoice title
  const headerLogo = makeImage({ width: 100, alignment: 'left' });
  const headerTitle = makeText('INVOICE', {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'right',
    color: '#1E40AF',
    marginBottom: 2,
  });
  const headerInvoiceNum = makeText('{{invoice.invoiceNumber}}', {
    fontSize: 12,
    textAlign: 'right',
    color: '#6B7280',
    marginBottom: 0,
  });

  // Section 1: billing addresses (two-column) — each line a separate text block
  const fromLabel = makeText('FROM', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 4,
  });
  const toLabel = makeText('BILL TO', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 4,
  });

  // Invoice details column (right side)
  const invDateLabel = makeText('Invoice Date', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 2,
  });
  const invDate = makeText('{{invoice.invoiceDate}}', {
    fontSize: 11,
    color: '#111827',
    marginBottom: 8,
  });
  const statusLabel = makeText('Status', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 2,
  });
  const status = makeText('{{invoice.status}}', {
    fontSize: 11,
    color: '#111827',
    marginBottom: 0,
  });

  // Totals section
  const totalDivider = makeDivider({ color: '#1E40AF', thickness: 2, marginTop: 4, marginBottom: 4 });
  const totalRow = makeTwoColumn(
    [makeText('TOTAL DUE', { textAlign: 'right', fontSize: 14, fontWeight: 'bold', color: '#111827', marginBottom: 0 })],
    [makeText('{{invoice.totalAmount}}', { textAlign: 'right', fontSize: 14, fontWeight: 'bold', color: '#1E40AF', marginBottom: 0 })],
    { leftRatio: 3, rightRatio: 1 }
  );

  return {
    id: uuid(),
    name: 'Professional Invoice',
    pageSize: 'A4',
    orientation: 'portrait',
    margins: { top: 40, bottom: 40, left: 40, right: 40 },
    primaryColor: '#1E40AF',
    fontFamily: 'Helvetica',

    header: {
      paddingBottom: 16,
      borderBottomColor: '#E5E7EB',
      borderBottomWidth: 1,
      backgroundColor: '#FFFFFF',
      elements: [
        makeTwoColumn([headerLogo], [headerTitle, headerInvoiceNum], {
          leftRatio: 1,
          rightRatio: 1,
        }),
      ],
    },

    footer: {
      paddingTop: 12,
      borderTopColor: '#E5E7EB',
      borderTopWidth: 1,
      showPageNumbers: true,
      pageNumberFormat: 'Page {n} of {total}',
      pageNumberAlign: 'center',
      pageNumberFontSize: 9,
      pageNumberColor: '#9CA3AF',
      height: 40,
      alignToBottom: false,
      elements: [
        makeText('Thank you for your business.', {
          fontSize: 9,
          textAlign: 'center',
          color: '#9CA3AF',
          marginBottom: 4,
        }),
      ],
    },

    sections: [
      {
        id: uuid(),
        label: 'Billing & Invoice Details',
        pageBreakBefore: false,
        elements: [
          makeSpacer(16),
          makeTwoColumn(
            [fromLabel, ...makeAddressLines('companyAddress')],
            [toLabel, ...makeAddressLines('billToAddress')],
            { leftRatio: 1, rightRatio: 1 }
          ),
          makeSpacer(16),
          makeTwoColumn(
            [],
            [invDateLabel, invDate, statusLabel, status],
            { leftRatio: 1, rightRatio: 1 }
          ),
          makeSpacer(16),
          makeDivider(),
        ],
      },
      {
        id: uuid(),
        label: 'Line Items',
        pageBreakBefore: false,
        elements: [
          makeSpacer(16),
          makeTable({
            dataSource: 'invoice.items',
            showTotalsRow: true,
            totalsLabel: 'Total',
            totalsColumn: 'amount',
            columns: [
              { id: uuid(), label: 'Description', dataKey: 'description', width: 3, align: 'left', format: 'none' },
              { id: uuid(), label: 'Qty', dataKey: 'quantity', width: 1, align: 'center', format: 'integer' },
              { id: uuid(), label: 'Unit Price', dataKey: 'unitPrice', width: 1, align: 'right', format: 'currency' },
              { id: uuid(), label: 'Amount', dataKey: 'amount', width: 1, align: 'right', format: 'currency' },
            ],
            styles: {
              headerBg: '#1E40AF',
              headerColor: '#FFFFFF',
              headerFontSize: 10,
              rowFontSize: 10,
              rowBg: '#FFFFFF',
              altRowBg: '#F8FAFC',
              rowColor: '#374151',
              borderColor: '#E2E8F0',
              showBorder: true,
              showAlternateRows: true,
              cellPaddingH: 10,
              cellPaddingV: 8,
            },
          }),
          makeSpacer(8),
        ],
      },
      {
        id: uuid(),
        label: 'Totals',
        pageBreakBefore: false,
        elements: [
          totalDivider,
          totalRow,
          makeSpacer(16),
        ],
      },
      {
        id: uuid(),
        label: 'Notes & Terms',
        pageBreakBefore: false,
        elements: [
          makeDivider(),
          makeSpacer(8),
          makeText('NOTES', {
            fontSize: 9,
            fontWeight: 'bold',
            color: '#9CA3AF',
            marginBottom: 4,
          }),
          makeText('{{invoiceNotes}}', {
            fontSize: 10,
            color: '#6B7280',
            marginBottom: 0,
          }),
        ],
      },
    ],
  };
}

// ─── Sales Order template ────────────────────────────────────

function createDefaultSalesOrderTemplate(): InvoiceTemplate {
  const headerLogo = makeImage({ width: 100, alignment: 'left' });
  const headerTitle = makeText('SALES ORDER', {
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'right',
    color: '#0D9488',
    marginBottom: 2,
  });
  const headerOrderNum = makeText('{{salesOrder.orderNumber}}', {
    fontSize: 12,
    textAlign: 'right',
    color: '#6B7280',
    marginBottom: 0,
  });

  const fromLabel = makeText('SELLER', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 4,
  });
  const toLabel = makeText('BILL TO', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 4,
  });

  const orderDateLabel = makeText('Order Date', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 2,
  });
  const orderDate = makeText('{{salesOrder.orderDate}}', {
    fontSize: 11,
    color: '#111827',
    marginBottom: 8,
  });
  const statusLabel = makeText('Status', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 2,
  });
  const status = makeText('{{salesOrder.status}}', {
    fontSize: 11,
    color: '#111827',
    marginBottom: 0,
  });

  const totalDivider = makeDivider({ color: '#0D9488', thickness: 2, marginTop: 4, marginBottom: 4 });
  const totalRow = makeTwoColumn(
    [makeText('ORDER TOTAL', { textAlign: 'right', fontSize: 14, fontWeight: 'bold', color: '#111827', marginBottom: 0 })],
    [makeText('{{salesOrder.totalAmount}}', { textAlign: 'right', fontSize: 14, fontWeight: 'bold', color: '#0D9488', marginBottom: 0 })],
    { leftRatio: 3, rightRatio: 1 }
  );

  return {
    id: uuid(),
    name: 'Professional Sales Order',
    pageSize: 'A4',
    orientation: 'portrait',
    margins: { top: 40, bottom: 40, left: 40, right: 40 },
    primaryColor: '#0D9488',
    fontFamily: 'Helvetica',

    header: {
      paddingBottom: 16,
      borderBottomColor: '#E5E7EB',
      borderBottomWidth: 1,
      backgroundColor: '#FFFFFF',
      elements: [
        makeTwoColumn([headerLogo], [headerTitle, headerOrderNum], {
          leftRatio: 1,
          rightRatio: 1,
        }),
      ],
    },

    footer: {
      paddingTop: 12,
      borderTopColor: '#E5E7EB',
      borderTopWidth: 1,
      showPageNumbers: true,
      pageNumberFormat: 'Page {n} of {total}',
      pageNumberAlign: 'center',
      pageNumberFontSize: 9,
      pageNumberColor: '#9CA3AF',
      height: 40,
      alignToBottom: false,
      elements: [
        makeText('Thank you for your order.', {
          fontSize: 9,
          textAlign: 'center',
          color: '#9CA3AF',
          marginBottom: 4,
        }),
      ],
    },

    sections: [
      {
        id: uuid(),
        label: 'Order & Address Details',
        pageBreakBefore: false,
        elements: [
          makeSpacer(16),
          makeTwoColumn(
            [fromLabel, ...makeAddressLines('companyAddress')],
            [toLabel, ...makeAddressLines('billToAddress')],
            { leftRatio: 1, rightRatio: 1 }
          ),
          makeSpacer(16),
          makeTwoColumn(
            [],
            [orderDateLabel, orderDate, statusLabel, status],
            { leftRatio: 1, rightRatio: 1 }
          ),
          makeSpacer(16),
          makeDivider(),
        ],
      },
      {
        id: uuid(),
        label: 'Order Total',
        pageBreakBefore: false,
        elements: [
          totalDivider,
          totalRow,
          makeSpacer(16),
        ],
      },
      {
        id: uuid(),
        label: 'Order Notes',
        pageBreakBefore: false,
        elements: [
          makeDivider(),
          makeSpacer(8),
          makeText('ORDER NOTES', {
            fontSize: 9,
            fontWeight: 'bold',
            color: '#9CA3AF',
            marginBottom: 4,
          }),
          makeText('{{orderNotes}}', {
            fontSize: 10,
            color: '#6B7280',
            marginBottom: 0,
          }),
        ],
      },
      {
        id: uuid(),
        label: 'Terms & Conditions',
        pageBreakBefore: false,
        elements: [
          makeSpacer(12),
          makeText('Terms and conditions applicable to this order:', {
            fontSize: 9,
            fontWeight: 'bold',
            color: '#9CA3AF',
            marginBottom: 8,
          }),
          makeTable({
            dataSource: 'termsAndConditions',
            showTotalsRow: false,
            totalsLabel: '',
            totalsColumn: '',
            columns: [
              { id: uuid(), label: 'Term', dataKey: 'section', width: 1, align: 'left', format: 'none' },
              { id: uuid(), label: 'Terms', dataKey: 'text', width: 3, align: 'left', format: 'none' },
            ],
            styles: {
              headerBg: '#0D9488',
              headerColor: '#FFFFFF',
              headerFontSize: 9,
              rowFontSize: 9,
              rowBg: '#FFFFFF',
              altRowBg: '#F0FDFA',
              rowColor: '#374151',
              borderColor: '#E2E8F0',
              showBorder: true,
              showAlternateRows: true,
              cellPaddingH: 10,
              cellPaddingV: 8,
            },
            marginTop: 0,
            marginBottom: 0,
          }),
        ],
      },
    ],
  };
}

// ─── Payment Receipt template ──────────────────────────────────

function createDefaultPaymentReceiptTemplate(): InvoiceTemplate {
  const headerLogo = makeImage({ width: 90, alignment: 'left' });
  const headerTitle = makeText('PAYMENT RECEIPT', {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'right',
    color: '#059669',
    marginBottom: 2,
  });
  const headerReceiptNum = makeText('{{paymentReceipt.receiptNumber}}', {
    fontSize: 12,
    textAlign: 'right',
    color: '#6B7280',
    marginBottom: 0,
  });

  const fromLabel = makeText('RECEIVED BY', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 4,
  });
  const toLabel = makeText('PAID BY', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 4,
  });

  const dateLabel = makeText('Payment Date', {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 2,
  });
  const date = makeText('{{paymentReceipt.paymentDate}}', {
    fontSize: 11,
    color: '#111827',
    marginBottom: 0,
  });

  const amountDivider = makeDivider({ color: '#059669', thickness: 2, marginTop: 12, marginBottom: 12 });
  const amountLabel = makeText('AMOUNT PAID', {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginBottom: 4,
    textAlign: 'center',
  });
  const amountValue = makeText('{{paymentReceipt.amount}}', {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 0,
    textAlign: 'center',
  });

  return {
    id: uuid(),
    name: 'Professional Payment Receipt',
    pageSize: 'A4',
    orientation: 'portrait',
    margins: { top: 40, bottom: 40, left: 40, right: 40 },
    primaryColor: '#059669',
    fontFamily: 'Helvetica',

    header: {
      paddingBottom: 16,
      borderBottomColor: '#E5E7EB',
      borderBottomWidth: 1,
      backgroundColor: '#FFFFFF',
      elements: [
        makeTwoColumn([headerLogo], [headerTitle, headerReceiptNum], {
          leftRatio: 1,
          rightRatio: 1,
        }),
      ],
    },

    footer: {
      paddingTop: 12,
      borderTopColor: '#E5E7EB',
      borderTopWidth: 1,
      showPageNumbers: false,
      pageNumberFormat: 'Page {n} of {total}',
      pageNumberAlign: 'center',
      pageNumberFontSize: 9,
      pageNumberColor: '#9CA3AF',
      height: 40,
      alignToBottom: false,
      elements: [
        makeText('Thank you for your payment.', {
          fontSize: 9,
          textAlign: 'center',
          color: '#9CA3AF',
          marginBottom: 4,
        }),
      ],
    },

    sections: [
      {
        id: uuid(),
        label: 'Parties',
        pageBreakBefore: false,
        elements: [
          makeSpacer(16),
          makeTwoColumn(
            [fromLabel, ...makeAddressLines('companyAddress')],
            [toLabel, ...makeAddressLines('billToAddress')],
            { leftRatio: 1, rightRatio: 1 }
          ),
          makeSpacer(16),
          makeTwoColumn(
            [],
            [dateLabel, date],
            { leftRatio: 1, rightRatio: 1 }
          ),
          makeSpacer(16),
          amountDivider,
          amountLabel,
          amountValue,
          makeSpacer(16),
        ],
      },
      {
        id: uuid(),
        label: 'Receipt Notes',
        pageBreakBefore: false,
        elements: [
          makeDivider(),
          makeSpacer(8),
          makeText('NOTES', {
            fontSize: 9,
            fontWeight: 'bold',
            color: '#9CA3AF',
            marginBottom: 4,
          }),
          makeText('{{receiptNotes}}', {
            fontSize: 10,
            color: '#6B7280',
            marginBottom: 0,
          }),
        ],
      },
    ],
  };
}

// ─── Empty template (basic structure) ─────────────────────────

function createEmptyTemplate(): InvoiceTemplate {
  return {
    id: uuid(),
    name: 'Empty Template',
    pageSize: 'A4',
    orientation: 'portrait',
    margins: { top: 40, bottom: 40, left: 40, right: 40 },
    primaryColor: '#2563EB',
    fontFamily: 'Helvetica',

    header: {
      paddingBottom: 16,
      borderBottomColor: '#E5E7EB',
      borderBottomWidth: 0,
      backgroundColor: '#FFFFFF',
      elements: [],
    },

    footer: {
      paddingTop: 12,
      borderTopColor: '#E5E7EB',
      borderTopWidth: 0,
      showPageNumbers: false,
      pageNumberFormat: 'Page {n} of {total}',
      pageNumberAlign: 'center',
      pageNumberFontSize: 9,
      pageNumberColor: '#9CA3AF',
      height: 40,
      alignToBottom: false,
      elements: [],
    },

    sections: [
      {
        id: uuid(),
        label: 'Body',
        pageBreakBefore: false,
        elements: [],
      },
    ],
  };
}
