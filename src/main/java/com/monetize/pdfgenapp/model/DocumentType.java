package com.monetize.pdfgenapp.model;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.io.IOException;
import java.io.InputStream;

/**
 * Document types for PDF generation. Each type has an associated details class and JSON resource.
 */
@Getter
@RequiredArgsConstructor
public enum DocumentType {

    INVOICE("InvoiceDetails.json", InvoiceDetails.class),
    SALES_ORDER("SalesOrderDetails.json", SalesOrderDetails.class),
    PAYMENT_RECEIPT("PaymentReceiptDetails.json", PaymentReceiptDetails.class),
    EMPTY("EmptyDetails.json", EmptyDetails.class);

    private final String resourcePath;
    private final Class<? extends DocumentDetails> detailsClass;

    /**
     * Factory method: loads and returns the corresponding DocumentDetails from the classpath JSON.
     */
    public DocumentDetails loadDetails(ObjectMapper objectMapper) throws IOException {
        try (InputStream is = getClass().getClassLoader().getResourceAsStream(resourcePath)) {
            if (is == null) {
                throw new IOException("Resource not found: " + resourcePath);
            }
            return objectMapper.readValue(is, objectMapper.getTypeFactory().constructType(detailsClass));
        }
    }
}
