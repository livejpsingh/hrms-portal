package com.enterprise.hrms.onboardingdocs.controller;

import com.enterprise.hrms.onboardingdocs.entity.LegalDocument;
import com.enterprise.hrms.onboardingdocs.service.OnboardingDocsService;
import com.enterprise.hrms.onboardingdocs.service.OnboardingDocsService.DownloadedDocument;
import com.enterprise.hrms.onboardingdocs.service.OnboardingDocsService.GenerateDocsRequest;
import com.enterprise.hrms.onboardingdocs.service.OnboardingDocsService.GenerateDocsResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST controller for onboarding legal document generation, listing, and WORM-verified PDF download.
 */
@RestController
@RequestMapping("/api/v1")
public class OnboardingDocsController {

    private final OnboardingDocsService service;

    public OnboardingDocsController(OnboardingDocsService service) {
        this.service = service;
    }

    @PostMapping("/onboarding/documents/generate")
    public ResponseEntity<GenerateDocsResponse> generateDocuments(@Valid @RequestBody GenerateDocsRequest request) {
        return ResponseEntity.accepted().body(service.generateDocuments(request));
    }

    @GetMapping("/onboarding/documents")
    public ResponseEntity<List<LegalDocument>> listDocuments(
            @RequestParam(required = false) String applicationId) {
        if (applicationId != null && !applicationId.isBlank()) {
            return ResponseEntity.ok(service.getDocumentsByApplicationId(applicationId.trim()));
        }
        return ResponseEntity.ok(service.getAllDocuments());
    }

    @GetMapping("/onboarding/documents/{applicationId}")
    public ResponseEntity<List<LegalDocument>> getDocuments(@PathVariable String applicationId) {
        return ResponseEntity.ok(service.getDocumentsByApplicationId(applicationId));
    }

    @GetMapping("/documents/{docId}/download")
    public ResponseEntity<byte[]> downloadDocument(@PathVariable String docId) {
        DownloadedDocument doc = service.downloadDocument(docId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header("X-Content-Sha256", doc.sha256Checksum())
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + doc.filename() + "\"")
                .body(doc.content());
    }
}
