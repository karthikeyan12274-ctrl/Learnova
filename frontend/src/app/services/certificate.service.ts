import { Injectable, inject } from '@angular/core';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { DEFAULT_SIGNATURE_ASSET, IssuedCertificate, PlatformService } from './platform.service';

@Injectable({ providedIn: 'root' })
export class CertificateService {
  private platform = inject(PlatformService);

  async qrDataUrl(verifyUrl: string, width = 180): Promise<string> {
    return QRCode.toDataURL(verifyUrl, {
      width,
      margin: 1,
      color: { dark: '#1e1b4b', light: '#ffffff' }
    });
  }

  private async loadImageInfo(src: string): Promise<{ dataUrl: string; width: number; height: number } | null> {
    try {
      let dataUrl = src;
      if (!src.startsWith('data:')) {
        const res = await fetch(src);
        if (!res.ok) return null;
        const blob = await res.blob();
        dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
      }
      const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth || 600, height: img.naturalHeight || 314 });
        img.onerror = err => reject(err);
        img.src = dataUrl;
      });
      return { dataUrl, ...dims };
    } catch {
      return null;
    }
  }

  async downloadPdf(cert: IssuedCertificate): Promise<void> {
    const verifyUrl = `${window.location.origin}/verify/${cert.certificateCode}`;
    const qrImg = await this.qrDataUrl(verifyUrl, 220);

    const signatory = this.platform.getCertificateSignatory();
    const signerName = cert.signatoryName || signatory.name;
    const signerTitle = cert.signatoryTitle || signatory.title;
    const sigSrc = signatory.signatureDataUrl || cert.signatureDataUrl || DEFAULT_SIGNATURE_ASSET;
    const sigInfo = await this.loadImageInfo(sigSrc);

    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();

    // Soft lavender background
    doc.setFillColor(247, 245, 255);
    doc.rect(0, 0, w, h, 'F');

    // Outer & inner decorative borders
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(28, 28, w - 56, h - 56, 12, 12, 'F');
    doc.setDrawColor(91, 69, 232);
    doc.setLineWidth(5);
    doc.roundedRect(28, 28, w - 56, h - 56, 12, 12, 'S');
    doc.setDrawColor(216, 180, 254);
    doc.setLineWidth(1.5);
    doc.roundedRect(42, 42, w - 84, h - 84, 8, 8, 'S');

    // Top brand accent strip
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(109, 40, 217);
    doc.text('LEARNOVA ACADEMY', w / 2, 108, { align: 'center' });

    // Main title
    doc.setFontSize(38);
    doc.setTextColor(30, 27, 75);
    doc.text('Certificate of Completion', w / 2, 166, { align: 'center' });

    // Subtitle
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(14);
    doc.setTextColor(100, 116, 139);
    doc.text('This is proudly presented to', w / 2, 206, { align: 'center' });

    // Recipient name
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(34);
    doc.setTextColor(109, 40, 217);
    doc.text(cert.studentName || cert.studentUser, w / 2, 260, { align: 'center' });

    // Underline under name
    doc.setDrawColor(221, 214, 254);
    doc.setLineWidth(2);
    doc.line(w / 2 - 190, 274, w / 2 + 190, 274);

    // Statement
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(13);
    doc.setTextColor(71, 85, 105);
    doc.text(
      'for completing all video lessons, passing the assessment, and receiving administrator approval for',
      w / 2,
      308,
      { align: 'center' }
    );

    // Course title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    doc.setTextColor(18, 26, 42);
    doc.text(cert.courseTitle, w / 2, 348, { align: 'center' });

    if (cert.scorePercent !== undefined) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(12);
      doc.setTextColor(5, 150, 105);
      doc.text(`Assessment Score: ${cert.scorePercent}%`, w / 2, 374, { align: 'center' });
    }

    // Bottom left: Issue date & code
    const formattedDate = new Date(cert.issuedAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('ISSUED ON', 74, h - 134);
    doc.setFontSize(13);
    doc.setTextColor(18, 26, 42);
    doc.text(formattedDate, 74, h - 116);

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('VERIFICATION ID', 74, h - 88);
    doc.setFontSize(12);
    doc.setTextColor(91, 69, 232);
    doc.text(cert.certificateCode, 74, h - 70);

    // Bottom center: Handwritten E-Signature image + Signed Person Name & Title
    if (sigInfo) {
      const maxW = 148;
      const maxH = 68;
      const ratio = Math.min(maxW / sigInfo.width, maxH / sigInfo.height);
      const drawW = sigInfo.width * ratio;
      const drawH = sigInfo.height * ratio;
      const fmt = sigInfo.dataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      doc.addImage(sigInfo.dataUrl, fmt, w / 2 - drawW / 2, h - 106 - drawH, drawW, drawH);
    }

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(1);
    doc.line(w / 2 - 96, h - 102, w / 2 + 96, h - 102);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(18, 26, 42);
    doc.text(signerName, w / 2, h - 84, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(signerTitle, w / 2, h - 68, { align: 'center' });

    // Bottom right: Embedded QR Code
    doc.addImage(qrImg, 'PNG', w - 166, h - 168, 92, 92);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Scan to verify credential', w - 120, h - 64, { align: 'center' });

    doc.save(`${cert.certificateCode}.pdf`);
  }
}
