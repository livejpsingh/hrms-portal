package com.enterprise.hrms.bgv.config;

import com.enterprise.hrms.bgv.entity.BgvCase;
import com.enterprise.hrms.bgv.entity.BgvReportItem;
import com.enterprise.hrms.bgv.repository.BgvCaseRepository;
import com.enterprise.hrms.bgv.repository.BgvReportItemRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class BgvDataSeederTest {
    @Test
    void createsCasesWithMatchingReportItems() {
        var cases = mock(BgvCaseRepository.class);
        var reports = mock(BgvReportItemRepository.class);
        when(cases.save(any(BgvCase.class))).thenAnswer(call -> call.getArgument(0));

        new BgvDataSeeder(cases, reports).run();

        var saved = ArgumentCaptor.forClass(BgvCase.class);
        verify(cases, times(3)).save(saved.capture());
        assertThat(saved.getAllValues()).extracting(BgvCase::getBgvCaseId, BgvCase::getOverallStatus)
                .containsExactlyInAnyOrder(tuple("BGV-9001", "GREEN"), tuple("BGV-9002", "AMBER"),
                        tuple("BGV-9005", "RED"));
        ArgumentCaptor<List<BgvReportItem>> batches = ArgumentCaptor.captor();
        verify(reports, times(3)).saveAll(batches.capture());
        var items = batches.getAllValues().stream().flatMap(List::stream).toList();
        assertThat(items).hasSize(9).allSatisfy(item -> {
            assertThat(item.getDocId()).startsWith("DOC-" + item.getBgvCaseId() + "-");
            assertThat(item.getSha256()).matches("[0-9a-f]{64}");
        });
    }
}
