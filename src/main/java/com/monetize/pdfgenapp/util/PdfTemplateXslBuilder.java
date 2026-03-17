package com.monetize.pdfgenapp.util;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Converts a JSON document template into an XSLT stylesheet that, when applied
 * to an XML data document, produces a valid XSL-FO document for Apache FOP.
 *
 * Supported element types: text, table, image, divider, spacer, two-column.
 * Variable bindings: {{some.path}} in text content → <xsl:value-of select="/data/some/path"/>
 */
public class PdfTemplateXslBuilder {

    private static final Pattern BINDING = Pattern.compile("\\{\\{([^}]+)}}");

    private final JsonNode template;

    public PdfTemplateXslBuilder(JsonNode template) {
        this.template = template;
    }

    public String build() {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        sb.append("<xsl:stylesheet version=\"1.0\"\n");
        sb.append("    xmlns:xsl=\"http://www.w3.org/1999/XSL/Transform\"\n");
        sb.append("    xmlns:fo=\"http://www.w3.org/1999/XSL/Format\">\n\n");
        sb.append("  <xsl:template match=\"/\">\n");
        sb.append("    <fo:root>\n");
        appendLayoutMasterSet(sb);
        appendPageSequence(sb);
        sb.append("    </fo:root>\n");
        sb.append("  </xsl:template>\n");
        sb.append("</xsl:stylesheet>\n");
        return sb.toString();
    }

    private void appendLayoutMasterSet(StringBuilder sb) {
        JsonNode margins = template.path("margins");
        float mTop    = (float) margins.path("top").asDouble(40);
        float mBottom = (float) margins.path("bottom").asDouble(40);
        float mLeft   = (float) margins.path("left").asDouble(40);
        float mRight  = (float) margins.path("right").asDouble(40);

        // Configurable header/footer heights
        JsonNode header = template.path("header");
        JsonNode footer = template.path("footer");
        float headerHeight = (float) header.path("height").asDouble(60);
        float footerHeight = (float) footer.path("height").asDouble(40);

        String[] pageDims = resolvePageDimensions();
        float bodyMarginTop    = mTop + headerHeight;
        float bodyMarginBottom = mBottom + footerHeight;

        sb.append("      <fo:layout-master-set>\n");
        sb.append("        <fo:simple-page-master master-name=\"main\"\n");
        sb.append("            page-width=\"").append(pageDims[0]).append("\"\n");
        sb.append("            page-height=\"").append(pageDims[1]).append("\"\n");
        sb.append("            margin-top=\"").append(mTop).append("pt\"\n");
        sb.append("            margin-bottom=\"").append(mBottom).append("pt\"\n");
        sb.append("            margin-left=\"").append(mLeft).append("pt\"\n");
        sb.append("            margin-right=\"").append(mRight).append("pt\">\n");
        sb.append("          <fo:region-body margin-top=\"").append(bodyMarginTop).append("pt\"");
        sb.append(" margin-bottom=\"").append(bodyMarginBottom).append("pt\"/>\n");
        sb.append("          <fo:region-before extent=\"").append(bodyMarginTop).append("pt\"/>\n");
        sb.append("          <fo:region-after extent=\"").append(bodyMarginBottom).append("pt\"/>\n");
        sb.append("        </fo:simple-page-master>\n");
        sb.append("      </fo:layout-master-set>\n\n");
    }

    private String[] resolvePageDimensions() {
        String size   = template.path("pageSize").asText("A4");
        String orient = template.path("orientation").asText("portrait");
        String w, h;
        switch (size) {
            case "LETTER" -> { w = "216mm"; h = "279mm"; }
            case "LEGAL"  -> { w = "216mm"; h = "356mm"; }
            default       -> { w = "210mm"; h = "297mm"; }
        }
        if ("landscape".equals(orient)) { String tmp = w; w = h; h = tmp; }
        return new String[]{w, h};
    }

    private void appendPageSequence(StringBuilder sb) {
        sb.append("      <fo:page-sequence master-reference=\"main\">\n\n");
        appendStaticContent(sb, "xsl-region-before", template.path("header"));
        appendStaticContent(sb, "xsl-region-after",  template.path("footer"));
        appendFlow(sb);
        sb.append("      </fo:page-sequence>\n");
    }

    private void appendStaticContent(StringBuilder sb, String regionName, JsonNode region) {
        sb.append("        <fo:static-content flow-name=\"").append(regionName).append("\">\n");
        int lengthBeforeContent = sb.length();

        if (!region.isMissingNode() && !region.isNull()) {
            // For footer: check alignToBottom option
            boolean isFooter = "xsl-region-after".equals(regionName);
            boolean alignToBottom = isFooter && region.path("alignToBottom").asBoolean(false);

            if (alignToBottom) {
                // Wrap footer content in a block-container with display-align="after"
                float footerHeight = (float) region.path("height").asDouble(40);
                sb.append("          <fo:block-container height=\"").append(footerHeight).append("pt\" display-align=\"after\">\n");
            }

            int lengthBeforeElements = sb.length();

            if ("xsl-region-before".equals(regionName)) {
                int bWidth = region.path("borderBottomWidth").asInt(0);
                if (bWidth > 0) {
                    String bColor = region.path("borderBottomColor").asText("#E5E7EB");
                    sb.append("          <fo:block border-bottom=\"").append(bWidth)
                      .append("pt solid ").append(bColor).append("\"/>\n");
                }
            }

            // Footer border top
            if (isFooter) {
                int bWidth = region.path("borderTopWidth").asInt(0);
                if (bWidth > 0) {
                    String bColor = region.path("borderTopColor").asText("#E5E7EB");
                    sb.append("            <fo:block border-top=\"").append(bWidth)
                      .append("pt solid ").append(bColor).append("\" padding-top=\"")
                      .append((float) region.path("paddingTop").asDouble(8)).append("pt\"/>\n");
                }
            }

            for (JsonNode el : region.path("elements")) {
                appendElement(sb, el, alignToBottom ? 6 : 5);
            }

            if (isFooter && region.path("showPageNumbers").asBoolean(false)) {
                appendPageNumbers(sb, region, alignToBottom ? 6 : 5);
            }

            // If inside block-container but no content was added, add empty block
            if (alignToBottom && sb.length() == lengthBeforeElements) {
                sb.append("            <fo:block/>\n");
            }

            if (alignToBottom) {
                sb.append("          </fo:block-container>\n");
            }
        }

        // Ensure static-content always has at least one child element
        if (sb.length() == lengthBeforeContent) {
            sb.append("          <fo:block/>\n");
        }
        sb.append("        </fo:static-content>\n\n");
    }

