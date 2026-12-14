package com.enterprise.hrms.employee.controller;

import com.enterprise.hrms.employee.entity.OffboardingCase;
import com.enterprise.hrms.employee.repository.OffboardingCaseRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class OffboardingControllerTest {

    private OffboardingCaseRepository repository;
    private OffboardingController controller;

    @org.junit.jupiter.api.AfterEach
    void cleanup() {
        org.springframework.web.context.request.RequestContextHolder.resetRequestAttributes();
    }

    @BeforeEach
    void setUp() {
        repository = mock(OffboardingCaseRepository.class);
        controller = new OffboardingController(repository);
    }

    @Test
    void shouldListSubmitAndDecideOffboardingCases() {
        when(repository.save(any(OffboardingCase.class))).thenAnswer(inv -> inv.getArgument(0));

        var request = new org.springframework.mock.web.MockHttpServletRequest();
        request.addHeader("X-User-Id", "maker");
        request.addHeader("X-User-Roles", "ROLE_FINANCE");
        org.springframework.web.context.request.RequestContextHolder.setRequestAttributes(
                new org.springframework.web.context.request.ServletRequestAttributes(request));
        var created = controller.submitResignation(new OffboardingController.ResignationRequest(
                "EMP-3088", "Siddharth Verma", "2027-02-28", "Career Progression"
        ));
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        OffboardingCase entity = created.getBody();
        assertThat(entity).isNotNull();
        entity.setId(UUID.randomUUID());
        assertThat(entity.getId()).isNotNull();
        assertThat(entity.getCaseId()).startsWith("OFF-");
        assertThat(entity.getEmployeeId()).isEqualTo("EMP-3088");
        assertThat(entity.getEmployeeName()).isEqualTo("Siddharth Verma");
        assertThat(entity.getLastWorkingDay()).isEqualTo("2027-02-28");
        assertThat(entity.getReason()).isEqualTo("Career Progression");
        assertThat(entity.getAssetClearance()).isEqualTo("PENDING");
        assertThat(entity.getFnfStatus()).isEqualTo("PENDING_CHECKER");
        assertThat(entity.getFnfAmount()).isEqualTo("INR 1,45,000");
        assertThat(entity.getUpdatedAt()).isNotNull();

        when(repository.findAll()).thenReturn(List.of(entity));
        assertThat(controller.listCases()).hasSize(1);

        when(repository.lockByCaseId(entity.getCaseId())).thenReturn(Optional.of(entity));
        var hold = new OffboardingController.FnfDecisionRequest("HOLD", "Assets pending");
        assertThatThrownBy(() -> controller.decideFnf(entity.getCaseId(), hold))
                .isInstanceOf(ResponseStatusException.class);
        request.removeHeader("X-User-Id");
        request.addHeader("X-User-Id", "checker");
        assertThat(controller.decideFnf(entity.getCaseId(), hold).getFnfStatus()).isEqualTo("HOLD");
        OffboardingCase approved = controller.decideFnf(
                entity.getCaseId(),
                new OffboardingController.FnfDecisionRequest("APPROVED", "Assets cleared")
        );
        assertThat(approved.getFnfStatus()).isEqualTo("APPROVED");
        assertThat(approved.getAssetClearance()).isEqualTo("CLEARED");
        assertThat(approved.getRemarks()).isEqualTo("Assets cleared");

        assertThat(approved.getCheckerId()).isEqualTo("checker");
        assertThatThrownBy(() -> controller.decideFnf(entity.getCaseId(), hold))
                .isInstanceOf(ResponseStatusException.class);

        when(repository.lockByCaseId("OFF-MISSING")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> controller.decideFnf(
                "OFF-MISSING",
                new OffboardingController.FnfDecisionRequest("APPROVED", "None")
        )).isInstanceOf(ResponseStatusException.class);
    }
}
