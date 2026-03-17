package com.monetize.pdfgenapp.controller;

import com.monetize.pdfgenapp.model.DocumentDetails;
import com.monetize.pdfgenapp.service.DocumentDetailsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/document-details")
@RequiredArgsConstructor
@Tag(name = "Document Details", description = "APIs to list available document types and fetch document details by type")
public class DocumentDetailsController {

    private final DocumentDetailsService documentDetailsService;

    @Operation(summary = "Get available document types", description = "Returns the list of document type names: INVOICE, SALES_ORDER, PAYMENT_RECEIPT")
    @ApiResponse(responseCode = "200", description = "List of available document types")
    @GetMapping("/types")
    public ResponseEntity<List<String>> getAvailableTypes() {
        return ResponseEntity.ok(documentDetailsService.getAvailableTypes());
    }

    @Operation(summary = "Get document details by type", description = "Returns the full document details (Invoice, Sales Order, or Payment Receipt) for the given type as raw JSON. Type is case-insensitive.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Document details returned successfully as raw JSON"),
            @ApiResponse(responseCode = "400", description = "Invalid document type"),
            @ApiResponse(responseCode = "500", description = "Failed to load document details")
    })
    @GetMapping("/{type}")
    public ResponseEntity<?> getDetailsByType(
            @Parameter(description = "Document type: INVOICE, SALES_ORDER, or PAYMENT_RECEIPT", required = true, example = "INVOICE")
            @PathVariable String type) {
        try {
            // Return raw JSON as Map to preserve original field names (e.g., billItems, invoiceId)
            // This avoids model class deserialization which transforms field names via @JsonAlias
            Map<String, Object> details = documentDetailsService.getRawDetailsByType(type);
            return ResponseEntity.ok(details);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Failed to load document details: " + e.getMessage()));
        }
    }
}
