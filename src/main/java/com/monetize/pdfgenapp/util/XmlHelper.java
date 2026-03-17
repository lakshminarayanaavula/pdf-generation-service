package com.monetize.pdfgenapp.util;

/**
 * Shared XML utilities used by PdfDataXmlBuilder and PdfTemplateXslBuilder.
 */
public final class XmlHelper {

    private XmlHelper() {}

    /**
     * Escape characters that are special in XML content / attribute values.
     */
    public static String escape(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    /**
     * Sanitize a string so it is safe as an XML element name.
     * Replaces illegal characters with underscores; prepends '_' if the first char is a digit.
     */
    public static String sanitizeTag(String key) {
        if (key == null || key.isBlank()) return "_field";
        String tag = key.replaceAll("[^a-zA-Z0-9_\\-.]", "_");
        if (Character.isDigit(tag.charAt(0))) tag = "_" + tag;
        return tag;
    }
}