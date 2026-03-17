package com.monetize.pdfgenapp.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Summary of a server data record for browsing/selection")
public class RecordSummary {

    @Schema(description = "Document type: INVOICE, SALES_ORDER, PAYMENT_RECEIPT", example = "INVOICE")
    private String type;

    @Schema(description = "Optional label for display", example = "Invoice INV-2025-002847")
    private String label;
}