    private void appendPageNumbers(StringBuilder sb, JsonNode region, int depth) {
        String pad = "  ".repeat(depth);
        float fontSize = (float) region.path("pageNumberFontSize").asDouble(9);
        String color   = region.path("pageNumberColor").asText("#9CA3AF");
        String align   = mapAlign(region.path("pageNumberAlign").asText("center"));
        String format  = region.path("pageNumberFormat").asText("Page {n} of {total}");

        // Additional style options
        String fontWeight = region.path("pageNumberFontWeight").asText("normal");
        boolean isBold = "bold".equals(fontWeight) || "semibold".equals(fontWeight);
        boolean isItalic = region.path("pageNumberItalic").asBoolean(false);
        String bgColor = region.path("pageNumberBackgroundColor").asText("");
        float padding = (float) region.path("pageNumberPadding").asDouble(0);

        String[] parts      = format.split("\\{n\\}");
        String before       = parts.length > 0 ? XmlHelper.escape(parts[0]) : "";
        String after        = parts.length > 1 ? parts[1] : "";
        String[] afterParts = after.split("\\{total\\}");
        String middle       = afterParts.length > 0 ? XmlHelper.escape(afterParts[0]) : "";
        String end          = afterParts.length > 1 ? XmlHelper.escape(afterParts[1]) : "";

        sb.append(pad).append("<fo:block font-size=\"").append(fontSize).append("pt\"")
          .append(" color=\"").append(color).append("\"")
          .append(" font-weight=\"").append(isBold ? "bold" : "normal").append("\"");
        if (isItalic) sb.append(" font-style=\"italic\"");
        if (!bgColor.isBlank()) sb.append(" background-color=\"").append(bgColor).append("\"");
        if (padding > 0) sb.append(" padding=\"").append(padding).append("pt\"");
        sb.append(" text-align=\"").append(align).append("\">\n");
        if (!before.isBlank()) sb.append(pad).append("  ").append(before).append("\n");
        sb.append(pad).append("  <fo:page-number/>\n");
        if (!middle.isBlank()) sb.append(pad).append("  ").append(middle).append("\n");
        sb.append(pad).append("  <fo:page-number-citation-last ref-id=\"last-page\"/>\n");
        if (!end.isBlank())    sb.append(pad).append("  ").append(end).append("\n");
        sb.append(pad).append("</fo:block>\n");
    }

    private void appendFlow(StringBuilder sb) {
        sb.append("        <fo:flow flow-name=\"xsl-region-body\">\n");
        boolean first = true;
        for (JsonNode section : template.path("sections")) {
            // Page break before section
            if (!first && section.path("pageBreakBefore").asBoolean(false)) {
                sb.append("          <fo:block break-before=\"page\"/>\n");
            }
            first = false;

            // Section margins and styling
            float marginTop = (float) section.path("marginTop").asDouble(0);
            float marginBottom = (float) section.path("marginBottom").asDouble(0);
            float paddingTop = (float) section.path("paddingTop").asDouble(0);
            float paddingBottom = (float) section.path("paddingBottom").asDouble(0);
            String bgColor = section.path("backgroundColor").asText("");

            // Wrap section in a block with margins/padding
            boolean hasWrapper = marginTop > 0 || marginBottom > 0 || paddingTop > 0 || paddingBottom > 0 || !bgColor.isEmpty();
            if (hasWrapper) {
                sb.append("          <fo:block");
                if (marginTop > 0) sb.append(" margin-top=\"").append(marginTop).append("pt\"");
                if (marginBottom > 0) sb.append(" margin-bottom=\"").append(marginBottom).append("pt\"");
                if (paddingTop > 0) sb.append(" padding-top=\"").append(paddingTop).append("pt\"");
                if (paddingBottom > 0) sb.append(" padding-bottom=\"").append(paddingBottom).append("pt\"");
                if (!bgColor.isEmpty()) sb.append(" background-color=\"").append(bgColor).append("\"");
                sb.append(">\n");
            }

            for (JsonNode el : section.path("elements")) {
                appendElement(sb, el, hasWrapper ? 6 : 5);
            }

            if (hasWrapper) {
                sb.append("          </fo:block>\n");
            }
        }
        sb.append("          <fo:block id=\"last-page\"/>\n");
        sb.append("        </fo:flow>\n");
    }

    private void appendElement(StringBuilder sb, JsonNode el, int depth) {
        switch (el.path("type").asText()) {
            case "text"             -> appendText(sb, el, depth);
            case "conditional-text" -> appendConditionalText(sb, el, depth);
            case "table"            -> appendTable(sb, el, depth);
            case "image"            -> appendImage(sb, el, depth);
            case "divider"          -> appendDivider(sb, el, depth);
            case "spacer"           -> appendSpacer(sb, el, depth);
            case "two-column"       -> appendTwoColumn(sb, el, depth);
            case "multi-column"     -> appendMultiColumn(sb, el, depth);
        }
    }

    private void appendText(StringBuilder sb, JsonNode el, int depth) {
        String pad    = "  ".repeat(depth);
        float fontSize = (float) el.path("fontSize").asDouble(11);
        String weight  = el.path("fontWeight").asText("normal");
        boolean italic    = el.path("italic").asBoolean(false);
        boolean underline = el.path("underline").asBoolean(false);

        sb.append(pad).append("<fo:block");
        sb.append(" font-size=\"").append(fontSize).append("pt\"");
        sb.append(" font-weight=\"").append("bold".equals(weight) || "semibold".equals(weight) ? "bold" : "normal").append("\"");
        if (italic)    sb.append(" font-style=\"italic\"");
        if (underline) sb.append(" text-decoration=\"underline\"");
        sb.append(" text-align=\"").append(mapAlign(el.path("textAlign").asText("left"))).append("\"");
        sb.append(" color=\"").append(el.path("color").asText("#000000")).append("\"");
        sb.append(" margin-top=\"").append((float) el.path("marginTop").asDouble(0)).append("pt\"");
        sb.append(" margin-bottom=\"").append((float) el.path("marginBottom").asDouble(4)).append("pt\"");
        if (!el.path("backgroundColor").isMissingNode() && !el.path("backgroundColor").isNull()) {
            sb.append(" background-color=\"").append(el.path("backgroundColor").asText("#ffffff")).append("\"");
        }
        if (!el.path("padding").isMissingNode()) {
            sb.append(" padding=\"").append((float) el.path("padding").asDouble(0)).append("pt\"");
        }
        sb.append(">\n");
        sb.append(pad).append("  ").append(resolveBindings(el.path("content").asText(""))).append("\n");
        sb.append(pad).append("</fo:block>\n");
    }

