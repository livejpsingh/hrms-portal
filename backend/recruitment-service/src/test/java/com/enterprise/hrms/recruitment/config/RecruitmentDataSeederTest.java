package com.enterprise.hrms.recruitment.config;

import com.enterprise.hrms.recruitment.entity.CandidateApplication;
import com.enterprise.hrms.recruitment.entity.JobRequisition;
import com.enterprise.hrms.recruitment.repository.CandidateApplicationRepository;
import com.enterprise.hrms.recruitment.repository.JobRequisitionRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.Mockito.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RecruitmentDataSeederTest {
    @Test
    void reusesExistingRequisitionAndLinksApplicationsToTheCorrectJobs() {
        var jobs = mock(JobRequisitionRepository.class);
        var applications = mock(CandidateApplicationRepository.class);
        when(jobs.findByRequisitionId("REQ-JD-001")).thenReturn(Optional.of(new JobRequisition()));
        when(applications.findByApplicationId("APP-2026-001")).thenReturn(Optional.of(new CandidateApplication()));

        new RecruitmentDataSeeder(jobs, applications).run();

        verify(jobs).save(argThat(job -> "REQ-JD-002".equals(job.getRequisitionId())));
        var saved = ArgumentCaptor.forClass(CandidateApplication.class);
        verify(applications, times(2)).save(saved.capture());
        assertThat(saved.getAllValues()).extracting(CandidateApplication::getApplicationId,
                CandidateApplication::getRequisitionId).containsExactlyInAnyOrder(
                tuple("APP-2026-002", "REQ-JD-002"), tuple("APP-2026-005", "REQ-JD-001"));
    }
}
