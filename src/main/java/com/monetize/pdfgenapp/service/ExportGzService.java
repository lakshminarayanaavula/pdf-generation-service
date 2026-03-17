package com.monetize.pdfgenapp.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.monetize.pdfgenapp.util.PdfTemplateXslBuilder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.compress.archivers.tar.TarArchiveEntry;
import org.apache.commons.compress.archivers.tar.TarArchiveOutputStream;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.GZIPOutputStream;

/**
 * Builds a .tar.gz archive containing XSL, JSON template, and any images used in the template.
 * Images are extracted from data URIs and stored under images/ with paths referenced in the template and XSL.
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class ExportGzService {

    private final ObjectMapper objectMapper;

    private static final String DATA_URI_PREFIX = "data:";
    private static final Pattern DATA_URI = Pattern.compile("^data:([^;]+);base64,(.+)$");

    public byte[] buildExportGz(JsonNode templateJson) throws IOException {
        if (templateJson == null || !templateJson.isObject()) {
            throw new IllegalArgumentException("Template must be a JSON object");
        }
        ObjectNode template = objectMapper.readValue(
                objectMapper.writeValueAsString(templateJson), ObjectNode.class);

        List<ImageEntry> images = new ArrayList<>();
        collectAndReplaceImages(template, images);

        String xsl = new PdfTemplateXslBuilder(template).build();
        byte[] xslBytes = xsl.getBytes(StandardCharsets.UTF_8);
        byte[] jsonBytes = template.toString().getBytes(StandardCharsets.UTF_8);

        ByteArrayOutputStream tarOut = new ByteArrayOutputStream();
        try (GZIPOutputStream gzip = new GZIPOutputStream(tarOut);
             TarArchiveOutputStream tar = new TarArchiveOutputStream(gzip)) {
            tar.setLongFileMode(TarArchiveOutputStream.LONGFILE_POSIX);

            putEntry(tar, "template.json", jsonBytes);
            putEntry(tar, "template.xsl", xslBytes);

            for (ImageEntry img : images) {
                putEntry(tar, img.path, img.bytes);
            }
        }

        return tarOut.toByteArray();
    }

    private void putEntry(TarArchiveOutputStream tar, String name, byte[] data) throws IOException {
        TarArchiveEntry entry = new TarArchiveEntry(name);
        entry.setSize(data.length);
        tar.putArchiveEntry(entry);
        tar.write(data);
        tar.closeArchiveEntry();
    }

    private void collectAndReplaceImages(ObjectNode template, List<ImageEntry> images) {
        if (template.has("header") && template.get("header").has("elements")) {
            collectFromElements((ArrayNode) template.get("header").get("elements"), images);
        }
        if (template.has("footer") && template.get("footer").has("elements")) {
            collectFromElements((ArrayNode) template.get("footer").get("elements"), images);
        }
        if (template.has("sections") && template.get("sections").isArray()) {
            for (JsonNode section : template.get("sections")) {
                if (section.has("elements")) {
                    collectFromElements((ArrayNode) section.get("elements"), images);
                }
            }
        }
    }

    private void collectFromElements(ArrayNode elements, List<ImageEntry> images) {
        for (int i = 0; i < elements.size(); i++) {
            JsonNode el = elements.get(i);
            if (!el.isObject()) continue;
            String type = el.path("type").asText("");
            if ("image".equals(type)) {
                String src = el.path("src").asText("");
                if (src.startsWith(DATA_URI_PREFIX)) {
                    byte[] decoded = decodeDataUri(src);
                    if (decoded != null) {
                        String ext = getExtensionFromDataUri(src);
                        String path = "images/image_" + images.size() + "." + ext;
                        images.add(new ImageEntry(path, decoded));
                        ((ObjectNode) el).put("src", path);
                    }
                }
            } else if ("two-column".equals(type)) {
                if (el.has("leftElements") && el.get("leftElements").isArray()) {
                    collectFromElements((ArrayNode) el.get("leftElements"), images);
                }
                if (el.has("rightElements") && el.get("rightElements").isArray()) {
                    collectFromElements((ArrayNode) el.get("rightElements"), images);
                }
            }
        }
    }

    private byte[] decodeDataUri(String dataUri) {
        Matcher m = DATA_URI.matcher(dataUri.trim());
        if (!m.matches()) return null;
        try {
            return Base64.getDecoder().decode(m.group(2));
        } catch (IllegalArgumentException e) {
            log.warn("Invalid base64 in data URI: {}", e.getMessage());
            return null;
        }
    }

    private String getExtensionFromDataUri(String dataUri) {
        Matcher m = DATA_URI.matcher(dataUri.trim());
        if (!m.matches()) return "png";
        String mime = m.group(1).toLowerCase();
        if (mime.contains("jpeg") || mime.contains("jpg")) return "jpg";
        if (mime.contains("gif")) return "gif";
        if (mime.contains("webp")) return "webp";
        return "png";
    }

    private record ImageEntry(String path, byte[] bytes) {}
}