    private void appendConditionalText(StringBuilder sb, JsonNode el, int depth) {
        String pad = "  ".repeat(depth);
        String mode = el.path("mode").asText("if");
        float fontSize = (float) el.path("fontSize").asDouble(11);
        String weight = el.path("fontWeight").asText("normal");
        boolean italic = el.path("italic").asBoolean(false);
        boolean underline = el.path("underline").asBoolean(false);
        String textAlign = mapAlign(el.path("textAlign").asText("left"));
        String color = el.path("color").asText("#000000");
        float marginTop = (float) el.path("marginTop").asDouble(0);
        float marginBottom = (float) el.path("marginBottom").asDouble(4);

        // Build style attributes
        StringBuilder styleAttrs = new StringBuilder();
        styleAttrs.append(" font-size=\"").append(fontSize).append("pt\"");
        styleAttrs.append(" font-weight=\"").append("bold".equals(weight) || "semibold".equals(weight) ? "bold" : "normal").append("\"");
        if (italic) styleAttrs.append(" font-style=\"italic\"");
        if (underline) styleAttrs.append(" text-decoration=\"underline\"");
        styleAttrs.append(" text-align=\"").append(textAlign).append("\"");
        styleAttrs.append(" color=\"").append(color).append("\"");
        styleAttrs.append(" margin-top=\"").append(marginTop).append("pt\"");
        styleAttrs.append(" margin-bottom=\"").append(marginBottom).append("pt\"");
        if (!el.path("backgroundColor").isMissingNode() && !el.path("backgroundColor").isNull()) {
            styleAttrs.append(" background-color=\"").append(el.path("backgroundColor").asText("#ffffff")).append("\"");
        }
        if (!el.path("padding").isMissingNode()) {
            styleAttrs.append(" padding=\"").append((float) el.path("padding").asDouble(0)).append("pt\"");
        }

        if ("if".equals(mode)) {
            // IF mode: condition with true/false content
            JsonNode condition = el.path("condition");
            String dataPath = condition.path("dataPath").asText("");
            String operator = condition.path("operator").asText("equals");
            String value = condition.path("value").asText("");
            String trueContent = el.path("trueContent").asText("");
            String falseContent = el.path("falseContent").asText("");

            // Handle empty dataPath - default to always false
            if (dataPath.isBlank()) {
                sb.append(pad).append("<fo:block").append(styleAttrs).append(">\n");
                sb.append(pad).append("  ").append(resolveBindings(falseContent)).append("\n");
                sb.append(pad).append("</fo:block>\n");
                return;
            }

            String xpath = "/data/" + dataPath.replace(".", "/");
            String xslCondition = buildXslCondition(xpath, operator, value);

            sb.append(pad).append("<xsl:choose>\n");
            sb.append(pad).append("  <xsl:when test=\"").append(xslCondition).append("\">\n");
            sb.append(pad).append("    <fo:block").append(styleAttrs).append(">\n");
            sb.append(pad).append("      ").append(resolveBindings(trueContent)).append("\n");
            sb.append(pad).append("    </fo:block>\n");
            sb.append(pad).append("  </xsl:when>\n");
            sb.append(pad).append("  <xsl:otherwise>\n");
            sb.append(pad).append("    <fo:block").append(styleAttrs).append(">\n");
            sb.append(pad).append("      ").append(resolveBindings(falseContent)).append("\n");
            sb.append(pad).append("    </fo:block>\n");
            sb.append(pad).append("  </xsl:otherwise>\n");
            sb.append(pad).append("</xsl:choose>\n");
        } else {
            // SWITCH mode: multiple cases based on data value
            String switchDataPath = el.path("switchDataPath").asText("");
            JsonNode cases = el.path("cases");
            String defaultContent = el.path("defaultContent").asText("");

            // Handle empty switchDataPath - default to showing default content
            if (switchDataPath.isBlank()) {
                sb.append(pad).append("<fo:block").append(styleAttrs).append(">\n");
                sb.append(pad).append("  ").append(resolveBindings(defaultContent)).append("\n");
                sb.append(pad).append("</fo:block>\n");
                return;
            }

            String xpath = "/data/" + switchDataPath.replace(".", "/");

            sb.append(pad).append("<xsl:choose>\n");
            for (JsonNode caseNode : cases) {
                String caseValue = caseNode.path("value").asText("");
                String caseContent = caseNode.path("content").asText("");
                sb.append(pad).append("  <xsl:when test=\"").append(xpath).append(" = '")
                  .append(XmlHelper.escape(caseValue)).append("'\">\n");
                sb.append(pad).append("    <fo:block").append(styleAttrs).append(">\n");
                sb.append(pad).append("      ").append(resolveBindings(caseContent)).append("\n");
                sb.append(pad).append("    </fo:block>\n");
                sb.append(pad).append("  </xsl:when>\n");
            }
            sb.append(pad).append("  <xsl:otherwise>\n");
            sb.append(pad).append("    <fo:block").append(styleAttrs).append(">\n");
            sb.append(pad).append("      ").append(resolveBindings(defaultContent)).append("\n");
            sb.append(pad).append("    </fo:block>\n");
            sb.append(pad).append("  </xsl:otherwise>\n");
            sb.append(pad).append("</xsl:choose>\n");
        }
    }

    private String buildXslCondition(String xpath, String operator, String value) {
        String escapedValue = XmlHelper.escape(value);
        return switch (operator) {
            case "equals"              -> xpath + " = '" + escapedValue + "'";
            case "notEquals"           -> xpath + " != '" + escapedValue + "'";
            case "contains"            -> "contains(" + xpath + ", '" + escapedValue + "')";
            case "notContains"         -> "not(contains(" + xpath + ", '" + escapedValue + "'))";
            case "greaterThan"         -> xpath + " > " + escapedValue;
            case "lessThan"            -> xpath + " < " + escapedValue;
            case "greaterThanOrEqual"  -> xpath + " >= " + escapedValue;
            case "lessThanOrEqual"     -> xpath + " <= " + escapedValue;
            case "isEmpty"             -> "normalize-space(" + xpath + ") = ''";
            case "isNotEmpty"          -> "normalize-space(" + xpath + ") != ''";
            default                    -> xpath + " = '" + escapedValue + "'";
        };
    }

