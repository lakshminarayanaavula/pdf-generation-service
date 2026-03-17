package com.monetize.pdfgenapp.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentReceiptDetails implements DocumentDetails {

    private Address billToAddress;
    private Address companyAddress;
    private PaymentReceipt paymentReceipt;
    private String receiptNotes;
}
