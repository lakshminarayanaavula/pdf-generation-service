package com.monetize.pdfgenapp.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Forwards all non-API, non-static routes to the React SPA index.html.
 * This allows React Router to handle client-side routing.
 */
@Controller
public class SpaController {

    @GetMapping(value = {"/", "/designer", "/designer/**"})
    public String forward() {
        return "forward:/index.html";
    }
}