    private void appendTable(StringBuilder sb, JsonNode el, int depth) {
        String pad       = "  ".repeat(depth);
        JsonNode columns = el.path("columns");
        JsonNode styles  = el.path("styles");
        JsonNode groupBy = el.path("groupBy");
        JsonNode mergedCells = el.path("mergedCells");
        int colCount     = columns.size();

        double[] rawWidths = new double[colCount];
        double totalWidth = 0;
        for (int i = 0; i < colCount; i++) {
            rawWidths[i] = columns.get(i).path("width").asDouble(1);
            totalWidth  += rawWidths[i];
        }

        String headerBg    = styles.path("headerBg").asText("#2563EB");
        String headerColor = styles.path("headerColor").asText("#FFFFFF");
        String rowBg       = styles.path("rowBg").asText("#FFFFFF");
        String altRowBg    = styles.path("altRowBg").asText("#F9FAFB");
        String rowColor    = styles.path("rowColor").asText("#374151");
        String borderColor = styles.path("borderColor").asText("#E5E7EB");
        boolean showBorder = styles.path("showBorder").asBoolean(true);
        boolean showAlt    = styles.path("showAlternateRows").asBoolean(true);
        float padH         = (float) styles.path("cellPaddingH").asDouble(8);
        float padV         = (float) styles.path("cellPaddingV").asDouble(6);
        float hFontSize    = (float) styles.path("headerFontSize").asDouble(10);
        float rFontSize    = (float) styles.path("rowFontSize").asDouble(10);
        String border      = showBorder ? "0.5pt solid " + borderColor : "none";

        // GROUP BY settings
        boolean groupByEnabled = groupBy.path("enabled").asBoolean(false);
        String groupByColumn   = XmlHelper.sanitizeTag(groupBy.path("columnKey").asText(""));
        boolean showGroupHeader = groupBy.path("showGroupHeader").asBoolean(true);
        boolean showGroupSubtotals = groupBy.path("showGroupSubtotals").asBoolean(true);
        String groupHeaderBg   = groupBy.path("groupHeaderBg").asText("#E5E7EB");
        String groupHeaderColor = groupBy.path("groupHeaderColor").asText("#1F2937");

        String dataSource = el.path("dataSource").asText("items");
        String xpathBase  = "/data/" + dataSource.replace(".", "/") + "/item";

        sb.append(pad).append("<fo:table table-layout=\"fixed\" width=\"100%\"");
        sb.append(" margin-top=\"").append((float) el.path("marginTop").asDouble(0)).append("pt\"");
        sb.append(" margin-bottom=\"").append((float) el.path("marginBottom").asDouble(8)).append("pt\">\n");

        for (int i = 0; i < colCount; i++) {
            double pct = totalWidth > 0 ? (rawWidths[i] / totalWidth) * 100 : (100.0 / colCount);
            sb.append(pad).append("  <fo:table-column column-width=\"")
              .append(String.format("%.2f", pct)).append("%\"/>\n");
        }

        // Sorting settings
        String sortBy = el.path("sortBy").asText("");
        String sortDirection = el.path("sortDirection").asText("asc");

        JsonNode titleRow = el.path("titleRow");
        appendTableHeader(sb, pad, columns, headerBg, headerColor, border, padH, padV, hFontSize, mergedCells, colCount, titleRow);

        if (groupByEnabled && !groupByColumn.isEmpty()) {
            appendTableBodyWithGroupBy(sb, pad, columns, xpathBase, rowColor, border, padH, padV, rFontSize,
                    rowBg, altRowBg, showAlt, groupByColumn, showGroupHeader, showGroupSubtotals,
                    groupHeaderBg, groupHeaderColor, colCount, sortBy, sortDirection);
        } else {
            appendTableBody(sb, pad, columns, xpathBase, rowColor, border, padH, padV, rFontSize, rowBg, altRowBg, showAlt, sortBy, sortDirection);
        }

        if (el.path("showTotalsRow").asBoolean(false)) {
            appendTableTotalsRow(sb, pad, el, columns, xpathBase, rowBg, rowColor, border, padH, padV, rFontSize, colCount, mergedCells);
        }

        sb.append(pad).append("  </fo:table-body>\n");
        sb.append(pad).append("</fo:table>\n");
    }

    private void appendTableHeader(StringBuilder sb, String pad, JsonNode columns,
            String headerBg, String headerColor, String border, float padH, float padV, float hFontSize,
            JsonNode mergedCells, int colCount, JsonNode titleRow) {
        sb.append(pad).append("  <fo:table-header>\n");

        // Title Row (merged super header before column headers)
        if (titleRow != null && !titleRow.isMissingNode() && titleRow.path("enabled").asBoolean(false)) {
            String titleContent = titleRow.path("content").asText("Table Title");
            String titleBg = titleRow.path("backgroundColor").asText("#1E40AF");
            String titleColor = titleRow.path("textColor").asText("#FFFFFF");
            float titleFontSize = (float) titleRow.path("fontSize").asDouble(12);
            String titleWeight = titleRow.path("fontWeight").asText("bold");
            String titleAlign = mapAlign(titleRow.path("textAlign").asText("center"));
            boolean isBold = "bold".equals(titleWeight) || "semibold".equals(titleWeight);

            sb.append(pad).append("    <fo:table-row>\n");
            sb.append(pad).append("      <fo:table-cell number-columns-spanned=\"").append(colCount).append("\"");
            sb.append(" background-color=\"").append(titleBg).append("\"");
            appendCellPadding(sb, padH, padV);
            sb.append(" border=\"").append(border).append("\">\n");
            sb.append(pad).append("        <fo:block font-size=\"").append(titleFontSize).append("pt\"");
            sb.append(" font-weight=\"").append(isBold ? "bold" : "normal").append("\"");
            sb.append(" color=\"").append(titleColor).append("\"");
            sb.append(" text-align=\"").append(titleAlign).append("\">");
            sb.append(resolveBindings(titleContent));
            sb.append("</fo:block>\n");
            sb.append(pad).append("      </fo:table-cell>\n");
            sb.append(pad).append("    </fo:table-row>\n");
        }

        // Column headers row
        sb.append(pad).append("    <fo:table-row>\n");

        int colIdx = 0;
        for (JsonNode col : columns) {
            // Check if this cell is covered by a previous merge
            if (isCellCoveredByMerge(mergedCells, -1, colIdx)) {
                colIdx++;
                continue;
            }

            // Check if this cell starts a merge
            JsonNode mergeInfo = getMergeInfo(mergedCells, -1, colIdx);
            int colSpan = mergeInfo != null ? mergeInfo.path("colSpan").asInt(1) : 1;
            String content = mergeInfo != null && !mergeInfo.path("content").isMissingNode()
                    ? XmlHelper.escape(mergeInfo.path("content").asText())
                    : XmlHelper.escape(col.path("label").asText());
            String align = mergeInfo != null && !mergeInfo.path("align").isMissingNode()
                    ? mapAlign(mergeInfo.path("align").asText("left"))
                    : mapAlign(col.path("align").asText("left"));

            sb.append(pad).append("      <fo:table-cell background-color=\"").append(headerBg).append("\"");
            if (colSpan > 1) {
                sb.append(" number-columns-spanned=\"").append(colSpan).append("\"");
            }
            appendCellPadding(sb, padH, padV);
            sb.append(" border=\"").append(border).append("\">\n");
            sb.append(pad).append("        <fo:block font-size=\"").append(hFontSize).append("pt\"");
            sb.append(" font-weight=\"bold\" color=\"").append(headerColor).append("\"");
            sb.append(" text-align=\"").append(align).append("\">");
            sb.append(content);
            sb.append("</fo:block>\n");
            sb.append(pad).append("      </fo:table-cell>\n");
            colIdx++;
        }
        sb.append(pad).append("    </fo:table-row>\n");
        sb.append(pad).append("  </fo:table-header>\n");
    }

    // Helper to check if a cell is covered by a merge (not the starting cell)
    private boolean isCellCoveredByMerge(JsonNode mergedCells, int rowIdx, int colIdx) {
        if (mergedCells == null || mergedCells.isMissingNode() || !mergedCells.isArray()) return false;
        for (JsonNode mc : mergedCells) {
            int mcRow = mc.path("rowIndex").asInt(0);
            int mcCol = mc.path("colIndex").asInt(0);
            int mcSpan = mc.path("colSpan").asInt(1);
            if (mcRow == rowIdx && colIdx > mcCol && colIdx < mcCol + mcSpan) {
                return true;
            }
        }
        return false;
    }

