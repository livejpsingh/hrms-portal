package com.enterprise.hrms.recruitment.controller;

import com.enterprise.hrms.recruitment.entity.CandidateApplication;
import com.enterprise.hrms.recruitment.entity.JobRequisition;
import com.enterprise.hrms.recruitment.repository.CandidateApplicationRepository;
import com.enterprise.hrms.recruitment.repository.JobRequisitionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RecruitmentControllerTest {

    private JobRequisitionRepository requisitionRepository;
    private CandidateApplicationRepository applicationRepository;
    private RecruitmentController controller;

    @BeforeEach
    void setUp() {
        requisitionRepository = mock(JobRequisitionRepository.class);
        applicationRepository = mock(CandidateApplicationRepository.class);
        controller = new RecruitmentController(requisitionRepository, applicationRepository);
    }

    @Test
    void requisitionsShouldCreateAndList() {
        when(requisitionRepository.save(any(JobRequisition.class))).thenAnswer(inv -> inv.getArgument(0));
        var req = new RecruitmentController.CreateRequisitionRequest(
                "Senior Java Microservices Architect",
                "C3A",
                List.of("JDK 25", "Spring Boot", "Kafka"),
                8,
                12,
                "B.Tech / M.Tech CS",
                "BFSI-CITI-01",
                "EMP1002"
        );

        var created = controller.createRequisition(req);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(created.getBody().requisitionId()).startsWith("REQ-JD-");
        assertThat(created.getBody().status()).isEqualTo("OPEN");

        JobRequisition stored = new JobRequisition();
        stored.setRequisitionId("REQ-JD-001");
        when(requisitionRepository.findAll()).thenReturn(List.of(stored));
        assertThat(controller.listRequisitions()).hasSize(1);
    }

    @Test
    void applicationsShouldSubmitSelectAndHandleNotFound() {
        JobRequisition requisition = new JobRequisition();
        requisition.setRequisitionId("REQ-JD-001");
        when(requisitionRepository.findByRequisitionId("REQ-JD-001")).thenReturn(Optional.of(requisition));
        when(requisitionRepository.findByRequisitionId("REQ-MISSING")).thenReturn(Optional.empty());
        when(applicationRepository.save(any(CandidateApplication.class))).thenAnswer(inv -> inv.getArgument(0));

        var missingReqApp = new RecruitmentController.CreateApplicationRequest(
                "REQ-MISSING", "Meera", "meera@example.com", "ABCDE1234F", 6, List.of("Java"), "B.Tech");
        assertThatThrownBy(() -> controller.submitApplication(missingReqApp))
                .isInstanceOf(ResponseStatusException.class);

        var validApp = new RecruitmentController.CreateApplicationRequest(
                "REQ-JD-001", "Meera Krishnan", "meera@example.com", "ABCDE1234F", 6, List.of("Java", "Angular"), "B.Tech");
        var createdApp = controller.submitApplication(validApp);
        assertThat(createdApp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(createdApp.getBody().applicationId()).startsWith("APP-");
        assertThat(createdApp.getBody().status()).isEqualTo("APPLIED");

        CandidateApplication existingApp = new CandidateApplication();
        existingApp.setApplicationId("APP-2026-002");
        existingApp.setRequisitionId("REQ-JD-001");
        existingApp.setStatus("APPLIED");
        when(applicationRepository.findByApplicationId("APP-2026-002")).thenReturn(Optional.of(existingApp));
        when(applicationRepository.findByApplicationId("APP-MISSING")).thenReturn(Optional.empty());

        var selected = controller.selectCandidate("APP-2026-002");
        assertThat(selected.status()).isEqualTo("SELECTED");
        assertThat(selected.nextStep()).isEqualTo("PRE_ONBOARDING_RISK_CHECK_TRIGGERED");

        assertThatThrownBy(() -> controller.selectCandidate("APP-MISSING"))
                .isInstanceOf(ResponseStatusException.class);

        CandidateApplication secondApp = new CandidateApplication();
        secondApp.setApplicationId("APP-2026-003");
        secondApp.setRequisitionId("REQ-JD-002");
        when(applicationRepository.findAll()).thenReturn(List.of(existingApp, secondApp));

        assertThat(controller.listApplications(null)).hasSize(2);
        assertThat(controller.listApplications("   ")).hasSize(2);
        assertThat(controller.listApplications("REQ-JD-001")).hasSize(1);
    }
}
