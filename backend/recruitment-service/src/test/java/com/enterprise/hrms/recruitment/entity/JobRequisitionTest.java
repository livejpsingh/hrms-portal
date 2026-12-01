package com.enterprise.hrms.recruitment.entity;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class JobRequisitionTest {

    @Test
    void shouldStoreFieldsAndInvokeLifecycleHooks() {
        JobRequisition requisition = new JobRequisition();
        UUID id = UUID.randomUUID();
        requisition.setId(id);
        requisition.setRequisitionId("REQ-JD-001");
        requisition.setJobTitle("Senior Java Microservices Architect");
        requisition.setGrade("C3A");
        requisition.setMandatorySkillsCsv("JDK 25,Spring Boot,Kafka,Dapr,Kubernetes");
        requisition.setMinExpYears(8);
        requisition.setMaxExpYears(12);
        requisition.setMinEducation("B.Tech / M.Tech CS");
        requisition.setClientAccount("BFSI-CITI-01");
        requisition.setHiringManagerId("EMP1002");
        requisition.setStatus("OPEN");

        requisition.onCreate();
        assertThat(requisition.getCreatedAt()).isNotNull();
        assertThat(requisition.getUpdatedAt()).isNotNull();

        requisition.onUpdate();
        assertThat(requisition.getId()).isEqualTo(id);
        assertThat(requisition.getRequisitionId()).isEqualTo("REQ-JD-001");
        assertThat(requisition.getJobTitle()).isEqualTo("Senior Java Microservices Architect");
        assertThat(requisition.getGrade()).isEqualTo("C3A");
        assertThat(requisition.getMandatorySkillsCsv()).isEqualTo("JDK 25,Spring Boot,Kafka,Dapr,Kubernetes");
        assertThat(requisition.getMinExpYears()).isEqualTo(8);
        assertThat(requisition.getMaxExpYears()).isEqualTo(12);
        assertThat(requisition.getMinEducation()).isEqualTo("B.Tech / M.Tech CS");
        assertThat(requisition.getClientAccount()).isEqualTo("BFSI-CITI-01");
        assertThat(requisition.getHiringManagerId()).isEqualTo("EMP1002");
        assertThat(requisition.getStatus()).isEqualTo("OPEN");
    }
}