    // Helper to get merge info for a specific cell
    private JsonNode getMergeInfo(JsonNode mergedCells, int rowIdx, int colIdx) {
        if (mergedCells == null || mergedCells.isMissingNode() || !mergedCells.isArray()) return null;
        for (JsonNode mc : mergedCells) {
            if (mc.path("rowIndex").asInt(0) == rowIdx && mc.path("colIndex").asInt(0) == colIdx) {
                return mc;
            }
        }
        return null;
    }

    private void appendTableBody(StringBuilder sb, String pad, JsonNode columns, String xpathBase,
            String rowColor, String border, float padH, float padV, float rFontSize,
            String rowBg, String altRowBg, boolean showAlt, String sortBy, String sortDirection) {
        int colCount = columns.size();
        sb.append(pad).append("  <fo:table-body>\n");

        // Check if data exists - add fallback empty row if no data (required by FOP)
        sb.append(pad).append("    <xsl:choose>\n");
        sb.append(pad).append("      <xsl:when test=\"count(").append(xpathBase).append(") = 0\">\n");
        sb.append(pad).append("        <fo:table-row>\n");
        sb.append(pad).append("          <fo:table-cell number-columns-spanned=\"").append(colCount).append("\"");
        appendCellPadding(sb, padH, padV);
        sb.append(" border=\"").append(border).append("\">\n");
        sb.append(pad).append("            <fo:block font-size=\"").append(rFontSize).append("pt\"");
        sb.append(" color=\"#9CA3AF\" text-align=\"center\">No data available</fo:block>\n");
        sb.append(pad).append("          </fo:table-cell>\n");
        sb.append(pad).append("        </fo:table-row>\n");
        sb.append(pad).append("      </xsl:when>\n");
        sb.append(pad).append("      <xsl:otherwise>\n");

        sb.append(pad).append("        <xsl:for-each select=\"").append(xpathBase).append("\">\n");

        // Add sorting if configured
        if (sortBy != null && !sortBy.isEmpty()) {
            String sanitizedSortBy = XmlHelper.sanitizeTag(sortBy);
            String order = "desc".equalsIgnoreCase(sortDirection) ? "descending" : "ascending";
            // Determine data type - check if the column is numeric
            String dataType = "text";
            for (JsonNode col : columns) {
                if (col.path("dataKey").asText().equals(sortBy)) {
                    String format = col.path("format").asText("none");
                    if ("currency".equals(format) || "decimal".equals(format) || "integer".equals(format) || "percent".equals(format)) {
                        dataType = "number";
                    }
                    break;
                }
            }
            sb.append(pad).append("          <xsl:sort select=\"").append(sanitizedSortBy).append("\"")
              .append(" order=\"").append(order).append("\"")
              .append(" data-type=\"").append(dataType).append("\"/>\n");
        }

        sb.append(pad).append("            <xsl:variable name=\"rowBg\">\n");
        sb.append(pad).append("              <xsl:choose>\n");
        if (showAlt) {
            sb.append(pad).append("                <xsl:when test=\"position() mod 2 = 0\">").append(altRowBg).append("</xsl:when>\n");
        }
        sb.append(pad).append("                <xsl:otherwise>").append(rowBg).append("</xsl:otherwise>\n");
        sb.append(pad).append("              </xsl:choose>\n");
        sb.append(pad).append("            </xsl:variable>\n");

        sb.append(pad).append("            <fo:table-row>\n");
        for (JsonNode col : columns) {
            String dataKey  = XmlHelper.sanitizeTag(col.path("dataKey").asText());
            String format   = col.path("format").asText("none");
            String symbol   = col.path("currencySymbol").asText("$");

            sb.append(pad).append("              <fo:table-cell background-color=\"{$rowBg}\"");
            appendCellPadding(sb, padH, padV);
            sb.append(" border=\"").append(border).append("\">\n");
            sb.append(pad).append("                <fo:block font-size=\"").append(rFontSize).append("pt\"");
            sb.append(" color=\"").append(rowColor).append("\"");
            sb.append(" text-align=\"").append(mapAlign(col.path("align").asText("left"))).append("\">");
            appendFormattedValue(sb, dataKey, format, symbol);
            sb.append("</fo:block>\n");
            sb.append(pad).append("              </fo:table-cell>\n");
        }
        sb.append(pad).append("            </fo:table-row>\n");
        sb.append(pad).append("        </xsl:for-each>\n");
        sb.append(pad).append("      </xsl:otherwise>\n");
        sb.append(pad).append("    </xsl:choose>\n");
    }

