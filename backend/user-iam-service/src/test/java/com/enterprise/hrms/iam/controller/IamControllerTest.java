package com.enterprise.hrms.iam.controller;

import com.enterprise.hrms.iam.entity.UserProfile;
import com.enterprise.hrms.iam.repository.UserProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class IamControllerTest {

    private UserProfileRepository repository;
    private IamController controller;

    @BeforeEach
    void setUp() {
        repository = mock(UserProfileRepository.class);
        controller = new IamController(repository);
    }

    @Test
    void meShouldReturnDbProfileUsingUserIdAndDbRoles() {
        UserProfile profile = new UserProfile();
        profile.setUserId("USR-1004");
        profile.setEmployeeId("EMP1004");
        profile.setFullName("Sneha Iyer");
        profile.setEmail("sneha.iyer@enterprise-it.com");
        profile.setSsoProtocol("SAML_2.0");
        profile.setEmployerEntityId("TCSL-IN");
        profile.setRolesCsv("ROLE_EMPLOYEE,ROLE_RISK_AUDITOR");
        profile.setDefaultDashboard("ADMIN");

        when(repository.findByUserId("USR-1004")).thenReturn(Optional.of(profile));

        IamController.IamMeResponse response = controller.me("USR-1004", null, null);

        assertThat(response.userId()).isEqualTo("USR-1004");
        assertThat(response.employeeId()).isEqualTo("EMP1004");
        assertThat(response.fullName()).isEqualTo("Sneha Iyer");
        assertThat(response.email()).isEqualTo("sneha.iyer@enterprise-it.com");
        assertThat(response.ssoProtocol()).isEqualTo("SAML_2.0");
        assertThat(response.employerEntityId()).isEqualTo("TCSL-IN");
        assertThat(response.roles()).containsExactly("ROLE_EMPLOYEE", "ROLE_RISK_AUDITOR");
        assertThat(response.defaultDashboard()).isEqualTo("ADMIN");
        assertThat(response.permissions()).contains("RISK_QUEUE_READ", "RISK_EXCEPTION_APPROVE", "AUDIT_LOG_READ");
    }

    @Test
    void meShouldLookupByEmailAndOverrideRolesFromHeader() {
        UserProfile profile = new UserProfile();
        profile.setUserId("USR-1003");
        profile.setEmployeeId("EMP1003");
        profile.setFullName("Rohan Verma");
        profile.setEmail("rohan.verma@enterprise-it.com");
        profile.setSsoProtocol("OIDC");
        profile.setEmployerEntityId("TCSL-IN");
        profile.setRolesCsv("ROLE_EMPLOYEE");
        profile.setDefaultDashboard("EMPLOYEE");

        when(repository.findByEmail("rohan.verma@enterprise-it.com")).thenReturn(Optional.of(profile));

        IamController.IamMeResponse response = controller.me(
                null, "ROLE_HR_RECRUITER", "rohan.verma@enterprise-it.com");

        assertThat(response.userId()).isEqualTo("USR-1003");
        assertThat(response.roles()).containsExactly("ROLE_HR_RECRUITER");
        assertThat(response.permissions()).containsExactly(
                "REQUISITION_WRITE", "CANDIDATE_MANAGE", "BGV_INITIATE", "ONBOARDING_DOCS_GENERATE");
    }

    @Test
    void meShouldThrowUnauthorizedWhenNoIdentityHeadersProvided() {
        assertThatThrownBy(() -> controller.me(null, null, "  "))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void meShouldFallbackToHeadersWhenProfileNotInDb() {
        when(repository.findByUserId("USR-9999")).thenReturn(Optional.empty());
        IamController.IamMeResponse adminFallback = controller.me("USR-9999", "ROLE_PAYROLL_ADMIN", null);
        assertThat(adminFallback.userId()).isEqualTo("USR-9999");
        assertThat(adminFallback.email()).isEmpty();
        assertThat(adminFallback.defaultDashboard()).isEqualTo("ADMIN");
        assertThat(adminFallback.permissions()).contains("PAYROLL_BATCH_RUN", "FNF_APPROVE");

        when(repository.findByUserId("USR-8888")).thenReturn(Optional.empty());
        IamController.IamMeResponse managerFallback = controller.me("USR-8888", "ROLE_MANAGER", "mgr@enterprise-it.com");
        assertThat(managerFallback.defaultDashboard()).isEqualTo("MANAGER");

        when(repository.findByEmail("emp@enterprise-it.com")).thenReturn(Optional.empty());
        IamController.IamMeResponse employeeFallback = controller.me(null, null, "emp@enterprise-it.com");
        assertThat(employeeFallback.userId()).isEqualTo("emp@enterprise-it.com");
        assertThat(employeeFallback.roles()).containsExactly("ROLE_EMPLOYEE");
        assertThat(employeeFallback.defaultDashboard()).isEqualTo("EMPLOYEE");
    }

    @Test
    void updateMeAndAvatarShouldPersistChangesAndRejectMissingHeaders() {
        assertThatThrownBy(() -> controller.updateMe(null, null, " ",
                new IamController.UpdateProfileRequest("Name", "Dept", "Title", null)))
                .isInstanceOf(ResponseStatusException.class);

        when(repository.findByUserId("USR-777")).thenReturn(Optional.empty());
        when(repository.save(any(UserProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        IamController.IamMeResponse updated = controller.updateMe(
                "USR-777",
                "ROLE_HR_HEAD",
                null,
                new IamController.UpdateProfileRequest("Meenakshi Iyer", "People & Culture", "VP HR", "data:image/png;base64,abc")
        );
        assertThat(updated.fullName()).isEqualTo("Meenakshi Iyer");
        assertThat(updated.department()).isEqualTo("People & Culture");
        assertThat(updated.designation()).isEqualTo("VP HR");
        assertThat(updated.avatarUrl()).isEqualTo("data:image/png;base64,abc");

        UserProfile existing = new UserProfile();
        existing.setUserId("USR-777");
        existing.setEmail("hr.head@hrms.local");
        existing.setEmployerEntityId("TCSL-IN");
        existing.setRolesCsv("ROLE_HR_HEAD");
        when(repository.findByUserId("USR-777")).thenReturn(Optional.of(existing));

        IamController.IamMeResponse clearedAvatar = controller.updateAvatar(
                "USR-777",
                null,
                "hr.head@hrms.local",
                new IamController.AvatarUpdateRequest("   ")
        );
        assertThat(clearedAvatar.avatarUrl()).isNull();
    }
}
