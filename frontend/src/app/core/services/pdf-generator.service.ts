import { Injectable } from '@angular/core';

export interface LetterPdfParams {
  candidateName: string;
  candidateId: string;
  role: string;
  department: string;
  entityName: string;
  ctc: string;
  joiningDate: string;
  location?: string;
}

export interface GeneratedPdfResult {
  filename: string;
  docType: 'OFFER_LETTER' | 'APPOINTMENT_LETTER';
  bytes: Uint8Array;
}

/**
 * Pure TypeScript PDF 1.4 generator for Offer Letters and Appointment Letters.
 * Produces valid, downloadable `.pdf` binaries directly in the browser.
 */
@Injectable({ providedIn: 'root' })
export class PdfGeneratorService {
  generateOfferLetterPdf(params: LetterPdfParams): GeneratedPdfResult {
    const lines = [
      `${params.entityName} - OFFER OF EMPLOYMENT`,
      `Ref: OFR/${params.candidateId} | Date: ${new Date().toISOString().slice(0, 10)}`,
      `------------------------------------------------------------------------`,
      `Dear ${params.candidateName},`,
      ``,
      `We are pleased to offer you the position of ${params.role}`,
      `in the ${params.department} department at ${params.entityName}.`,
      ``,
      `Offer Summary:`,
      `  - Candidate ID     : ${params.candidateId}`,
      `  - Designation      : ${params.role}`,
      `  - Work Location    : ${params.location ?? 'Bengaluru (Hybrid)'}`,
      `  - Annual CTC       : ${params.ctc}`,
      `  - Joining Date     : ${params.joiningDate}`,
      ``,
      `This offer is subject to successful completion of Background Verification`,
      `(BGV) and submission of statutory onboarding documents.`,
      ``,
      `Sincerely,`,
      `HR Operations & Talent Acquisition`,
      `${params.entityName}`,
    ];
    const safeName = `${params.candidateId}_${params.candidateName}`.replace(/[^a-zA-Z0-9_-]+/g, '_');
    return {
      filename: `Offer_Letter_${safeName}.pdf`,
      docType: 'OFFER_LETTER',
      bytes: this.buildSinglePagePdf(lines),
    };
  }

  generateAppointmentLetterPdf(params: LetterPdfParams): GeneratedPdfResult {
    const lines = [
      `${params.entityName} - LETTER OF APPOINTMENT`,
      `Ref: APT/${params.candidateId} | Effective: ${params.joiningDate}`,
      `------------------------------------------------------------------------`,
      `Dear ${params.candidateName},`,
      ``,
      `Pursuant to your acceptance of our Offer Letter, you are hereby appointed`,
      `as ${params.role} in ${params.department} with ${params.entityName}.`,
      ``,
      `Terms of Appointment:`,
      `  - Employee / Ref ID : ${params.candidateId}`,
      `  - Employer Entity   : ${params.entityName}`,
      `  - Work Location     : ${params.location ?? 'Bengaluru (Hybrid)'}`,
      `  - Compensation (CTC): ${params.ctc} per annum`,
      `  - Probation Period  : 6 Months from ${params.joiningDate}`,
      ``,
      `You will be governed by the Company Code of Conduct, Information Security,`,
      `and Mutual Non-Disclosure policies as applicable.`,
      ``,
      `Authorized Signatory,`,
      `Human Resources - ${params.entityName}`,
    ];
    const safeName = `${params.candidateId}_${params.candidateName}`.replace(/[^a-zA-Z0-9_-]+/g, '_');
    return {
      filename: `Appointment_Letter_${safeName}.pdf`,
      docType: 'APPOINTMENT_LETTER',
      bytes: this.buildSinglePagePdf(lines),
    };
  }

  downloadPdf(filename: string, bytes: Uint8Array): void {
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    const blob = new Blob([buffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  downloadSummary(filename: string, lines: string[]): void {
    if (lines.length > 44) throw new Error('Report exceeds one page.');
    this.downloadPdf(filename, this.buildSinglePagePdf(lines));
  }

  private escapePdfText(text: string): string {
    return text
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  private buildSinglePagePdf(lines: string[]): Uint8Array {
    const streamLines = ['BT', '/F1 11 Tf', '50 760 Td', '16 TL'];
    for (const line of lines) {
      streamLines.push(`(${this.escapePdfText(line)}) Tj T*`);
    }
    streamLines.push('ET');
    const contentStream = streamLines.join('\n');

    const objects = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
      `4 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    ];

    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [0];
    for (const obj of objects) {
      offsets.push(pdf.length);
      pdf += obj;
    }
    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) {
      bytes[i] = pdf.charCodeAt(i) & 0xff;
    }
    return bytes;
  }
}
