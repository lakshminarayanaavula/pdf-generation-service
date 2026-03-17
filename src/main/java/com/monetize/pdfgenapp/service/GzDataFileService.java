package com.monetize.pdfgenapp.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.monetize.pdfgenapp.model.DocumentType;
import com.monetize.pdfgenapp.util.PdfDataXmlBuilder;
import com.monetize.pdfgenapp.util.PdfTemplateXslBuilder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Handles PDF generation based on document type.
 * Loads data from pre-configured JSON files in resources.
 *
 * Document types: INVOICE, SALES_ORDER, PAYMENT_RECEIPT
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GzDataFileService {

    private final PdfService pdfService;
    private final ObjectMapper objectMapper;

    /**
     * Generate PDF for the given document type.
     * Loads data from resources/{type}Details.json and applies the corresponding XSL template.
     */
    public byte[] generatePdf(String documentType) throws Exception {
        DocumentType type = validateAndGetDocumentType(documentType);

        // 1. Load JSON data from resources
        Map<String, Object> data = loadDataFromResources(type);
        log.debug("Loaded data for type {}: keys={}", type, data.keySet());

        // 2. Get XSL template based on document type
        String xsl = loadXslTemplate(type.name());

        // 3. Data Map -> XML, then XSL + XML -> PDF via FOP
        String dataXml = new PdfDataXmlBuilder(data).build();
        log.debug("Generated data XML:\n{}", dataXml);

        return pdfService.generateFromXsl(xsl, dataXml);
    }

    /**
     * Load data from JSON resource file based on document type.
     */
    private Map<String, Object> loadDataFromResources(DocumentType type) throws Exception {
        String resourcePath = type.getResourcePath();
        try (InputStream is = getClass().getClassLoader().getResourceAsStream(resourcePath)) {
            if (is == null) {
                throw new RuntimeException("Data file not found: " + resourcePath);
            }
            JsonNode jsonNode = objectMapper.readTree(is);
            return flattenJsonToMap(jsonNode);
        }
    }

    /**
     * Flatten JSON structure to Map for XML conversion.
     */
    @SuppressWarnings("unchecked")
    private Map<String, Object> flattenJsonToMap(JsonNode node) {
        return objectMapper.convertValue(node, Map.class);
    }

    /**
     * Load XSL template based on document type.
     */
    private String loadXslTemplate(String documentType) throws Exception {
        String resourcePath = "templates/" + documentType + "_template.xsl";
        try (InputStream is = getClass().getClassLoader().getResourceAsStream(resourcePath)) {
            if (is == null) {
                throw new RuntimeException("XSL template not found for type: " + documentType);
            }
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private DocumentType validateAndGetDocumentType(String documentType) {
        if (documentType == null || documentType.isBlank()) {
            throw new IllegalArgumentException("Document type is required");
        }
        try {
            return DocumentType.valueOf(documentType.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(
                    "Invalid document type: " + documentType + ". Available types: INVOICE, SALES_ORDER, PAYMENT_RECEIPT, EMPTY");
        }
    }

    /**
     * Get available document types.
     */
    public List<String> getAvailableTypes() {
        return Arrays.stream(DocumentType.values())
                .map(Enum::name)
                .toList();
    }

    /**
     * Generate PDF from a template JSON and document type.
     * The template JSON is converted to XSL, data is loaded based on type,
     * and PDF is generated using Apache FOP.
     *
     * @param templateJson The template JSON defining the PDF layout
     * @param documentType The document type (INVOICE, SALES_ORDER, PAYMENT_RECEIPT)
     * @return PDF bytes
     */
    public byte[] generatePdfFromTemplate(JsonNode templateJson, String documentType) throws Exception {
        return generatePdfFromTemplate(templateJson, documentType, null);
    }

    /**
     * Generate PDF from a template JSON, document type, and optional data.
     * If data is provided, it will be used directly; otherwise data is loaded from resources.
     * Completely generic - no model classes, preserves exact JSON field names.
     *
     * @param templateJson The template JSON defining the PDF layout
     * @param documentType The document type (INVOICE, SALES_ORDER, PAYMENT_RECEIPT, EMPTY)
     * @param dataJson Optional raw data as JSON. If provided, used directly instead of loading from resources.
     * @return PDF bytes
     */
    @SuppressWarnings("unchecked")
    public byte[] generatePdfFromTemplate(JsonNode templateJson, String documentType, JsonNode dataJson) throws Exception {
        // 1. Get data as raw Map - no model classes, preserve exact field names
        Map<String, Object> data;
        if (dataJson != null && !dataJson.isNull() && dataJson.isObject() && dataJson.size() > 0) {
            // Use provided data directly - convert JsonNode to Map preserving all field names
            data = objectMapper.convertValue(dataJson, Map.class);
            log.info("Using provided data: keys={}", data.keySet());
        } else {
            // Load from resource file directly as Map
            DocumentType type = validateAndGetDocumentType(documentType);
            String resourcePath = type.getResourcePath();
            try (InputStream is = getClass().getClassLoader().getResourceAsStream(resourcePath)) {
                if (is == null) {
                    throw new RuntimeException("Data file not found: " + resourcePath);
                }
                data = objectMapper.readValue(is, Map.class);
            }
            log.info("Loaded data from {}: keys={}", resourcePath, data.keySet());
        }

        // 2. Convert template JSON to XSL
        String xsl = new PdfTemplateXslBuilder(templateJson).build();
        log.info("Generated XSL from template:\n{}", xsl);

        // 3. Data Map -> XML (preserves exact field names)
        String dataXml = new PdfDataXmlBuilder(data).build();
        log.info("Generated data XML:\n{}", dataXml);

        // 4. XSL + XML -> PDF via FOP
        return pdfService.generateFromXsl(xsl, dataXml);
    }

    /**
     * Debug method: returns the generated XSL and XML without rendering PDF.
     */
    @SuppressWarnings("unchecked")
    public Map<String, String> debugGeneratePdf(JsonNode templateJson, String documentType, JsonNode dataJson) throws Exception {
        // Get data as raw Map - same logic as generatePdfFromTemplate
        Map<String, Object> data;
        if (dataJson != null && !dataJson.isNull() && dataJson.isObject() && dataJson.size() > 0) {
            data = objectMapper.convertValue(dataJson, Map.class);
        } else {
            DocumentType type = validateAndGetDocumentType(documentType);
            String resourcePath = type.getResourcePath();
            try (InputStream is = getClass().getClassLoader().getResourceAsStream(resourcePath)) {
                if (is == null) {
                    throw new RuntimeException("Data file not found: " + resourcePath);
                }
                data = objectMapper.readValue(is, Map.class);
            }
        }

        String xsl = new PdfTemplateXslBuilder(templateJson).build();
        String dataXml = new PdfDataXmlBuilder(data).build();

        // Also show nested keys for debugging
        String nestedKeys = describeDataStructure(data, "");

        // Truncate XSL if it contains large data URIs (for debug display only)
        String xslTruncated = xsl;
        if (xsl.length() > 100000) {
            xslTruncated = xsl.substring(0, 50000) + "\n... [TRUNCATED - XSL too large, likely contains embedded images] ...\n" + xsl.substring(xsl.length() - 1000);
        }

        return Map.of(
            "xsl", xslTruncated,
            "xml", dataXml.length() > 100000 ? dataXml.substring(0, 50000) + "\n... [TRUNCATED] ..." : dataXml,
            "dataKeys", data.keySet().toString(),
            "structure", nestedKeys
        );
    }

    @SuppressWarnings("unchecked")
    private String describeDataStructure(Map<String, Object> map, String prefix) {
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, Object> entry : map.entrySet()) {
            String key = prefix.isEmpty() ? entry.getKey() : prefix + "." + entry.getKey();
            Object val = entry.getValue();
            if (val instanceof Map) {
                sb.append(key).append(" (object)\n");
                sb.append(describeDataStructure((Map<String, Object>) val, key));
            } else if (val instanceof List) {
                List<?> list = (List<?>) val;
                sb.append(key).append(" (array[").append(list.size()).append("])\n");
                if (!list.isEmpty() && list.get(0) instanceof Map) {
                    sb.append(describeDataStructure((Map<String, Object>) list.get(0), key + "[0]"));
                }
            } else {
                sb.append(key).append(" = ").append(val).append("\n");
            }
        }
        return sb.toString();
    }
}