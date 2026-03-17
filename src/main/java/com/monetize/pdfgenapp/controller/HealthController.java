package com.monetize.pdfgenapp.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@Tag(name = "Health", description = "Health check endpoint")
public class HealthController {

    @Operation(summary = "Health check", description = "Returns application status")
    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "application", "pdf-gen-app");
    }
}