    /**
     * Appends table body with GROUP BY functionality using XSLT Muenchian grouping.
     */
    private void appendTableBodyWithGroupBy(StringBuilder sb, String pad, JsonNode columns, String xpathBase,
            String rowColor, String border, float padH, float padV, float rFontSize,
            String rowBg, String altRowBg, boolean showAlt, String groupByColumn,
            boolean showGroupHeader, boolean showGroupSubtotals,
            String groupHeaderBg, String groupHeaderColor, int colCount,
            String sortBy, String sortDirection) {

        sb.append(pad).append("  <fo:table-body>\n");

        // Check if data exists - add fallback empty row if no data (required by FOP)
        sb.append(pad).append("    <xsl:choose>\n");
        sb.append(pad).append("      <xsl:when test=\"count(").append(xpathBase).append(") = 0\">\n");
        sb.append(pad).append("        <fo:table-row>\n");
        sb.append(pad).append("          <fo:table-cell number-columns-spanned=\"").append(colCount).append("\"");
        appendCellPadding(sb, padH, padV);
        sb.append(" border=\"none\">\n");
        sb.append(pad).append("            <fo:block font-size=\"").append(rFontSize).append("pt\"");
        sb.append(" color=\"#9CA3AF\" text-align=\"center\">No data available</fo:block>\n");
        sb.append(pad).append("          </fo:table-cell>\n");
        sb.append(pad).append("        </fo:table-row>\n");
        sb.append(pad).append("      </xsl:when>\n");
        sb.append(pad).append("      <xsl:otherwise>\n");

        // Use XSLT for-each with grouping (Muenchian method approximation for XSLT 1.0)
        // We iterate through items and check if it's the first occurrence of the group
        sb.append(pad).append("        <xsl:for-each select=\"").append(xpathBase).append("\">\n");

        // Add sorting if configured (sort by group column first, then by sortBy)
        // First sort by group column to ensure groups are together
        sb.append(pad).append("      <xsl:sort select=\"").append(groupByColumn).append("\" order=\"ascending\"/>\n");
        if (sortBy != null && !sortBy.isEmpty() && !sortBy.equals(groupByColumn)) {
            String sanitizedSortBy = XmlHelper.sanitizeTag(sortBy);
            String order = "desc".equalsIgnoreCase(sortDirection) ? "descending" : "ascending";
            String dataType = "text";
            for (JsonNode col : columns) {
                if (col.path("dataKey").asText().equals(sortBy)) {
                    String format = col.path("format").asText("none");
                    if ("currency".equals(format) || "decimal".equals(format) || "integer".equals(format) || "percent".equals(format)) {
                        dataType = "number";
                    }
                    break;
                }
            }
            sb.append(pad).append("      <xsl:sort select=\"").append(sanitizedSortBy).append("\"")
              .append(" order=\"").append(order).append("\"")
              .append(" data-type=\"").append(dataType).append("\"/>\n");
        }

        sb.append(pad).append("      <xsl:variable name=\"currentGroup\" select=\"").append(groupByColumn).append("\"/>\n");
        // Use generate-id() to detect first/last in group - works correctly with sorted order
        // (preceding-sibling/following-sibling use document order, not sorted order)
        sb.append(pad).append("      <xsl:variable name=\"isFirstInGroup\" select=\"generate-id(.) = generate-id((../item[")
          .append(groupByColumn).append(" = current()/").append(groupByColumn).append("])[1])\"/>\n");

        // Group header row (shown for first item in each group)
        if (showGroupHeader) {
            sb.append(pad).append("      <xsl:if test=\"$isFirstInGroup\">\n");
            sb.append(pad).append("        <fo:table-row background-color=\"").append(groupHeaderBg).append("\">\n");
            sb.append(pad).append("          <fo:table-cell number-columns-spanned=\"").append(colCount).append("\"");
            appendCellPadding(sb, padH, padV);
            sb.append(" border=\"").append(border).append("\">\n");
            sb.append(pad).append("            <fo:block font-size=\"").append(rFontSize).append("pt\"");
            sb.append(" font-weight=\"bold\" color=\"").append(groupHeaderColor).append("\">");
            sb.append("<xsl:value-of select=\"").append(groupByColumn).append("\"/>");
            sb.append("</fo:block>\n");
            sb.append(pad).append("          </fo:table-cell>\n");
            sb.append(pad).append("        </fo:table-row>\n");
            sb.append(pad).append("      </xsl:if>\n");
        }

        // Data row
        sb.append(pad).append("      <xsl:variable name=\"rowBg\">\n");
        sb.append(pad).append("        <xsl:choose>\n");
        if (showAlt) {
            sb.append(pad).append("          <xsl:when test=\"position() mod 2 = 0\">").append(altRowBg).append("</xsl:when>\n");
        }
        sb.append(pad).append("          <xsl:otherwise>").append(rowBg).append("</xsl:otherwise>\n");
        sb.append(pad).append("        </xsl:choose>\n");
        sb.append(pad).append("      </xsl:variable>\n");

        sb.append(pad).append("      <fo:table-row background-color=\"{$rowBg}\">\n");
        for (JsonNode col : columns) {
            String dataKey = XmlHelper.sanitizeTag(col.path("dataKey").asText());
            String format  = col.path("format").asText("none");
            String symbol  = col.path("currencySymbol").asText("$");

            sb.append(pad).append("        <fo:table-cell");
            appendCellPadding(sb, padH, padV);
            sb.append(" border=\"").append(border).append("\">\n");
            sb.append(pad).append("          <fo:block font-size=\"").append(rFontSize).append("pt\"");
            sb.append(" color=\"").append(rowColor).append("\"");
            sb.append(" text-align=\"").append(mapAlign(col.path("align").asText("left"))).append("\">");
            appendFormattedValue(sb, dataKey, format, symbol);
            sb.append("</fo:block>\n");
            sb.append(pad).append("        </fo:table-cell>\n");
        }
        sb.append(pad).append("      </fo:table-row>\n");

        // Group subtotals row (shown for last item in each group)
        if (showGroupSubtotals) {
            // Use generate-id() to detect last in group - works correctly with sorted order
            sb.append(pad).append("      <xsl:variable name=\"isLastInGroup\" select=\"generate-id(.) = generate-id((../item[")
              .append(groupByColumn).append(" = current()/").append(groupByColumn).append("])[last()])\"/>\n");
            sb.append(pad).append("      <xsl:if test=\"$isLastInGroup\">\n");
            sb.append(pad).append("        <fo:table-row background-color=\"").append(rowBg).append("\" font-style=\"italic\">\n");

            int colIdx = 0;
            for (JsonNode col : columns) {
                String dataKey = XmlHelper.sanitizeTag(col.path("dataKey").asText());
                String format  = col.path("format").asText("none");
                String symbol  = col.path("currencySymbol").asText("$");
                String summary = col.path("summary").asText("none");
                // showInSubtotal defaults to true if not specified
                boolean showInSubtotal = col.path("showInSubtotal").isMissingNode() || col.path("showInSubtotal").asBoolean(true);

                sb.append(pad).append("          <fo:table-cell");
                appendCellPadding(sb, padH, padV);
                sb.append(" border=\"").append(border).append("\">\n");
                sb.append(pad).append("            <fo:block font-size=\"").append(rFontSize).append("pt\"");
                sb.append(" font-weight=\"bold\" color=\"").append(rowColor).append("\"");
                sb.append(" text-align=\"").append(mapAlign(col.path("align").asText("left"))).append("\">");

                // Determine effective summary: use explicit setting, or auto-sum for numeric columns
                // Only show if showInSubtotal is true (or not set)
                boolean isNumericFormat = "currency".equals(format) || "decimal".equals(format) || "integer".equals(format);
                String effectiveSummary = showInSubtotal
                    ? (!"none".equals(summary) ? summary : (isNumericFormat ? "sum" : "none"))
                    : "none";

                if (colIdx == 0) {
                    sb.append("Subtotal");
                } else if ("sum".equals(effectiveSummary)) {
                    String groupXpath = xpathBase + "[" + groupByColumn + " = current()/" + groupByColumn + "]/" + dataKey;
                    if ("currency".equals(format)) {
                        sb.append(XmlHelper.escape(symbol));
                        sb.append("<xsl:value-of select=\"format-number(sum(").append(groupXpath).append("),'#,##0.00')\"/>");
                    } else if ("decimal".equals(format)) {
                        sb.append("<xsl:value-of select=\"format-number(sum(").append(groupXpath).append("),'#,##0.00')\"/>");
                    } else {
                        sb.append("<xsl:value-of select=\"sum(").append(groupXpath).append(")\"/>");
                    }
                } else if ("count".equals(effectiveSummary)) {
                    String groupXpath = xpathBase + "[" + groupByColumn + " = current()/" + groupByColumn + "]";
                    sb.append("<xsl:value-of select=\"count(").append(groupXpath).append(")\"/>");
                } else if ("average".equals(effectiveSummary)) {
                    String groupXpath = xpathBase + "[" + groupByColumn + " = current()/" + groupByColumn + "]/" + dataKey;
                    String countXpath = xpathBase + "[" + groupByColumn + " = current()/" + groupByColumn + "]";
                    if ("currency".equals(format) || "decimal".equals(format)) {
                        sb.append("<xsl:value-of select=\"format-number(sum(").append(groupXpath)
                          .append(") div count(").append(countXpath).append("),'#,##0.00')\"/>");
                    } else {
                        sb.append("<xsl:value-of select=\"sum(").append(groupXpath)
                          .append(") div count(").append(countXpath).append(")\"/>");
                    }
                }

                sb.append("</fo:block>\n");
                sb.append(pad).append("          </fo:table-cell>\n");
                colIdx++;
            }

            sb.append(pad).append("        </fo:table-row>\n");
            sb.append(pad).append("      </xsl:if>\n");
        }

        sb.append(pad).append("        </xsl:for-each>\n");
        sb.append(pad).append("      </xsl:otherwise>\n");
        sb.append(pad).append("    </xsl:choose>\n");
    }

