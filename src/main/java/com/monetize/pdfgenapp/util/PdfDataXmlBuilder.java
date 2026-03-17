package com.monetize.pdfgenapp.util;

import java.util.List;
import java.util.Map;

/**
 * Converts an arbitrary Map<String, Object> (parsed from any JSON data payload)
 * into an XML string that serves as the source document for XSLT transformation.
 *
 * Mapping rules:
 *   - Object (Map)  -> nested XML element, tag = sanitized key
 *   - Array  (List) -> wrapper element with one <item> child per entry
 *   - Scalar        -> text content of the element
 */
public class PdfDataXmlBuilder {

    private final Map<String, Object> data;

    public PdfDataXmlBuilder(Map<String, Object> data) {
        this.data = data;
    }

    public String build() {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        sb.append("<data>\n");
        appendMap(sb, data, 1);
        sb.append("</data>\n");
        return sb.toString();
    }

    @SuppressWarnings("unchecked")
    private void appendMap(StringBuilder sb, Map<String, Object> map, int depth) {
        if (map == null) return;
        for (Map.Entry<String, Object> entry : map.entrySet()) {
            String tag = XmlHelper.sanitizeTag(entry.getKey());
            Object val = entry.getValue();
            indent(sb, depth);
            if (val instanceof Map<?, ?> nested) {
                sb.append("<").append(tag).append(">\n");
                appendMap(sb, (Map<String, Object>) nested, depth + 1);
                indent(sb, depth);
                sb.append("</").append(tag).append(">\n");
            } else if (val instanceof List<?> list) {
                sb.append("<").append(tag).append(">\n");
                for (Object item : list) {
                    indent(sb, depth + 1);
                    if (item instanceof Map<?, ?> itemMap) {
                        sb.append("<item>\n");
                        appendMap(sb, (Map<String, Object>) itemMap, depth + 2);
                        indent(sb, depth + 1);
                        sb.append("</item>\n");
                    } else {
                        sb.append("<item>").append(XmlHelper.escape(String.valueOf(item))).append("</item>\n");
                    }
                }
                indent(sb, depth);
                sb.append("</").append(tag).append(">\n");
            } else {
                sb.append("<").append(tag).append(">")
                  .append(XmlHelper.escape(String.valueOf(val == null ? "" : val)))
                  .append("</").append(tag).append(">\n");
            }
        }
    }

    private void indent(StringBuilder sb, int depth) {
        sb.append("  ".repeat(depth));
    }
}