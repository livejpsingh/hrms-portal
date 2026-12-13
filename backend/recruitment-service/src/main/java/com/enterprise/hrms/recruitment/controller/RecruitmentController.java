package com.enterprise.hrms.recruitment.controller;

import com.enterprise.hrms.recruitment.entity.CandidateApplication;
import com.enterprise.hrms.recruitment.entity.JobRequisition;
import com.enterprise.hrms.recruitment.repository.CandidateApplicationRepository;
import com.enterprise.hrms.recruitment.repository.JobRequisitionRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

/**
 * REST controller for job requisitions (JD) and candidate applications per {@code 03-frontend-api-contracts.md}.
 */
@RestController
@RequestMapping("/api/v1/recruitment")
public class RecruitmentController {

    private final JobRequisitionRepository requisitionRepository;
    private final CandidateApplicationRepository applicationRepository;

    public RecruitmentController(
            JobRequisitionRepository requisitionRepository,
            CandidateApplicationRepository applicationRepository
    ) {
        this.requisitionRepository = requisitionRepository;
        this.applicationRepository = applicationRepository;
    }

    @PostMapping("/requisitions")
    public ResponseEntity<RequisitionCreatedResponse> createRequisition(
            @Valid @RequestBody CreateRequisitionRequest request
    ) {
        String requisitionId = "REQ-JD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        JobRequisition requisition = new JobRequisition();
        requisition.setRequisitionId(requisitionId);
        requisition.setJobTitle(request.jobTitle().trim());
        requisition.setGrade(request.grade().trim());
        requisition.setMandatorySkillsCsv(String.join(",", request.mandatorySkills()));
        requisition.setMinExpYears(request.minExpYears());
        requisition.setMaxExpYears(request.maxExpYears());
        requisition.setMinEducation(request.minEducation().trim());
        requisition.setClientAccount(request.clientAccount());
        requisition.setHiringManagerId(request.hiringManagerId().trim());
        requisition.setStatus("OPEN");

        JobRequisition saved = requisitionRepository.save(requisition);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new RequisitionCreatedResponse(saved.getRequisitionId(), saved.getStatus()));
    }

    @GetMapping("/requisitions")
    public List<JobRequisition> listRequisitions() {
        return requisitionRepository.findAll();
    }

    @PostMapping("/applications")
    public ResponseEntity<ApplicationResponse> submitApplication(
            @Valid @RequestBody CreateApplicationRequest request
    ) {
        requisitionRepository.findByRequisitionId(request.requisitionId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Job requisition not found: " + request.requisitionId()));

        String applicationId = "APP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        CandidateApplication application = new CandidateApplication();
        application.setApplicationId(applicationId);
        application.setRequisitionId(request.requisitionId().trim());
        application.setCandidateName(request.candidateName().trim());
        application.setCandidateEmail(request.candidateEmail().trim());
        application.setPanNumber(request.panNumber());
        application.setExpYears(request.expYears());
        application.setSkillsCsv(String.join(",", request.skills()));
        application.setEducation(request.education().trim());
        application.setStatus("APPLIED");

        CandidateApplication saved = applicationRepository.save(application);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApplicationResponse(
                        saved.getApplicationId(),
                        saved.getRequisitionId(),
                        saved.getCandidateName(),
                        saved.getStatus()
                ));
    }

    @GetMapping("/applications")
    public List<CandidateApplication> listApplications(
            @RequestParam(required = false) String requisitionId
    ) {
        if (requisitionId != null && !requisitionId.isBlank()) {
            return applicationRepository.findAll().stream()
                    .filter(app -> requisitionId.trim().equals(app.getRequisitionId()))
                    .toList();
        }
        return applicationRepository.findAll();
    }

    @PostMapping("/applications/{id}/select")
    public SelectCandidateResponse selectCandidate(@PathVariable String id) {
        CandidateApplication application = applicationRepository.findByApplicationId(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Candidate application not found: " + id));

        application.setStatus("SELECTED");
        CandidateApplication saved = applicationRepository.save(application);
        return new SelectCandidateResponse(
                saved.getApplicationId(),
                saved.getRequisitionId(),
                saved.getStatus(),
                "PRE_ONBOARDING_RISK_CHECK_TRIGGERED"
        );
    }

    public record CreateRequisitionRequest(
            @NotBlank String jobTitle,
            @NotBlank String grade,
            @NotEmpty List<String> mandatorySkills,
            @Min(0) int minExpYears,
            @Min(0) int maxExpYears,
            @NotBlank String minEducation,
            String clientAccount,
            @NotBlank String hiringManagerId
    ) {
    }

    public record RequisitionCreatedResponse(
            String requisitionId,
            String status
    ) {
    }

    public record CreateApplicationRequest(
            @NotBlank String requisitionId,
            @NotBlank String candidateName,
            @NotBlank @Email String candidateEmail,
            String panNumber,
            @Min(0) int expYears,
            @NotEmpty List<String> skills,
            @NotBlank String education
    ) {
    }

    public record ApplicationResponse(
            String applicationId,
            String requisitionId,
            String candidateName,
            String status
    ) {
    }

    public record SelectCandidateResponse(
            String applicationId,
            String requisitionId,
            String status,
            String nextStep
    ) {
    }
}
