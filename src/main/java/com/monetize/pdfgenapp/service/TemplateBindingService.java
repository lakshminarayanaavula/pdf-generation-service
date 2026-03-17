package com.monetize.pdfgenapp.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Binds JSON data to templates by replacing {{key.path}} placeholders with values from the data.
 * Supports nested paths (e.g. {{invoice.invoiceNumber}}, {{billToAddress.city}}) and list indices (e.g. {{invoice.items[0].description}}).
 */
@Service
@RequiredArgsConstructor
public class TemplateBindingService {

    private static final Pattern PLACEHOLDER_PATTERN = Pattern.compile("\\{\\{([^}]+)}}");

    private final ObjectMapper objectMapper;

    /**
     * Applies the given data to the template, replacing all {{path}} placeholders.
     *
     * @param template template string containing {{key.path}} placeholders
     * @param data     object to bind (POJO or Map); will be converted to Map for path resolution
     * @return template with placeholders replaced by values from data; missing paths become empty string
     */
    @SuppressWarnings("unchecked")
    public String applyTemplate(String template, Object data) {
        if (template == null) return "";
        if (data == null) return template;

        Map<String, Object> map = data instanceof Map
                ? (Map<String, Object>) data
                : objectMapper.convertValue(data, new TypeReference<Map<String, Object>>() {});

        StringBuffer result = new StringBuffer();
        Matcher matcher = PLACEHOLDER_PATTERN.matcher(template);
        while (matcher.find()) {
            String path = matcher.group(1).trim();
            Object value = getValueAtPath(map, path);
            String replacement = value != null ? value.toString() : "";
            matcher.appendReplacement(result, Matcher.quoteReplacement(replacement));
        }
        matcher.appendTail(result);
        return result.toString();
    }

    /**
     * Resolves a path like "invoice.invoiceNumber" or "invoice.items[0].description" from a nested Map.
     */
    @SuppressWarnings("unchecked")
    private Object getValueAtPath(Map<String, Object> map, String path) {
        if (map == null || path == null || path.isBlank()) return null;
        String[] parts = path.split("\\.");
        Object current = map;
        for (String part : parts) {
            if (current == null) return null;
            part = part.trim();
            int bracket = part.indexOf('[');
            if (bracket >= 0) {
                String key = bracket > 0 ? part.substring(0, bracket) : null;
                String indexPart = part.substring(bracket + 1, part.indexOf(']'));
                int index = Integer.parseInt(indexPart.trim());
                if (key != null && !key.isEmpty()) {
                    current = ((Map<String, Object>) current).get(key);
                }
                if (current instanceof List<?> list) {
                    current = index >= 0 && index < list.size() ? list.get(index) : null;
                } else {
                    current = null;
                }
            } else {
                current = current instanceof Map ? ((Map<String, Object>) current).get(part) : null;
            }
        }
        return current;
    }
}