    private void appendTableTotalsRow(StringBuilder sb, String pad, JsonNode el, JsonNode columns,
            String xpathBase, String rowBg, String rowColor, String border,
            float padH, float padV, float fontSize, int colCount, JsonNode mergedCells) {
        String totalsCol   = XmlHelper.sanitizeTag(el.path("totalsColumn").asText("amount"));
        String totalsLabel = XmlHelper.escape(el.path("totalsLabel").asText("Total"));

        String totFormat = "currency", totSymbol = "$";
        for (JsonNode col : columns) {
            if (col.path("dataKey").asText().equals(el.path("totalsColumn").asText("amount"))) {
                totFormat = col.path("format").asText("currency");
                totSymbol = col.path("currencySymbol").asText("$");
                break;
            }
        }

        sb.append(pad).append("    <fo:table-row background-color=\"").append(rowBg).append("\">\n");

        int colIdx = 0;
        for (JsonNode col : columns) {
            // Check if this cell is covered by a merge (-2 = totals row)
            if (isCellCoveredByMerge(mergedCells, -2, colIdx)) {
                colIdx++;
                continue;
            }

            // Check if this cell starts a merge
            JsonNode mergeInfo = getMergeInfo(mergedCells, -2, colIdx);
            int colSpan = mergeInfo != null ? mergeInfo.path("colSpan").asInt(1) : 1;
            String align = mergeInfo != null && !mergeInfo.path("align").isMissingNode()
                    ? mapAlign(mergeInfo.path("align").asText("left"))
                    : mapAlign(col.path("align").asText("left"));
            boolean hasCustomContent = mergeInfo != null && !mergeInfo.path("content").isMissingNode();

            sb.append(pad).append("      <fo:table-cell");
            if (colSpan > 1) {
                sb.append(" number-columns-spanned=\"").append(colSpan).append("\"");
            }
            appendCellPadding(sb, padH, padV);
            sb.append(" border=\"").append(border).append("\">\n");
            sb.append(pad).append("        <fo:block font-size=\"").append(fontSize).append("pt\"");
            sb.append(" font-weight=\"bold\" color=\"").append(rowColor).append("\"");
            sb.append(" text-align=\"").append(align).append("\">");

            if (hasCustomContent) {
                sb.append(XmlHelper.escape(mergeInfo.path("content").asText()));
            } else if (colIdx == 0) {
                sb.append(totalsLabel);
            } else {
                // Check column summary for ALL columns
                String summary = col.path("summary").asText("none");
                String dataKey = XmlHelper.sanitizeTag(col.path("dataKey").asText());
                String format  = col.path("format").asText("none");
                String symbol  = col.path("currencySymbol").asText("$");
                // showInTotals defaults to true if not specified
                boolean showInTotals = col.path("showInTotals").isMissingNode() || col.path("showInTotals").asBoolean(true);

                // Auto-sum numeric columns if no explicit summary set
                // Only show if showInTotals is true (or not set)
                boolean isNumericFormat = "currency".equals(format) || "decimal".equals(format) || "integer".equals(format);
                String effectiveSummary = showInTotals
                    ? (!"none".equals(summary) ? summary : (isNumericFormat ? "sum" : "none"))
                    : "none";

                if ("sum".equals(effectiveSummary)) {
                    if ("currency".equals(format)) sb.append(XmlHelper.escape(symbol));
                    if ("currency".equals(format) || "decimal".equals(format)) {
                        sb.append("<xsl:value-of select=\"format-number(sum(").append(xpathBase).append("/").append(dataKey).append("),'#,##0.00')\"/>");
                    } else {
                        sb.append("<xsl:value-of select=\"sum(").append(xpathBase).append("/").append(dataKey).append(")\"/>");
                    }
                } else if ("count".equals(effectiveSummary)) {
                    sb.append("<xsl:value-of select=\"count(").append(xpathBase).append(")\"/>");
                } else if ("average".equals(effectiveSummary)) {
                    if ("currency".equals(format) || "decimal".equals(format)) {
                        if ("currency".equals(format)) sb.append(XmlHelper.escape(symbol));
                        sb.append("<xsl:value-of select=\"format-number(sum(").append(xpathBase).append("/").append(dataKey)
                          .append(") div count(").append(xpathBase).append("),'#,##0.00')\"/>");
                    } else {
                        sb.append("<xsl:value-of select=\"sum(").append(xpathBase).append("/").append(dataKey)
                          .append(") div count(").append(xpathBase).append(")\"/>");
                    }
                }
                // If no summary type and not numeric, cell remains empty
            }

            sb.append("</fo:block>\n");
            sb.append(pad).append("      </fo:table-cell>\n");
            colIdx++;
        }

        sb.append(pad).append("    </fo:table-row>\n");
    }

    private void appendImage(StringBuilder sb, JsonNode el, int depth) {
        String src = el.path("src").asText("");
        if (src.isBlank()) return;

        String pad = "  ".repeat(depth);
        sb.append(pad).append("<fo:block text-align=\"").append(mapAlign(el.path("alignment").asText("left"))).append("\"");
        sb.append(" margin-top=\"").append((float) el.path("marginTop").asDouble(0)).append("pt\"");
        sb.append(" margin-bottom=\"").append((float) el.path("marginBottom").asDouble(0)).append("pt\">\n");
        sb.append(pad).append("  <fo:external-graphic src=\"url('").append(XmlHelper.escape(src)).append("')\"");
        sb.append(" content-width=\"").append((float) el.path("width").asDouble(120)).append("pt\"");
        if (!el.path("height").isMissingNode() && !el.path("height").isNull()) {
            sb.append(" content-height=\"").append((float) el.path("height").asDouble(0)).append("pt\"");
        }
        sb.append(" scaling=\"uniform\"/>\n");
        sb.append(pad).append("</fo:block>\n");
    }

    private void appendDivider(StringBuilder sb, JsonNode el, int depth) {
        String pad = "  ".repeat(depth);
        sb.append(pad).append("<fo:block");
        sb.append(" margin-top=\"").append((float) el.path("marginTop").asDouble(8)).append("pt\"");
        sb.append(" margin-bottom=\"").append((float) el.path("marginBottom").asDouble(8)).append("pt\"");
        sb.append(" border-top=\"").append((float) el.path("thickness").asDouble(1)).append("pt solid ")
          .append(el.path("color").asText("#E5E7EB")).append("\"/>\n");
    }

