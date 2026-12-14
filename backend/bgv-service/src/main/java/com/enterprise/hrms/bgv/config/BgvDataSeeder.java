package com.enterprise.hrms.bgv.config;

import com.enterprise.hrms.bgv.entity.BgvCase;
import com.enterprise.hrms.bgv.entity.BgvReportItem;
import com.enterprise.hrms.bgv.repository.BgvCaseRepository;
import com.enterprise.hrms.bgv.repository.BgvReportItemRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

/**
 * Idempotently seeds baseline BGV cases and granular verification checks for E2E verification.
 */
@Component
public class BgvDataSeeder implements CommandLineRunner {

    private final BgvCaseRepository bgvCaseRepository;
    private final BgvReportItemRepository itemRepository;

    public BgvDataSeeder(
            BgvCaseRepository bgvCaseRepository,
            BgvReportItemRepository itemRepository
    ) {
        this.bgvCaseRepository = bgvCaseRepository;
        this.itemRepository = itemRepository;
    }

    @Override
    public void run(String... args) {
        seedApp1();
        seedApp2();
        seedApp5();
    }

    private void seedApp1() {
        BgvCase bgvCase = bgvCaseRepository.findByApplicationId("APP-2026-001").orElse(null);
        if (bgvCase == null) {
            bgvCase = new BgvCase();
            bgvCase.setBgvCaseId("BGV-9001");
            bgvCase.setApplicationId("APP-2026-001");
            bgvCase.setVendorCode("AUTHBRIDGE");
            bgvCase.setOverallStatus("GREEN");
            bgvCase.setCompletedAt(Instant.now());
            bgvCase = bgvCaseRepository.save(bgvCase);
        } else if ("BGV-2026-001".equals(bgvCase.getBgvCaseId())
                && itemRepository.findByBgvCaseId("BGV-2026-001").isEmpty()) {
            if (bgvCaseRepository.findByBgvCaseId("BGV-9001").isEmpty()) {
                bgvCase.setBgvCaseId("BGV-9001");
            }
            bgvCase.setOverallStatus("GREEN");
            bgvCase.setCompletedAt(Instant.now());
            bgvCase = bgvCaseRepository.save(bgvCase);
        }

        if (itemRepository.findByBgvCaseId(bgvCase.getBgvCaseId()).isEmpty()) {
            String caseId = bgvCase.getBgvCaseId();
            seedItems(caseId, List.of(
                    new SeedItem("EDUCATION", "GREEN", "DOC-BGV-9001-EDU",
                            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"),
                    new SeedItem("EMPLOYMENT", "GREEN", "DOC-BGV-9001-EMP",
                            "a4b1c2d3e4f5061728394a5b6c7d8e9f0123456789abcdef0123456789abcdef"),
                    new SeedItem("CRIMINAL", "GREEN", "DOC-BGV-9001-CRM",
                            "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"),
                    new SeedItem("ADDRESS", "GREEN", "DOC-BGV-9001-ADR",
                            "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a"),
                    new SeedItem("UAN_HISTORY", "GREEN", "DOC-BGV-9001-UAN",
                            "2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae")
            ));
        }
    }

    private void seedApp2() {
        BgvCase bgvCase = bgvCaseRepository.findByApplicationId("APP-2026-002").orElse(null);
        if (bgvCase == null) {
            bgvCase = new BgvCase();
            bgvCase.setBgvCaseId("BGV-9002");
            bgvCase.setApplicationId("APP-2026-002");
            bgvCase.setVendorCode("AUTHBRIDGE");
            bgvCase.setOverallStatus("AMBER");
            bgvCase = bgvCaseRepository.save(bgvCase);
        }

        if (itemRepository.findByBgvCaseId(bgvCase.getBgvCaseId()).isEmpty()) {
            seedItems(bgvCase.getBgvCaseId(), List.of(
                    new SeedItem("EDUCATION", "GREEN", "DOC-BGV-9002-EDU",
                            "6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b"),
                    new SeedItem("EMPLOYMENT", "AMBER", "DOC-BGV-9002-EMP",
                            "d4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35")
            ));
        }
    }

    private void seedApp5() {
        BgvCase bgvCase = bgvCaseRepository.findByApplicationId("APP-2026-005").orElse(null);
        if (bgvCase == null) {
            bgvCase = new BgvCase();
            bgvCase.setBgvCaseId("BGV-9005");
            bgvCase.setApplicationId("APP-2026-005");
            bgvCase.setVendorCode("AUTHBRIDGE");
            bgvCase.setOverallStatus("RED");
            bgvCase.setCompletedAt(Instant.now());
            bgvCase = bgvCaseRepository.save(bgvCase);
        }

        if (itemRepository.findByBgvCaseId(bgvCase.getBgvCaseId()).isEmpty()) {
            seedItems(bgvCase.getBgvCaseId(), List.of(
                    new SeedItem("EDUCATION", "GREEN", "DOC-BGV-9005-EDU",
                            "e7f6c011776e8db7cd330b54174fd76f7d0216b612387a5ffcfb81e6f0919683"),
                    new SeedItem("EMPLOYMENT", "RED", "DOC-BGV-9005-EMP",
                            "7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451")
            ));
        }
    }

    private void seedItems(String bgvCaseId, List<SeedItem> items) {
        List<BgvReportItem> entities = items.stream().map(seed -> {
            BgvReportItem item = new BgvReportItem();
            item.setBgvCaseId(bgvCaseId);
            item.setCheckType(seed.checkType());
            item.setStatus(seed.status());
            item.setDocId(seed.docId());
            item.setSha256(seed.sha256());
            return item;
        }).toList();
        itemRepository.saveAll(entities);
    }

    private record SeedItem(String checkType, String status, String docId, String sha256) {
    }
}
