package com.monetize.pdfgenapp.model;

import lombok.Data;
import java.util.Map;

/**
 * Empty document details - provides a flexible structure for custom templates.
 * Can hold any arbitrary JSON structure via the generic data map.
 */
@Data
public class EmptyDetails implements DocumentDetails {
    // Flexible structure for custom templates - appreciation letters, certificates, etc.
    private Map<String, Object> appreciation_letter;
    private Map<String, Object> certificate;
    private Map<String, Object> custom;

    // Simple placeholder fields
    private String title;
    private String content;
    private String date;
    private String author;
}