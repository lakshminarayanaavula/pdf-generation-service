package com.monetize.pdfgenapp.dto;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.Data;

/**
 * Request DTO for downloading PDF with template and document type.
 */
@Data
public class DownloadPdfRequest {
    /**
     * The template JSON defining the PDF layout.
     */
    private JsonNode template;

    /**
     * Document type: INVOICE, SALES_ORDER, PAYMENT_RECEIPT, or EMPTY.
     * If 'data' is not provided, data will be loaded from pre-configured resources based on this type.
     */
    private String type;

    /**
     * Optional: Raw data as JSON. If provided, this data will be used directly
     * instead of loading from resources. This allows passing arbitrary data
     * without needing to match predefined model classes.
     */
    private JsonNode data;
}