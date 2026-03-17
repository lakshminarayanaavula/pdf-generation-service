package com.monetize.pdfgenapp.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SalesOrder {

    private Long id;
    private String orderNumber;
    private Long accountId;
    private LocalDate orderDate;
    private BigDecimal totalAmount;
    private String status;
}
