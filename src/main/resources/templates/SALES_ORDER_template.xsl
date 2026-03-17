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
          <fo:block font-size="24pt" font-weight="bold" color="#059669" text-align="center">
            SALES ORDER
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
          <!-- Order Details -->
          <fo:table table-layout="fixed" width="100%">
            <fo:table-column column-width="50%"/>
            <fo:table-column column-width="50%"/>
            <fo:table-body>
              <fo:table-row>
                <fo:table-cell>
                  <fo:block font-size="10pt" color="#374151">
                    <fo:block font-weight="bold">Order Number:</fo:block>
                    <fo:block><xsl:value-of select="/data/salesOrder/orderNumber"/></fo:block>
                    <fo:block margin-top="3mm" font-weight="bold">Order Date:</fo:block>
                    <fo:block><xsl:value-of select="/data/salesOrder/orderDate"/></fo:block>
                    <fo:block margin-top="3mm" font-weight="bold">Status:</fo:block>
                    <fo:block><xsl:value-of select="/data/salesOrder/status"/></fo:block>
                  </fo:block>
                </fo:table-cell>
                <fo:table-cell>
                  <fo:block font-size="10pt" color="#374151" text-align="right">
                    <fo:block font-weight="bold">Seller:</fo:block>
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
            Customer:
          </fo:block>
          <fo:block font-size="10pt" color="#374151">
            <fo:block><xsl:value-of select="/data/billToAddress/line1"/></fo:block>
            <fo:block><xsl:value-of select="/data/billToAddress/line2"/></fo:block>
            <fo:block><xsl:value-of select="/data/billToAddress/city"/>, <xsl:value-of select="/data/billToAddress/state"/> <xsl:value-of select="/data/billToAddress/postalCode"/></fo:block>
            <fo:block><xsl:value-of select="/data/billToAddress/country"/></fo:block>
          </fo:block>

          <!-- Order Total -->
          <fo:block margin-top="10mm" padding="15pt" background-color="#059669" color="#FFFFFF" text-align="center">
            <fo:block font-size="12pt">Order Total</fo:block>
            <fo:block font-size="24pt" font-weight="bold" margin-top="5pt">
              $<xsl:value-of select="format-number(/data/salesOrder/totalAmount,'#,##0.00')"/>
            </fo:block>
          </fo:block>

          <!-- Terms and Conditions -->
          <xsl:if test="/data/termsAndConditions/item">
            <fo:block margin-top="10mm" font-size="11pt" font-weight="bold" color="#374151">
              Terms and Conditions:
            </fo:block>
            <fo:table table-layout="fixed" width="100%" margin-top="5mm">
              <fo:table-column column-width="25%"/>
              <fo:table-column column-width="75%"/>
              <fo:table-body>
                <xsl:for-each select="/data/termsAndConditions/item">
                  <xsl:variable name="rowBg">
                    <xsl:choose>
                      <xsl:when test="position() mod 2 = 0">#F9FAFB</xsl:when>
                      <xsl:otherwise>#FFFFFF</xsl:otherwise>
                    </xsl:choose>
                  </xsl:variable>
                  <fo:table-row background-color="{$rowBg}">
                    <fo:table-cell padding="6pt" border="0.5pt solid #E5E7EB">
                      <fo:block font-size="9pt" font-weight="bold" color="#374151"><xsl:value-of select="section"/></fo:block>
                    </fo:table-cell>
                    <fo:table-cell padding="6pt" border="0.5pt solid #E5E7EB">
                      <fo:block font-size="9pt" color="#6B7280"><xsl:value-of select="text"/></fo:block>
                    </fo:table-cell>
                  </fo:table-row>
                </xsl:for-each>
              </fo:table-body>
            </fo:table>
          </xsl:if>

          <!-- Notes -->
          <xsl:if test="/data/orderNotes and /data/orderNotes != ''">
            <fo:block margin-top="10mm" font-size="10pt" font-weight="bold" color="#374151">Notes:</fo:block>
            <fo:block font-size="9pt" color="#6B7280" margin-top="2mm"><xsl:value-of select="/data/orderNotes"/></fo:block>
          </xsl:if>

          <fo:block id="last-page"/>
        </fo:flow>
      </fo:page-sequence>
    </fo:root>
  </xsl:template>
</xsl:stylesheet>