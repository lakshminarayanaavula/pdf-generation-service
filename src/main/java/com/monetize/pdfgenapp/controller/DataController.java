package com.monetize.pdfgenapp.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/data")
@Tag(name = "Import / Export", description = "Import JSON (paste/upload) for use in templates; export = use GET /api/records/{type}")
public class DataController {

    @Operation(
            summary = "Import JSON",
            description = "Accept JSON body (e.g. pasted or uploaded). Returns the same JSON for validation. " +
                    "Use the returned data in POST /api/templates/apply with the 'data' field instead of 'documentType'."
    )
    @PostMapping("/import")
    public ResponseEntity<Map<String, Object>> importJson(@RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(body);
    }
}
