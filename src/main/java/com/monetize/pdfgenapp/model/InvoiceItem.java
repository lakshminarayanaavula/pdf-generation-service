package com.monetize.pdfgenapp.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class InvoiceItem {

    @JsonAlias({"billId"})
    private String id;

    private String description;
    private String quantity;
    private String unitPrice;
    private String amount;

    @JsonAlias({"grossAmount"})
    private String totalAmount;
}
