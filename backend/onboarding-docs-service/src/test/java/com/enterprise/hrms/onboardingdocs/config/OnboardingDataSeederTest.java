package com.enterprise.hrms.onboardingdocs.config;

import com.enterprise.hrms.onboardingdocs.entity.LegalDocument;
import com.enterprise.hrms.onboardingdocs.repository.LegalDocumentRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OnboardingDataSeederTest {
    @Test
    void preservesSignedOfferAndAddsOnlyMissingLockedDocuments() {
        var docs = mock(LegalDocumentRepository.class);
        when(docs.findByDocId("DOC-OFF-88")).thenReturn(Optional.of(new LegalDocument()));

        new OnboardingDataSeeder(docs).run(null);

        var saved = ArgumentCaptor.forClass(LegalDocument.class);
        verify(docs, times(2)).save(saved.capture());
        assertThat(saved.getAllValues()).extracting(LegalDocument::getDocId)
                .containsExactlyInAnyOrder("DOC-APT-88", "DOC-NDA-88");
        assertThat(saved.getAllValues()).allSatisfy(doc -> {
            assertThat(doc.isWormLocked()).isTrue();
            assertThat(doc.getSha256Checksum()).matches("[0-9a-f]{64}");
            assertThat(doc.getEsignStatus()).isEqualTo("INITIATED");
        });
    }
}
