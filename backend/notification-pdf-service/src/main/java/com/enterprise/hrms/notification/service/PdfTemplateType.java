package com.enterprise.hrms.notification.service;

/**
 * Supported HR PDF document templates rendered via OpenPDF.
 */
public enum PdfTemplateType {

    OFFER_LETTER(
            "Employment Offer Letter",
            "We are pleased to extend an offer of employment with Enterprise HRMS Corp under the terms detailed below."
    ),
    JOINING_LETTER(
            "Employee Joining Letter",
            "Welcome aboard! This joining letter confirms your onboarding date, reporting manager, and work location."
    ),
    APPOINTMENT_LETTER(
            "Formal Appointment Letter",
            "This formal appointment letter sets forth your role, compensation structure, probation period, and statutory benefits."
    ),
    NDA(
            "Non-Disclosure Agreement (NDA)",
            "This Non-Disclosure Agreement governs the protection of confidential, proprietary, and trade-secret information."
    ),
    PAYSLIP(
            "Monthly Salary Payslip",
            "This statement summarizes your gross earnings, statutory deductions (PF/ESI/TDS), and net salary disbursement."
    );

    private final String title;
    private final String bodySummary;

    PdfTemplateType(String title, String bodySummary) {
        this.title = title;
        this.bodySummary = bodySummary;
    }

    public String getTitle() {
        return title;
    }

    public String getBodySummary() {
        return bodySummary;
    }
}
