package com.monetize.pdfgenapp.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Result of applying template to data")
public class TemplateApplyResponse {

    @Schema(description = "Template text with {{placeholders}} replaced by values")
    private String result;
}
