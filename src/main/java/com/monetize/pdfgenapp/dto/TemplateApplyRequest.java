package com.monetize.pdfgenapp.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to apply a template with {{key.path}} placeholders to data")
public class TemplateApplyRequest {

    @Schema(description = "Template text with {{path}} placeholders", example = "Invoice {{invoice.invoiceNumber}} for {{billToAddress.city}}", required = true)
    private String template;

    @Schema(description = "Use server record by type (INVOICE, SALES_ORDER, PAYMENT_RECEIPT). Ignored if 'data' is provided.")
    private String documentType;

    @Schema(description = "Inline JSON data to bind. If provided, documentType is ignored (e.g. imported JSON).")
    private Map<String, Object> data;
}
