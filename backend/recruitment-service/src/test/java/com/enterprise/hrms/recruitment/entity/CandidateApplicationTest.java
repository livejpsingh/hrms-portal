package com.enterprise.hrms.recruitment.entity;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class CandidateApplicationTest {

    @Test
    void shouldStoreFieldsAndInvokeLifecycleHooks() {
        CandidateApplication application = new CandidateApplication();
        UUID id = UUID.randomUUID();
        application.setId(id);
        application.setApplicationId("APP-2026-002");
        application.setRequisitionId("REQ-JD-002");
        application.setCandidateName("Meera Krishnan");
        application.setCandidateEmail("meera.krishnan@example.com");
        application.setPanNumber("ABCDE1234F");
        application.setExpYears(6);
        application.setSkillsCsv("Java,Angular");
        application.setEducation("B.Tech CS");
        application.setStatus("APPLIED");

        application.onCreate();
        assertThat(application.getCreatedAt()).isNotNull();
        assertThat(application.getUpdatedAt()).isNotNull();

        application.onUpdate();
        assertThat(application.getId()).isEqualTo(id);
        assertThat(application.getApplicationId()).isEqualTo("APP-2026-002");
        assertThat(application.getRequisitionId()).isEqualTo("REQ-JD-002");
        assertThat(application.getCandidateName()).isEqualTo("Meera Krishnan");
        assertThat(application.getCandidateEmail()).isEqualTo("meera.krishnan@example.com");
        assertThat(application.getPanNumber()).isEqualTo("ABCDE1234F");
        assertThat(application.getExpYears()).isEqualTo(6);
        assertThat(application.getSkillsCsv()).isEqualTo("Java,Angular");
        assertThat(application.getEducation()).isEqualTo("B.Tech CS");
        assertThat(application.getStatus()).isEqualTo("APPLIED");
    }
}
