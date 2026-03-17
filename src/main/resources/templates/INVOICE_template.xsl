<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0"
    xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
    xmlns:fo="http://www.w3.org/1999/XSL/Format">

  <xsl:template match="/">
    <fo:root>
      <fo:layout-master-set>
        <fo:simple-page-master master-name="main"
            page-width="210mm" page-height="297mm"
            margin-top="15mm" margin-bottom="15mm"
            margin-left="15mm" margin-right="15mm">
          <fo:region-body margin-top="35mm" margin-bottom="25mm"/>
          <fo:region-before extent="35mm"/>
          <fo:region-after extent="25mm"/>
        </fo:simple-page-master>
      </fo:layout-master-set>

      <fo:page-sequence master-reference="main">
        <!-- Header -->
        <fo:static-content flow-name="xsl-region-before">
          <fo:block font-size="24pt" font-weight="bold" color="#2563EB" text-align="center">
            INVOICE
          </fo:block>
          <fo:block border-bottom="2pt solid #E5E7EB" margin-top="5mm"/>
        </fo:static-content>

        <!-- Footer -->
        <fo:static-content flow-name="xsl-region-after">
          <fo:block font-size="9pt" color="#9CA3AF" text-align="center">
            Page <fo:page-number/> of <fo:page-number-citation-last ref-id="last-page"/>
          </fo:block>
        </fo:static-content>

        <!-- Body -->
        <fo:flow flow-name="xsl-region-body">
          <!-- Invoice Details -->
          <fo:table table-layout="fixed" width="100%">
            <fo:table-column column-width="50%"/>
            <fo:table-column column-width="50%"/>
            <fo:table-body>
              <fo:table-row>
                <fo:table-cell>
                  <fo:block font-size="10pt" color="#374151">
                    <fo:block font-weight="bold">Invoice Number:</fo:block>
                    <fo:block><xsl:value-of select="/data/invoice/invoiceNumber"/></fo:block>
                    <fo:block margin-top="3mm" font-weight="bold">Invoice Date:</fo:block>
                    <fo:block><xsl:value-of select="/data/invoice/invoiceDate"/></fo:block>
                    <fo:block margin-top="3mm" font-weight="bold">Status:</fo:block>
                    <fo:block><xsl:value-of select="/data/invoice/status"/></fo:block>
                  </fo:block>
                </fo:table-cell>
                <fo:table-cell>
                  <fo:block font-size="10pt" color="#374151" text-align="right">
                    <fo:block font-weight="bold">From:</fo:block>
                    <fo:block><xsl:value-of select="/data/companyAddress/line1"/></fo:block>
                    <fo:block><xsl:value-of select="/data/companyAddress/line2"/></fo:block>
                    <fo:block><xsl:value-of select="/data/companyAddress/city"/>, <xsl:value-of select="/data/companyAddress/state"/> <xsl:value-of select="/data/companyAddress/postalCode"/></fo:block>
                    <fo:block><xsl:value-of select="/data/companyAddress/country"/></fo:block>
                  </fo:block>
                </fo:table-cell>
              </fo:table-row>
            </fo:table-body>
          </fo:table>

          <!-- Bill To -->
          <fo:block margin-top="8mm" font-size="10pt" font-weight="bold" color="#374151">
            Bill To:
          </fo:block>
          <fo:block font-size="10pt" color="#374151">
            <fo:block><xsl:value-of select="/data/billToAddress/line1"/></fo:block>
            <fo:block><xsl:value-of select="/data/billToAddress/line2"/></fo:block>
            <fo:block><xsl:value-of select="/data/billToAddress/city"/>, <xsl:value-of select="/data/billToAddress/state"/> <xsl:value-of select="/data/billToAddress/postalCode"/></fo:block>
            <fo:block><xsl:value-of select="/data/billToAddress/country"/></fo:block>
          </fo:block>

          <!-- Items Table -->
          <fo:block margin-top="8mm"/>
          <fo:table table-layout="fixed" width="100%">
            <fo:table-column column-width="8%"/>
            <fo:table-column column-width="42%"/>
            <fo:table-column column-width="12%"/>
            <fo:table-column column-width="18%"/>
            <fo:table-column column-width="20%"/>
            <fo:table-header>
              <fo:table-row background-color="#2563EB">
                <fo:table-cell padding="6pt" border="0.5pt solid #E5E7EB">
                  <fo:block font-size="9pt" font-weight="bold" color="#FFFFFF">#</fo:block>
                </fo:table-cell>
                <fo:table-cell padding="6pt" border="0.5pt solid #E5E7EB">
                  <fo:block font-size="9pt" font-weight="bold" color="#FFFFFF">Description</fo:block>
                </fo:table-cell>
                <fo:table-cell padding="6pt" border="0.5pt solid #E5E7EB">
                  <fo:block font-size="9pt" font-weight="bold" color="#FFFFFF" text-align="center">Qty</fo:block>
                </fo:table-cell>
                <fo:table-cell padding="6pt" border="0.5pt solid #E5E7EB">
                  <fo:block font-size="9pt" font-weight="bold" color="#FFFFFF" text-align="right">Unit Price</fo:block>
                </fo:table-cell>
                <fo:table-cell padding="6pt" border="0.5pt solid #E5E7EB">
                  <fo:block font-size="9pt" font-weight="bold" color="#FFFFFF" text-align="right">Amount</fo:block>
                </fo:table-cell>
              </fo:table-row>
            </fo:table-header>
            <fo:table-body>
              <xsl:for-each select="/data/invoice/items/item">
                <xsl:variable name="rowBg">
                  <xsl:choose>
                    <xsl:when test="position() mod 2 = 0">#F9FAFB</xsl:when>
                    <xsl:otherwise>#FFFFFF</xsl:otherwise>
                  </xsl:choose>
                </xsl:variable>
                <fo:table-row background-color="{$rowBg}">
                  <fo:table-cell padding="5pt" border="0.5pt solid #E5E7EB">
                    <fo:block font-size="8pt" color="#374151"><xsl:value-of select="id"/></fo:block>
                  </fo:table-cell>
                  <fo:table-cell padding="5pt" border="0.5pt solid #E5E7EB">
                    <fo:block font-size="8pt" color="#374151"><xsl:value-of select="description"/></fo:block>
                  </fo:table-cell>
                  <fo:table-cell padding="5pt" border="0.5pt solid #E5E7EB">
                    <fo:block font-size="8pt" color="#374151" text-align="center"><xsl:value-of select="quantity"/></fo:block>
                  </fo:table-cell>
                  <fo:table-cell padding="5pt" border="0.5pt solid #E5E7EB">
                    <fo:block font-size="8pt" color="#374151" text-align="right">$<xsl:value-of select="format-number(unitPrice,'#,##0.00')"/></fo:block>
                  </fo:table-cell>
                  <fo:table-cell padding="5pt" border="0.5pt solid #E5E7EB">
                    <fo:block font-size="8pt" color="#374151" text-align="right">$<xsl:value-of select="format-number(amount,'#,##0.00')"/></fo:block>
                  </fo:table-cell>
                </fo:table-row>
              </xsl:for-each>
              <!-- Total Row -->
              <fo:table-row background-color="#F3F4F6">
                <fo:table-cell number-columns-spanned="4" padding="8pt" border="0.5pt solid #E5E7EB">
                  <fo:block font-size="11pt" font-weight="bold" color="#374151" text-align="right">Total:</fo:block>
                </fo:table-cell>
                <fo:table-cell padding="8pt" border="0.5pt solid #E5E7EB">
                  <fo:block font-size="11pt" font-weight="bold" color="#2563EB" text-align="right">$<xsl:value-of select="format-number(/data/invoice/totalAmount,'#,##0.00')"/></fo:block>
                </fo:table-cell>
              </fo:table-row>
            </fo:table-body>
          </fo:table>

          <!-- Notes -->
          <xsl:if test="/data/invoiceNotes and /data/invoiceNotes != ''">
            <fo:block margin-top="10mm" font-size="10pt" font-weight="bold" color="#374151">Notes:</fo:block>
            <fo:block font-size="9pt" color="#6B7280" margin-top="2mm"><xsl:value-of select="/data/invoiceNotes"/></fo:block>
          </xsl:if>

          <fo:block id="last-page"/>
        </fo:flow>
      </fo:page-sequence>
    </fo:root>
  </xsl:template>
</xsl:stylesheet>