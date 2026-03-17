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
public class Address {

    @JsonAlias({"address1", "Line1"})
    private String line1;

    @JsonAlias({"address2", "Line2"})
    private String line2;

    private String city;
    private String state;

    @JsonAlias({"zip", "ZipCode"})
    private String postalCode;

    @JsonAlias({"countryName"})
    private String country;
}
