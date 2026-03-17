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
          <fo:block font-size="24pt" font-weight="bold" color="#7C3AED" text-align="center">
            PAYMENT RECEIPT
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
          <!-- Receipt Details -->
          <fo:table table-layout="fixed" width="100%">
            <fo:table-column column-width="50%"/>
            <fo:table-column column-width="50%"/>
            <fo:table-body>
              <fo:table-row>
                <fo:table-cell>
                  <fo:block font-size="10pt" color="#374151">
                    <fo:block font-weight="bold">Receipt Number:</fo:block>
                    <fo:block><xsl:value-of select="/data/paymentReceipt/receiptNumber"/></fo:block>
                    <fo:block margin-top="3mm" font-weight="bold">Payment Date:</fo:block>
                    <fo:block><xsl:value-of select="/data/paymentReceipt/paymentDate"/></fo:block>
                    <fo:block margin-top="3mm" font-weight="bold">Invoice Reference:</fo:block>
                    <fo:block>Invoice ID: <xsl:value-of select="/data/paymentReceipt/invoiceId"/></fo:block>
                  </fo:block>
                </fo:table-cell>
                <fo:table-cell>
                  <fo:block font-size="10pt" color="#374151" text-align="right">
                    <fo:block font-weight="bold">Received By:</fo:block>
                    <fo:block><xsl:value-of select="/data/companyAddress/line1"/></fo:block>
                    <fo:block><xsl:value-of select="/data/companyAddress/line2"/></fo:block>
                    <fo:block><xsl:value-of select="/data/companyAddress/city"/>, <xsl:value-of select="/data/companyAddress/state"/> <xsl:value-of select="/data/companyAddress/postalCode"/></fo:block>
                    <fo:block><xsl:value-of select="/data/companyAddress/country"/></fo:block>
                  </fo:block>
                </fo:table-cell>
              </fo:table-row>
            </fo:table-body>
          </fo:table>

          <!-- Payer Info -->
          <fo:block margin-top="8mm" font-size="10pt" font-weight="bold" color="#374151">
            Received From:
          </fo:block>
          <fo:block font-size="10pt" color="#374151">
            <fo:block><xsl:value-of select="/data/billToAddress/line1"/></fo:block>
            <fo:block><xsl:value-of select="/data/billToAddress/line2"/></fo:block>
            <fo:block><xsl:value-of select="/data/billToAddress/city"/>, <xsl:value-of select="/data/billToAddress/state"/> <xsl:value-of select="/data/billToAddress/postalCode"/></fo:block>
            <fo:block><xsl:value-of select="/data/billToAddress/country"/></fo:block>
          </fo:block>

          <!-- Amount Paid -->
          <fo:block margin-top="15mm" padding="20pt" background-color="#7C3AED" color="#FFFFFF" text-align="center">
            <fo:block font-size="12pt">Amount Paid</fo:block>
            <fo:block font-size="28pt" font-weight="bold" margin-top="5pt">
              $<xsl:value-of select="format-number(/data/paymentReceipt/amount,'#,##0.00')"/>
            </fo:block>
          </fo:block>

          <!-- Payment Summary Box -->
          <fo:block margin-top="15mm" padding="15pt" background-color="#F3F4F6" border="1pt solid #E5E7EB">
            <fo:block font-size="14pt" font-weight="bold" color="#374151" text-align="center">
              Payment Summary
            </fo:block>
            <fo:block margin-top="10pt"/>
            <fo:table table-layout="fixed" width="100%">
              <fo:table-column column-width="50%"/>
              <fo:table-column column-width="50%"/>
              <fo:table-body>
                <fo:table-row>
                  <fo:table-cell padding="5pt">
                    <fo:block font-size="10pt" color="#374151">Receipt ID:</fo:block>
                  </fo:table-cell>
                  <fo:table-cell padding="5pt">
                    <fo:block font-size="10pt" color="#374151" text-align="right"><xsl:value-of select="/data/paymentReceipt/id"/></fo:block>
                  </fo:table-cell>
                </fo:table-row>
                <fo:table-row>
                  <fo:table-cell padding="5pt">
                    <fo:block font-size="10pt" color="#374151">Invoice ID:</fo:block>
                  </fo:table-cell>
                  <fo:table-cell padding="5pt">
                    <fo:block font-size="10pt" color="#374151" text-align="right"><xsl:value-of select="/data/paymentReceipt/invoiceId"/></fo:block>
                  </fo:table-cell>
                </fo:table-row>
                <fo:table-row>
                  <fo:table-cell padding="5pt">
                    <fo:block font-size="10pt" color="#374151">Payment Status:</fo:block>
                  </fo:table-cell>
                  <fo:table-cell padding="5pt">
                    <fo:block font-size="10pt" color="#059669" font-weight="bold" text-align="right">PAID</fo:block>
                  </fo:table-cell>
                </fo:table-row>
              </fo:table-body>
            </fo:table>
          </fo:block>

          <!-- Notes -->
          <xsl:if test="/data/receiptNotes and /data/receiptNotes != ''">
            <fo:block margin-top="10mm" font-size="10pt" font-weight="bold" color="#374151">Notes:</fo:block>
            <fo:block font-size="9pt" color="#6B7280" margin-top="2mm"><xsl:value-of select="/data/receiptNotes"/></fo:block>
          </xsl:if>

          <!-- Thank you message -->
          <fo:block margin-top="20mm" font-size="12pt" font-style="italic" color="#6B7280" text-align="center">
            Thank you for your payment!
          </fo:block>

          <fo:block id="last-page"/>
        </fo:flow>
      </fo:page-sequence>
    </fo:root>
  </xsl:template>
</xsl:stylesheet>