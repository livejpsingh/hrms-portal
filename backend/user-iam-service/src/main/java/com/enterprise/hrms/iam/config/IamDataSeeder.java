package com.enterprise.hrms.iam.config;

import com.enterprise.hrms.iam.entity.UserProfile;
import com.enterprise.hrms.iam.repository.UserProfileRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.Optional;

/**
 * Idempotently seeds default Keycloak SSO user profiles with valid employee codes.
 */
@Component
public class IamDataSeeder implements ApplicationRunner {

    private final UserProfileRepository userProfileRepository;

    public IamDataSeeder(UserProfileRepository userProfileRepository) {
        this.userProfileRepository = userProfileRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        seedIfMissing(
                "admin@hrms.local",
                "EMP-0001",
                "Vikramaditya Rao",
                "admin@hrms.local",
                "ENT-01",
                "ROLE_SUPER_ADMIN",
                "ADMIN",
                "Platform & IT Security",
                "Portal Super Admin"
        );
        seedIfMissing(
                "employee@hrms.local",
                "EMP-3088",
                "Siddharth Verma",
                "employee@hrms.local",
                "ENT-01",
                "ROLE_EMPLOYEE",
                "EMPLOYEE",
                "Cloud Platform",
                "Senior Software Engineer"
        );
        seedIfMissing(
                "hr.head@hrms.local",
                "EMP-0102",
                "Meenakshi Iyer",
                "hr.head@hrms.local",
                "ENT-01",
                "ROLE_HR_HEAD",
                "ADMIN",
                "People & Culture",
                "VP & Head of HR"
        );
        seedIfMissing(
                "finance@hrms.local",
                "EMP-0205",
                "Arjun Deshmukh",
                "finance@hrms.local",
                "ENT-01",
                "ROLE_FINANCE",
                "ADMIN",
                "Corporate Finance",
                "VP Finance & Statutory"
        );
        seedIfMissing(
                "arjun.mehta@hrms.local",
                "EMP1001",
                "Arjun Mehta",
                "arjun.mehta@hrms.local",
                "ENT-01",
                "ROLE_MANAGER",
                "MANAGER",
                "Cloud Architecture",
                "Principal Architect"
        );
        seedIfMissing(
                "hr.ops@hrms.local",
                "EMP-1024",
                "Ananya Deshmukh",
                "hr.ops@hrms.local",
                "ENT-02",
                "ROLE_HR_OPS",
                "ADMIN",
                "HR Operations",
                "Lead HR Operations"
        );
    }

    private void seedIfMissing(
            String userId,
            String employeeId,
            String fullName,
            String email,
            String employerEntityId,
            String rolesCsv,
            String defaultDashboard,
            String department,
            String designation
    ) {
        Optional<UserProfile> existingOpt = userProfileRepository.findByEmail(email)
                .or(() -> userProfileRepository.findByUserId(userId));
        if (existingOpt.isPresent()) {
            UserProfile existing = existingOpt.get();
            boolean changed = false;
            if (!StringUtils.hasText(existing.getEmployeeId())) {
                existing.setEmployeeId(employeeId);
                changed = true;
            }
            if (!StringUtils.hasText(existing.getEmployerEntityId())) {
                existing.setEmployerEntityId(employerEntityId);
                changed = true;
            }
            if (!StringUtils.hasText(existing.getDepartment())) {
                existing.setDepartment(department);
                changed = true;
            }
            if (!StringUtils.hasText(existing.getDesignation())) {
                existing.setDesignation(designation);
                changed = true;
            }
            if (changed) {
                userProfileRepository.save(existing);
            }
            return;
        }
        UserProfile profile = new UserProfile();
        profile.setUserId(userId);
        profile.setEmployeeId(employeeId);
        profile.setFullName(fullName);
        profile.setEmail(email);
        profile.setSsoProtocol("OIDC");
        profile.setEmployerEntityId(employerEntityId);
        profile.setRolesCsv(rolesCsv);
        profile.setDefaultDashboard(defaultDashboard);
        profile.setDepartment(department);
        profile.setDesignation(designation);
        userProfileRepository.save(profile);
    }
}
