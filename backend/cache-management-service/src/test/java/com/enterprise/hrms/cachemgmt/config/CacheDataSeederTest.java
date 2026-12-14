package com.enterprise.hrms.cachemgmt.config;

import com.enterprise.hrms.cachemgmt.entity.CachePolicy;
import com.enterprise.hrms.cachemgmt.repository.CachePolicyRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CacheDataSeederTest {
    @Test
    void leavesCustomEmployeeCachePolicyUntouched() {
        var policies = mock(CachePolicyRepository.class);
        when(policies.findByNamespace("emp-profile")).thenReturn(Optional.of(new CachePolicy()));

        new CacheDataSeeder(policies).run(null);

        var saved = ArgumentCaptor.forClass(CachePolicy.class);
        verify(policies, times(2)).save(saved.capture());
        assertThat(saved.getAllValues()).extracting(CachePolicy::getNamespace)
                .containsExactlyInAnyOrder("jd-matrix", "rbac-permissions");
    }
}
