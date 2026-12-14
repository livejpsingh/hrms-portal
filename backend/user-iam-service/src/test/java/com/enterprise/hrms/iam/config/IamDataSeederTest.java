package com.enterprise.hrms.iam.config;

import com.enterprise.hrms.iam.entity.UserProfile;
import com.enterprise.hrms.iam.repository.UserProfileRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class IamDataSeederTest {
    @Test
    void backfillsMissingEmployeeLinkWithoutOverwritingCustomProfileFields() {
        var users = mock(UserProfileRepository.class);
        var existing = new UserProfile();
        existing.setDepartment("Custom department");
        when(users.findByEmail("employee@hrms.local")).thenReturn(Optional.of(existing));
        var seeder = new IamDataSeeder(users);

        seeder.run(null);

        assertThat(existing.getEmployeeId()).isEqualTo("EMP-3088");
        assertThat(existing.getDepartment()).isEqualTo("Custom department");
        assertThat(existing.getDesignation()).isNotBlank();
        assertThat(existing.getEmployerEntityId()).isEqualTo("ENT-01");
        verify(users).save(existing);
        verify(users).save(argThat(profile -> "admin@hrms.local".equals(profile.getEmail())
                && "ROLE_SUPER_ADMIN".equals(profile.getRolesCsv())));

        seeder.run(null);
        verify(users, times(1)).save(existing);
    }
}
