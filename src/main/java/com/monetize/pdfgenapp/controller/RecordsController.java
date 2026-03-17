package com.monetize.pdfgenapp.controller;

import com.monetize.pdfgenapp.dto.RecordSummary;
import com.monetize.pdfgenapp.model.DocumentDetails;
import com.monetize.pdfgenapp.service.DocumentDetailsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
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
@RequestMapping("/api/records")
@RequiredArgsConstructor
@Tag(name = "Server Data Records", description = "Browse server records (no file upload). List records, select one, get full JSON to bind to templates or export.")
public class RecordsController {

    private final DocumentDetailsService documentDetailsService;

    @Operation(summary = "List records", description = "Returns available server data records (type + label) for UI. Use type in GET /api/records/{type} to load data instead of browsing a file.")
    @GetMapping
    public ResponseEntity<List<RecordSummary>> listRecords() {
        return ResponseEntity.ok(documentDetailsService.getRecordSummaries());
    }

    @Operation(summary = "Get record by type (export)", description = "Returns full document details JSON for the selected type. Use after listing records and user selection (replaces browse file).")
    @GetMapping("/{type}")
    public ResponseEntity<?> getRecordByType(
            @Parameter(description = "Record type: INVOICE, SALES_ORDER, PAYMENT_RECEIPT", required = true, example = "INVOICE")
            @PathVariable String type) {
        try {
            DocumentDetails details = documentDetailsService.getDetailsByType(type);
            return ResponseEntity.ok(details);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Failed to load record: " + e.getMessage()));
        }
    }
}
