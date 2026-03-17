package com.monetize.pdfgenapp.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SalesOrderDetails implements DocumentDetails {

    private Address billToAddress;
    private Address companyAddress;
    private SalesOrder salesOrder;
    private String orderNotes;
    private List<Map<String, String>> termsAndConditions;
}
