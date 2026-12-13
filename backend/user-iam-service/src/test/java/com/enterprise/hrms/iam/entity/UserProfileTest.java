package com.enterprise.hrms.iam.entity;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class UserProfileTest {

    @Test
    void shouldStoreFieldsAndInvokeLifecycleHooks() {
        UserProfile profile = new UserProfile();
        UUID id = UUID.randomUUID();
        profile.setId(id);
        profile.setUserId("USR-1004");
        profile.setEmployeeId("EMP1004");
        profile.setFullName("Sneha Iyer");
        profile.setEmail("sneha.iyer@enterprise-it.com");
        profile.setSsoProtocol("SAML_2.0");
        profile.setEmployerEntityId("TCSL-IN");
        profile.setRolesCsv("ROLE_EMPLOYEE,ROLE_RISK_AUDITOR");
        profile.setDefaultDashboard("ADMIN");
        profile.setDepartment("Engineering");
        profile.setDesignation("Architect");
        profile.setAvatarUrl("https://cdn.example.com/avatar.png");

        profile.onCreate();
        assertThat(profile.getCreatedAt()).isNotNull();
        assertThat(profile.getUpdatedAt()).isNotNull();

        profile.onUpdate();
        assertThat(profile.getId()).isEqualTo(id);
        assertThat(profile.getUserId()).isEqualTo("USR-1004");
        assertThat(profile.getEmployeeId()).isEqualTo("EMP1004");
        assertThat(profile.getFullName()).isEqualTo("Sneha Iyer");
        assertThat(profile.getEmail()).isEqualTo("sneha.iyer@enterprise-it.com");
        assertThat(profile.getSsoProtocol()).isEqualTo("SAML_2.0");
        assertThat(profile.getEmployerEntityId()).isEqualTo("TCSL-IN");
        assertThat(profile.getRolesCsv()).isEqualTo("ROLE_EMPLOYEE,ROLE_RISK_AUDITOR");
        assertThat(profile.getDefaultDashboard()).isEqualTo("ADMIN");
        assertThat(profile.getDepartment()).isEqualTo("Engineering");
        assertThat(profile.getDesignation()).isEqualTo("Architect");
        assertThat(profile.getAvatarUrl()).isEqualTo("https://cdn.example.com/avatar.png");
    }
}
