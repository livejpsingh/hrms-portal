package com.enterprise.hrms.iam.controller;

import com.enterprise.hrms.iam.entity.UserProfile;
import com.enterprise.hrms.iam.repository.UserProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * REST controller exposing authenticated user profile and RBAC permissions per {@code 03-frontend-api-contracts.md}.
 */
@RestController
@RequestMapping("/api/v1/iam")
public class IamController {

    private static final Map<String, List<String>> ROLE_PERMISSIONS = Map.of(
            "ROLE_RISK_AUDITOR", List.of("RISK_QUEUE_READ", "RISK_EXCEPTION_APPROVE", "AUDIT_LOG_READ"),
            "ROLE_HR_RECRUITER", List.of("REQUISITION_WRITE", "CANDIDATE_MANAGE", "BGV_INITIATE"),
            "ROLE_HR_OPS", List.of("ONBOARDING_DOCS_GENERATE", "EMPLOYEE_MASTER_WRITE"),
            "ROLE_PAYROLL_ADMIN", List.of("PAYROLL_BATCH_RUN", "FNF_APPROVE"),
            "ROLE_MANAGER", List.of("TIMESHEET_APPROVE", "TEAM_ALLOCATION_READ"),
            "ROLE_SUPER_ADMIN", List.of("CACHE_POLICY_MANAGE", "IAM_FEDERATION_MANAGE"),
            "ROLE_EMPLOYEE", List.of("SELF_PROFILE_READ", "PAYSLIP_READ", "TIMESHEET_SUBMIT")
    );

    private static final Set<String> ADMIN_ROLES = Set.of(
            "ROLE_RISK_AUDITOR", "ROLE_HR_RECRUITER", "ROLE_HR_OPS", "ROLE_PAYROLL_ADMIN", "ROLE_SUPER_ADMIN"
    );

    private final UserProfileRepository userProfileRepository;

    public IamController(UserProfileRepository userProfileRepository) {
        this.userProfileRepository = userProfileRepository;
    }

    /**
     * Resolves the current authenticated user's profile, roles, and effective permissions
     * from gateway-injected identity headers with PostgreSQL fallback.
     */
    @GetMapping("/me")
    public IamMeResponse me(
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @RequestHeader(value = "X-User-Roles", required = false) String headerRoles,
            @RequestHeader(value = "X-User-Email", required = false) String headerEmail
    ) {
        Optional<UserProfile> profileOpt = findProfile(headerUserId, headerEmail);

        if (profileOpt.isPresent()) {
            UserProfile profile = profileOpt.get();
            String rawRoles = StringUtils.hasText(headerRoles) ? headerRoles : profile.getRolesCsv();
            List<String> roles = parseCsv(rawRoles);
            return new IamMeResponse(
                    profile.getUserId(),
                    profile.getEmployeeId(),
                    profile.getFullName(),
                    profile.getEmail(),
                    profile.getSsoProtocol(),
                    profile.getEmployerEntityId(),
                    roles,
                    profile.getDefaultDashboard(),
                    resolvePermissions(roles)
            );
        }

        if (!StringUtils.hasText(headerUserId) && !StringUtils.hasText(headerEmail)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing user identity headers");
        }

        List<String> roles = StringUtils.hasText(headerRoles)
                ? parseCsv(headerRoles)
                : List.of("ROLE_EMPLOYEE");
        String resolvedUserId = StringUtils.hasText(headerUserId) ? headerUserId.trim() : headerEmail.trim();
        String resolvedEmail = StringUtils.hasText(headerEmail) ? headerEmail.trim() : "";

        return new IamMeResponse(
                resolvedUserId,
                resolvedUserId,
                resolvedUserId,
                resolvedEmail,
                "OIDC",
                "TCSL-IN",
                roles,
                resolveDashboard(roles),
                resolvePermissions(roles)
        );
    }

    private Optional<UserProfile> findProfile(String headerUserId, String headerEmail) {
        if (StringUtils.hasText(headerUserId)) {
            return userProfileRepository.findByUserId(headerUserId.trim());
        }
        if (StringUtils.hasText(headerEmail)) {
            return userProfileRepository.findByEmail(headerEmail.trim());
        }
        return Optional.empty();
    }

    private List<String> parseCsv(String csv) {
        return Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(StringUtils::hasText)
                .toList();
    }

    private String resolveDashboard(List<String> roles) {
        if (roles.stream().anyMatch(ADMIN_ROLES::contains)) {
            return "ADMIN";
        }
        return roles.contains("ROLE_MANAGER") ? "MANAGER" : "EMPLOYEE";
    }

    private List<String> resolvePermissions(List<String> roles) {
        Set<String> permissions = new LinkedHashSet<>();
        for (String role : roles) {
            permissions.addAll(ROLE_PERMISSIONS.getOrDefault(role, List.of()));
        }
        return List.copyOf(permissions);
    }

    public record IamMeResponse(
            String userId,
            String employeeId,
            String fullName,
            String email,
            String ssoProtocol,
            String employerEntityId,
            List<String> roles,
            String defaultDashboard,
            List<String> permissions
    ) {
    }
}
