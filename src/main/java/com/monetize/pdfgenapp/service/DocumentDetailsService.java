package com.monetize.pdfgenapp.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.monetize.pdfgenapp.dto.RecordSummary;
import com.monetize.pdfgenapp.factory.DocumentDetailsFactory;
import com.monetize.pdfgenapp.model.DocumentDetails;
import com.monetize.pdfgenapp.model.DocumentType;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class DocumentDetailsService {

    private static final List<String> TYPE_LABELS = List.of("Invoice", "Sales Order", "Payment Receipt");

    private final DocumentDetailsFactory documentDetailsFactory;
    private final ObjectMapper objectMapper;

    /**
     * Returns the list of available document type names (INVOICE, SALES_ORDER, PAYMENT_RECEIPT).
     */
    public List<String> getAvailableTypes() {
        return Arrays.stream(DocumentType.values())
                .map(Enum::name)
                .collect(Collectors.toList());
    }

    /**
     * Returns server data records for browsing in UI (type + optional label). Use with GET /api/records/{type} to load full data.
     */
    public List<RecordSummary> getRecordSummaries() {
        DocumentType[] types = DocumentType.values();
        return IntStream.range(0, types.length)
                .mapToObj(i -> RecordSummary.builder()
                        .type(types[i].name())
                        .label(i < TYPE_LABELS.size() ? TYPE_LABELS.get(i) : types[i].name())
                        .build())
                .collect(Collectors.toList());
    }

    /**
     * Returns the DocumentDetails for the given type. Type is case-insensitive.
     * @param typeName one of INVOICE, SALES_ORDER, PAYMENT_RECEIPT
     * @return the corresponding details object
     * @throws IllegalArgumentException if typeName is not a valid DocumentType
     * @throws IOException if the JSON resource cannot be loaded
     */
    public DocumentDetails getDetailsByType(String typeName) throws IOException {
        DocumentType type = parseDocumentType(typeName);
        return documentDetailsFactory.getDetails(type);
    }

    /**
     * Returns the raw JSON data as a Map for the given type.
     * This bypasses model class deserialization to preserve original field names.
     * @param typeName one of INVOICE, SALES_ORDER, PAYMENT_RECEIPT, EMPTY
     * @return the raw JSON data as a Map
     * @throws IllegalArgumentException if typeName is not a valid DocumentType
     * @throws IOException if the JSON resource cannot be loaded
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> getRawDetailsByType(String typeName) throws IOException {
        DocumentType type = parseDocumentType(typeName);
        String resourcePath = type.getResourcePath();
        try (InputStream is = getClass().getClassLoader().getResourceAsStream(resourcePath)) {
            if (is == null) {
                throw new IOException("Resource not found: " + resourcePath);
            }
            JsonNode jsonNode = objectMapper.readTree(is);
            return objectMapper.convertValue(jsonNode, Map.class);
        }
    }

    private DocumentType parseDocumentType(String typeName) {
        if (typeName == null || typeName.isBlank()) {
            throw new IllegalArgumentException("Document type is required");
        }
        try {
            return DocumentType.valueOf(typeName.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(
                    "Invalid document type: " + typeName + ". Available types: " + getAvailableTypes());
        }
    }
}
