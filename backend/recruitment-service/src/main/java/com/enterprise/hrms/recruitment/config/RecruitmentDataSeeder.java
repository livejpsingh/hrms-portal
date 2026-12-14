package com.enterprise.hrms.recruitment.config;

import com.enterprise.hrms.recruitment.entity.CandidateApplication;
import com.enterprise.hrms.recruitment.entity.JobRequisition;
import com.enterprise.hrms.recruitment.repository.CandidateApplicationRepository;
import com.enterprise.hrms.recruitment.repository.JobRequisitionRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Idempotently seeds baseline job requisitions and candidate applications for E2E verification.
 */
@Component
public class RecruitmentDataSeeder implements CommandLineRunner {

    private final JobRequisitionRepository requisitionRepository;
    private final CandidateApplicationRepository applicationRepository;

    public RecruitmentDataSeeder(
            JobRequisitionRepository requisitionRepository,
            CandidateApplicationRepository applicationRepository
    ) {
        this.requisitionRepository = requisitionRepository;
        this.applicationRepository = applicationRepository;
    }

    @Override
    public void run(String... args) {
        seedRequisition(
                "REQ-JD-001",
                "Senior Java Microservices Architect",
                "C3A",
                "JDK 25,Spring Boot,Kafka,Dapr,Kubernetes",
                8,
                12,
                "B.Tech / M.Tech CS",
                "BFSI-CITI-01",
                "EMP1002",
                "OPEN"
        );
        seedRequisition(
                "REQ-JD-002",
                "Lead Angular Frontend Engineer",
                "C2B",
                "Angular 19,TypeScript,Tailwind CSS,RxJS",
                5,
                9,
                "B.E. / B.Tech",
                "FINTECH-HSBC-02",
                "EMP1008",
                "OPEN"
        );

        seedApplication(
                "APP-2026-001",
                "REQ-JD-001",
                "Aarav Sharma",
                "aarav.sharma@example.com",
                "AARAV1234S",
                9,
                "JDK 25, Spring Boot, Kafka, Kubernetes",
                "B.Tech CS",
                "SELECTED"
        );
        seedApplication(
                "APP-2026-002",
                "REQ-JD-002",
                "Meera Krishnan",
                "meera.krishnan@example.com",
                "MEERA5678K",
                6,
                "Angular 19, TypeScript, Tailwind CSS",
                "B.E. IT",
                "SELECTED"
        );
        seedApplication(
                "APP-2026-005",
                "REQ-JD-001",
                "Rohan Deshmukh",
                "rohan.deshmukh@example.com",
                "ROHAN9876D",
                7,
                "Java 21, Spring Boot, Microservices",
                "B.Tech CS",
                "SELECTED"
        );
    }

    private void seedRequisition(
            String requisitionId,
            String jobTitle,
            String grade,
            String mandatorySkillsCsv,
            int minExpYears,
            int maxExpYears,
            String minEducation,
            String clientAccount,
            String hiringManagerId,
            String status
    ) {
        if (requisitionRepository.findByRequisitionId(requisitionId).isEmpty()) {
            JobRequisition req = new JobRequisition();
            req.setRequisitionId(requisitionId);
            req.setJobTitle(jobTitle);
            req.setGrade(grade);
            req.setMandatorySkillsCsv(mandatorySkillsCsv);
            req.setMinExpYears(minExpYears);
            req.setMaxExpYears(maxExpYears);
            req.setMinEducation(minEducation);
            req.setClientAccount(clientAccount);
            req.setHiringManagerId(hiringManagerId);
            req.setStatus(status);
            requisitionRepository.save(req);
        }
    }

    private void seedApplication(
            String applicationId,
            String requisitionId,
            String candidateName,
            String candidateEmail,
            String panNumber,
            int expYears,
            String skillsCsv,
            String education,
            String status
    ) {
        if (applicationRepository.findByApplicationId(applicationId).isEmpty()) {
            CandidateApplication app = new CandidateApplication();
            app.setApplicationId(applicationId);
            app.setRequisitionId(requisitionId);
            app.setCandidateName(candidateName);
            app.setCandidateEmail(candidateEmail);
            app.setPanNumber(panNumber);
            app.setExpYears(expYears);
            app.setSkillsCsv(skillsCsv);
            app.setEducation(education);
            app.setStatus(status);
            applicationRepository.save(app);
        }
    }
}
