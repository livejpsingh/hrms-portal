package com.enterprise.hrms.bgv.entity;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class BgvEntitiesTest {

    @Test
    void bgvCaseShouldStoreFieldsAndInvokeHooks() {
        BgvCase bgvCase = new BgvCase();
        UUID id = UUID.randomUUID();
        Instant now = Instant.now();
        bgvCase.setId(id);
        bgvCase.setBgvCaseId("BGV-9001");
        bgvCase.setApplicationId("APP-2026-001");
        bgvCase.setVendorCode("AUTHBRIDGE");
        bgvCase.setOverallStatus("GREEN");
        bgvCase.setCompletedAt(now);

        bgvCase.onCreate();
        assertThat(bgvCase.getCreatedAt()).isNotNull();
        assertThat(bgvCase.getUpdatedAt()).isNotNull();

        bgvCase.onUpdate();
        assertThat(bgvCase.getId()).isEqualTo(id);
        assertThat(bgvCase.getBgvCaseId()).isEqualTo("BGV-9001");
        assertThat(bgvCase.getApplicationId()).isEqualTo("APP-2026-001");
        assertThat(bgvCase.getVendorCode()).isEqualTo("AUTHBRIDGE");
        assertThat(bgvCase.getOverallStatus()).isEqualTo("GREEN");
        assertThat(bgvCase.getCompletedAt()).isEqualTo(now);
    }

    @Test
    void bgvReportItemShouldStoreFieldsAndInvokeHook() {
        BgvReportItem item = new BgvReportItem();
        UUID id = UUID.randomUUID();
        item.setId(id);
        item.setBgvCaseId("BGV-9001");
        item.setCheckType("EDUCATION");
        item.setStatus("GREEN");
        item.setDocId("DOC-BGV-1");
        item.setSha256("e3b0c442");

        item.onTouch();
        assertThat(item.getId()).isEqualTo(id);
        assertThat(item.getBgvCaseId()).isEqualTo("BGV-9001");
        assertThat(item.getCheckType()).isEqualTo("EDUCATION");
        assertThat(item.getStatus()).isEqualTo("GREEN");
        assertThat(item.getDocId()).isEqualTo("DOC-BGV-1");
        assertThat(item.getSha256()).isEqualTo("e3b0c442");
        assertThat(item.getUpdatedAt()).isNotNull();
    }
}
