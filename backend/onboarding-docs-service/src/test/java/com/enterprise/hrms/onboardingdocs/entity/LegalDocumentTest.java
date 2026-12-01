package com.enterprise.hrms.onboardingdocs.entity;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class LegalDocumentTest {

    @Test
    void shouldStoreAllFieldsAndInvokeLifecycleHooks() {
        LegalDocument doc = new LegalDocument();
        UUID id = UUID.randomUUID();
        doc.setId(id);
        doc.setDocId("DOC-OFFER_LETTER-101");
        doc.setApplicationId("APP-2026-001");
        doc.setEmployeeId("EMP1001");
        doc.setDocType("OFFER_LETTER");
        doc.setTemplateVersion("v1.0");
        doc.setEsignStatus("INITIATED");
        doc.setWormLocked(true);
        doc.setMinioObjectKey("worm/APP-2026-001/DOC-OFFER_LETTER-101.pdf");
        doc.setSha256Checksum("e3b0c44298fc1c149afbf4c8996fb924");

        doc.onCreate();
        assertThat(doc.getCreatedAt()).isNotNull();
        assertThat(doc.getUpdatedAt()).isNotNull();

        doc.onUpdate();
        assertThat(doc.getId()).isEqualTo(id);
        assertThat(doc.getDocId()).isEqualTo("DOC-OFFER_LETTER-101");
        assertThat(doc.getApplicationId()).isEqualTo("APP-2026-001");
        assertThat(doc.getEmployeeId()).isEqualTo("EMP1001");
        assertThat(doc.getDocType()).isEqualTo("OFFER_LETTER");
        assertThat(doc.getTemplateVersion()).isEqualTo("v1.0");
        assertThat(doc.getEsignStatus()).isEqualTo("INITIATED");
        assertThat(doc.isWormLocked()).isTrue();
        assertThat(doc.getMinioObjectKey()).isEqualTo("worm/APP-2026-001/DOC-OFFER_LETTER-101.pdf");
        assertThat(doc.getSha256Checksum()).isEqualTo("e3b0c44298fc1c149afbf4c8996fb924");
    }
}
