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
public class PaymentReceipt {

    private Long id;
    private String receiptNumber;
    private Long invoiceId;
    private BigDecimal amount;
    private LocalDate paymentDate;
}