    private void appendSpacer(StringBuilder sb, JsonNode el, int depth) {
        String pad = "  ".repeat(depth);
        sb.append(pad).append("<fo:block line-height=\"").append((float) el.path("height").asDouble(16)).append("pt\">&#160;</fo:block>\n");
    }

    private void appendTwoColumn(StringBuilder sb, JsonNode el, int depth) {
        String pad   = "  ".repeat(depth);
        double leftR  = el.path("leftRatio").asDouble(1);
        double rightR = el.path("rightRatio").asDouble(1);
        double total  = leftR + rightR;
        float halfGap = (float) el.path("gap").asDouble(16) / 2;

        sb.append(pad).append("<fo:table table-layout=\"fixed\" width=\"100%\"");
        sb.append(" margin-top=\"").append((float) el.path("marginTop").asDouble(0)).append("pt\"");
        sb.append(" margin-bottom=\"").append((float) el.path("marginBottom").asDouble(0)).append("pt\">\n");
        sb.append(pad).append("  <fo:table-column column-width=\"").append(String.format("%.2f", (leftR / total) * 100)).append("%\"/>\n");
        sb.append(pad).append("  <fo:table-column column-width=\"").append(String.format("%.2f", (rightR / total) * 100)).append("%\"/>\n");
        sb.append(pad).append("  <fo:table-body>\n");
        sb.append(pad).append("    <fo:table-row>\n");

        sb.append(pad).append("      <fo:table-cell border=\"none\" padding-right=\"").append(halfGap).append("pt\">\n");
        sb.append(pad).append("        <fo:block>\n");
        for (JsonNode child : el.path("leftElements")) appendElement(sb, child, depth + 4);
        sb.append(pad).append("        </fo:block>\n");
        sb.append(pad).append("      </fo:table-cell>\n");

        sb.append(pad).append("      <fo:table-cell border=\"none\" padding-left=\"").append(halfGap).append("pt\">\n");
        sb.append(pad).append("        <fo:block>\n");
        for (JsonNode child : el.path("rightElements")) appendElement(sb, child, depth + 4);
        sb.append(pad).append("        </fo:block>\n");
        sb.append(pad).append("      </fo:table-cell>\n");

        sb.append(pad).append("    </fo:table-row>\n");
        sb.append(pad).append("  </fo:table-body>\n");
        sb.append(pad).append("</fo:table>\n");
    }

    private void appendMultiColumn(StringBuilder sb, JsonNode el, int depth) {
        String pad = "  ".repeat(depth);
        JsonNode columns = el.path("columns");
        if (columns.isMissingNode() || !columns.isArray() || columns.size() == 0) {
            // No columns defined, render empty block to avoid validation error
            sb.append(pad).append("<fo:block/>\n");
            return;
        }

        // Calculate total width for proportional column sizing
        double totalWidth = 0;
        for (JsonNode col : columns) {
            totalWidth += col.path("width").asDouble(1);
        }

        float gap = (float) el.path("gap").asDouble(16);
        float halfGap = gap / 2;
        int colCount = columns.size();

        sb.append(pad).append("<fo:table table-layout=\"fixed\" width=\"100%\"");
        sb.append(" margin-top=\"").append((float) el.path("marginTop").asDouble(0)).append("pt\"");
        sb.append(" margin-bottom=\"").append((float) el.path("marginBottom").asDouble(0)).append("pt\">\n");

        // Define column widths
        for (JsonNode col : columns) {
            double width = col.path("width").asDouble(1);
            double pct = (width / totalWidth) * 100;
            sb.append(pad).append("  <fo:table-column column-width=\"")
              .append(String.format("%.2f", pct)).append("%\"/>\n");
        }

        sb.append(pad).append("  <fo:table-body>\n");
        sb.append(pad).append("    <fo:table-row>\n");

        int colIdx = 0;
        for (JsonNode col : columns) {
            sb.append(pad).append("      <fo:table-cell border=\"none\"");
            // Add padding for gaps between columns
            if (colIdx > 0) {
                sb.append(" padding-left=\"").append(halfGap).append("pt\"");
            }
            if (colIdx < colCount - 1) {
                sb.append(" padding-right=\"").append(halfGap).append("pt\"");
            }
            sb.append(">\n");
            sb.append(pad).append("        <fo:block>\n");

            // Render child elements
            JsonNode elements = col.path("elements");
            if (elements.isArray()) {
                for (JsonNode child : elements) {
                    appendElement(sb, child, depth + 4);
                }
            }

            sb.append(pad).append("        </fo:block>\n");
            sb.append(pad).append("      </fo:table-cell>\n");
            colIdx++;
        }

        sb.append(pad).append("    </fo:table-row>\n");
        sb.append(pad).append("  </fo:table-body>\n");
        sb.append(pad).append("</fo:table>\n");
    }

    String resolveBindings(String content) {
        if (content == null || content.isBlank()) return "";
        Matcher m = BINDING.matcher(content);
        StringBuilder sb = new StringBuilder();
        int last = 0;
        while (m.find()) {
            sb.append(XmlHelper.escape(content.substring(last, m.start())));
            sb.append("<xsl:value-of select=\"/data/").append(m.group(1).trim().replace(".", "/")).append("\"/>");
            last = m.end();
        }
        sb.append(XmlHelper.escape(content.substring(last)));
        return sb.toString();
    }

    private void appendFormattedValue(StringBuilder sb, String dataKey, String format, String symbol) {
        switch (format) {
            case "currency" -> sb.append(XmlHelper.escape(symbol))
                .append("<xsl:value-of select=\"format-number(").append(dataKey).append(",'#,##0.00')\"/>");
            case "decimal"  -> sb.append("<xsl:value-of select=\"format-number(").append(dataKey).append(",'#,##0.00')\"/>");
            case "integer"  -> sb.append("<xsl:value-of select=\"format-number(").append(dataKey).append(",'#,##0')\"/>");
            case "percent"  -> sb.append("<xsl:value-of select=\"concat(format-number(").append(dataKey).append(",'0.0'),'%')\"/>");
            default         -> sb.append("<xsl:value-of select=\"").append(dataKey).append("\"/>");
        }
    }

    private void appendCellPadding(StringBuilder sb, float padH, float padV) {
        sb.append(" padding-left=\"").append(padH).append("pt\"");
        sb.append(" padding-right=\"").append(padH).append("pt\"");
        sb.append(" padding-top=\"").append(padV).append("pt\"");
        sb.append(" padding-bottom=\"").append(padV).append("pt\"");
    }

    private String mapAlign(String align) {
        return switch (align) {
            case "center"  -> "center";
            case "right"   -> "right";
            case "justify" -> "justify";
            default        -> "left";
        };
    }
}