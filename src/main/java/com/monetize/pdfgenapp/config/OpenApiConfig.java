package com.monetize.pdfgenapp.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI pdfGenAppOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("PDF Gen App API")
                        .description("API for PDF generation service. Retrieve document details by type (Invoice, Sales Order, Payment Receipt).")
                        .version("1.0")
                        .contact(new Contact()
                                .name("PDF Gen App")));
    }
}
