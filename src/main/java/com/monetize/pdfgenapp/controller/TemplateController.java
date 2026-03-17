package com.monetize.pdfgenapp.controller;

import com.monetize.pdfgenapp.dto.TemplateApplyRequest;
import com.monetize.pdfgenapp.dto.TemplateApplyResponse;
import com.monetize.pdfgenapp.model.DocumentDetails;
import com.monetize.pdfgenapp.service.DocumentDetailsService;
import com.monetize.pdfgenapp.service.TemplateBindingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/templates")
@RequiredArgsConstructor
@Tag(name = "Templates", description = "Bind JSON data to templates using {{key.path}} placeholders. Use server record or imported JSON.")
public class TemplateController {

    private final TemplateBindingService templateBindingService;
    private final DocumentDetailsService documentDetailsService;

    @Operation(
            summary = "Apply template to data",
            description = "Replaces {{key.path}} placeholders with values from data. " +
                    "Provide 'documentType' to use a server record (e.g. INVOICE), or 'data' for imported JSON. " +
                    "Examples: {{invoice.invoiceNumber}}, {{billToAddress.city}}, {{invoice.items[0].description}}"
    )
    @PostMapping("/apply")
    public ResponseEntity<?> applyTemplate(@RequestBody TemplateApplyRequest request) {
        if (request.getTemplate() == null || request.getTemplate().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "template is required"));
        }
        Object data;
        if (request.getData() != null && !request.getData().isEmpty()) {
            data = request.getData();
        } else if (request.getDocumentType() != null && !request.getDocumentType().isBlank()) {
            try {
                DocumentDetails details = documentDetailsService.getDetailsByType(request.getDocumentType());
                data = details;
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
            } catch (IOException e) {
                return ResponseEntity.internalServerError()
                        .body(Map.of("error", "Failed to load document: " + e.getMessage()));
            }
        } else {
            return ResponseEntity.badRequest().body(Map.of("error", "Provide either documentType or data"));
        }
        String result = templateBindingService.applyTemplate(request.getTemplate(), data);
        return ResponseEntity.ok(TemplateApplyResponse.builder().result(result).build());
    }
}
