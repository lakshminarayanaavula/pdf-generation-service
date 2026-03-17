package com.monetize.pdfgenapp.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.monetize.pdfgenapp.dto.DownloadPdfRequest;
import com.monetize.pdfgenapp.service.ExportGzService;
import com.monetize.pdfgenapp.service.GzDataFileService;
import com.monetize.pdfgenapp.util.PdfTemplateXslBuilder;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

/**
 * PDF Generation Controller
 *
 * Endpoints:
 *   GET /api/pdf/download?type={type} - Download PDF based on document type
 *   GET /api/pdf/types                - List available document types
 */
@RestController
@RequestMapping("/api/pdf")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "PDF Generation", description = "APIs to generate and download PDFs based on document type")
public class PdfGenerationController {

    private final GzDataFileService gzDataFileService;
    private final ExportGzService exportGzService;

    /**
     * Download PDF based on document type.
     * Data is picked from pre-configured resources based on type.
     */
    @Operation(summary = "Download PDF",
               description = "Generate and download PDF based on document type. Available types: INVOICE, SALES_ORDER, PAYMENT_RECEIPT")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "PDF generated and downloaded successfully"),
            @ApiResponse(responseCode = "400", description = "Invalid document type"),
            @ApiResponse(responseCode = "500", description = "PDF generation failed")
    })
    @GetMapping(value = "/download", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> downloadPdf(
            @Parameter(description = "Document type: INVOICE, SALES_ORDER, or PAYMENT_RECEIPT", required = true, example = "INVOICE")
            @RequestParam("type") String documentType) {
        try {
            byte[] pdf = gzDataFileService.generatePdf(documentType);

            String filename = getFilename(documentType);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
            return ResponseEntity.ok().headers(headers).body(pdf);

        } catch (IllegalArgumentException e) {
            log.warn("PDF generation rejected: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("PDF generation failed", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * List available document types.
     */
    @Operation(summary = "Get available document types",
               description = "Returns the list of available document types: INVOICE, SALES_ORDER, PAYMENT_RECEIPT")
    @ApiResponse(responseCode = "200", description = "List of available document types")
    @GetMapping("/types")
    public ResponseEntity<Map<String, List<String>>> getAvailableTypes() {
        List<String> types = gzDataFileService.getAvailableTypes();
        return ResponseEntity.ok(Map.of("types", types));
    }

    /**
     * Generate XSL stylesheet from template JSON.
     * Accepts template JSON and returns XSL file for download.
     */
    @Operation(summary = "Generate XSL from template",
               description = "Convert template JSON to XSL-FO stylesheet for use with Apache FOP")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "XSL generated successfully"),
            @ApiResponse(responseCode = "400", description = "Invalid template JSON"),
            @ApiResponse(responseCode = "500", description = "XSL generation failed")
    })
    @PostMapping(value = "/generate-xsl", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<byte[]> generateXsl(@RequestBody JsonNode templateJson) {
        try {
            String xsl = new PdfTemplateXslBuilder(templateJson).build();
            byte[] xslBytes = xsl.getBytes(StandardCharsets.UTF_8);

            String templateName = templateJson.path("name").asText("template");
            String filename = templateName.replaceAll("\\s+", "_") + ".xsl";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_XML);
            headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
            return ResponseEntity.ok().headers(headers).body(xslBytes);

        } catch (Exception e) {
            log.error("XSL generation failed", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * Generate and download PDF using provided template JSON and document type.
     * Template JSON defines the layout, data is loaded based on document type.
     */
    @Operation(summary = "Download PDF with template",
               description = "Generate PDF using provided template JSON and document type. " +
                             "Template defines layout, data is loaded from pre-configured resources based on type.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "PDF generated and downloaded successfully"),
            @ApiResponse(responseCode = "400", description = "Invalid request - missing template or invalid document type"),
            @ApiResponse(responseCode = "500", description = "PDF generation failed")
    })
    @PostMapping(value = "/download-pdf", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> downloadPdfWithTemplate(@RequestBody DownloadPdfRequest request) {
        try {
            if (request.getTemplate() == null) {
                log.warn("PDF generation rejected: template is required");
                return ResponseEntity.badRequest().build();
            }
            if (request.getType() == null || request.getType().isBlank()) {
                log.warn("PDF generation rejected: type is required");
                return ResponseEntity.badRequest().build();
            }

            byte[] pdf = gzDataFileService.generatePdfFromTemplate(request.getTemplate(), request.getType(), request.getData());

            String templateName = request.getTemplate().path("name").asText("document");
            String filename = templateName.replaceAll("\\s+", "_") + "_" + request.getType().toLowerCase() + ".pdf";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
            return ResponseEntity.ok().headers(headers).body(pdf);

        } catch (IllegalArgumentException e) {
            log.warn("PDF generation rejected: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("PDF generation with template failed", e);
            return ResponseEntity.internalServerError()
                    .header("Content-Type", "text/plain")
                    .body(("PDF generation failed: " + e.getMessage()).getBytes());
        }
    }

    /**
     * Export a .gz (tar.gz) file containing the XSL stylesheet, JSON template, and any images used in the template.
     * Images are extracted from data URIs and stored under images/ in the archive.
     */
    @Operation(summary = "Export template as GZ",
               description = "Returns a .tar.gz file containing template.xsl, template.json, and images/ (any images used in the template, extracted from data URIs)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "GZ archive generated successfully"),
            @ApiResponse(responseCode = "400", description = "Invalid template JSON"),
            @ApiResponse(responseCode = "500", description = "Export failed")
    })
    @PostMapping(value = "/export-gz", consumes = MediaType.APPLICATION_JSON_VALUE, produces = "application/gzip")
    public ResponseEntity<byte[]> exportGz(@RequestBody JsonNode templateJson) {
        try {
            if (templateJson == null || !templateJson.isObject()) {
                return ResponseEntity.badRequest().build();
            }
            byte[] gz = exportGzService.buildExportGz(templateJson);
            String templateName = templateJson.path("name").asText("template");
            String filename = templateName.replaceAll("\\s+", "_") + ".tar.gz";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
            return ResponseEntity.ok().headers(headers).body(gz);
        } catch (IllegalArgumentException e) {
            log.warn("Export GZ rejected: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Export GZ failed", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    private String getFilename(String documentType) {
        return switch (documentType.toUpperCase()) {
            case "INVOICE" -> "invoice.pdf";
            case "SALES_ORDER" -> "sales_order.pdf";
            case "PAYMENT_RECEIPT" -> "payment_receipt.pdf";
            default -> "document.pdf";
        };
    }

    /**
     * Debug endpoint: returns generated XSL and XML for inspection.
     */
    @PostMapping(value = "/debug", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, String>> debugPdfGeneration(@RequestBody DownloadPdfRequest request) {
        try {
            return ResponseEntity.ok(gzDataFileService.debugGeneratePdf(request.getTemplate(), request.getType(), request.getData()));
        } catch (Exception e) {
            log.error("Debug failed", e);
            return ResponseEntity.ok(Map.of("error", e.getMessage()));
        }
    }
}