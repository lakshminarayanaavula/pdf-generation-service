package com.monetize.pdfgenapp.factory;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.monetize.pdfgenapp.model.DocumentDetails;
import com.monetize.pdfgenapp.model.DocumentType;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * Factory that returns the appropriate DocumentDetails instance for a given DocumentType.
 * Loads data from classpath JSON resources.
 */
@Component
public class DocumentDetailsFactory {

    private final ObjectMapper objectMapper;

    public DocumentDetailsFactory() {
        this.objectMapper = new ObjectMapper()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    }

    public DocumentDetailsFactory(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    /**
     * Returns the DocumentDetails for the given type (loaded from the corresponding JSON resource).
     */
    public DocumentDetails getDetails(DocumentType type) throws IOException {
        return type.loadDetails(objectMapper);
    }
}
