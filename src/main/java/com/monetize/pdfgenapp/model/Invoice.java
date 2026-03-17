package com.monetize.pdfgenapp.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class Invoice {

    @JsonAlias({"invoiceId"})
    private String id;

    @JsonAlias({"invoiceNo"})
    private String invoiceNumber;

    private String accountId;

    @JsonAlias({"date"})
    private String invoiceDate;

    @JsonAlias({"amount", "grossAmount"})
    private String totalAmount;

    private String status;

    @JsonAlias({"billItems"})
    private List<InvoiceItem> items;
}
