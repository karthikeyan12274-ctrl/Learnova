import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { CertificateSignatory, IssuedCertificate, PlatformService } from '../services/platform.service';
import { CertificateService } from '../services/certificate.service';

@Component({
  standalone: true,
  imports: [RouterLink, CommonModule],
  template: `
    <header class="public-nav">
      <a routerLink="/" class="brand"><span class="brand-mark">L</span><b>learnova</b></a>
      <nav>
        <a routerLink="/">Home</a>
        <a routerLink="/courses">Explore courses</a>
      </nav>
    </header>

    <main class="verify-page">
      <section class="panel verify-card" *ngIf="loading">
        <p class="muted">Verifying credential...</p>
      </section>

      <section class="panel verify-card valid" *ngIf="!loading && certificate as cert">
        <div class="verify-seal">✓</div>
        <span class="eyebrow">Public credential verification</span>
        <h1>Verified E-Certificate</h1>
        <p class="muted">This certificate is authentic and was issued by Learnova Academy.</p>

        <div class="verify-details">
          <div>
            <small>Awarded to</small>
            <strong>{{ cert.studentName }}</strong>
          </div>
          <div>
            <small>Course completed</small>
            <strong>{{ cert.courseTitle }}</strong>
          </div>
          <div>
            <small>Issued on</small>
            <strong>{{ cert.issuedAt | date:'longDate' }}</strong>
          </div>
          <div>
            <small>Verification ID</small>
            <strong class="code-text">{{ cert.certificateCode }}</strong>
          </div>
        </div>

        <div class="verify-cred-grid">
          <div class="verify-sig-box">
            <img [src]="signatory.signatureDataUrl" alt="Authorized signature" class="sig-preview-img">
            <div class="sig-preview-line"></div>
            <b>{{ cert.signatoryName || signatory.name }}</b>
            <small>{{ cert.signatoryTitle || signatory.title }}</small>
          </div>

          <div class="verify-qr-row" *ngIf="qrDataUrl" style="margin:0">
            <img [src]="qrDataUrl" alt="Certificate QR code" class="verify-qr">
            <div>
              <b>QR Verification Ready</b>
              <small class="muted">Scan to open this verification page anytime.</small>
            </div>
          </div>
        </div>

        <div class="verify-actions">
          <button type="button" class="button" (click)="download(cert)">Download PDF Certificate</button>
          <a routerLink="/courses" class="button outline">Browse courses</a>
        </div>
      </section>

      <section class="panel verify-card invalid" *ngIf="!loading && !certificate">
        <div class="verify-seal bad">!</div>
        <span class="eyebrow">Verification failed</span>
        <h1>Certificate not found</h1>
        <p class="muted">
          No issued certificate matches <code>{{ code }}</code>. Double-check the verification ID or ask the learner to share their official Learnova verification link.
        </p>
        <a routerLink="/" class="button">Return home</a>
      </section>
    </main>
  `
})
export class VerifyCertificateComponent {
  private route = inject(ActivatedRoute);
  private platform = inject(PlatformService);
  private certService = inject(CertificateService);

  code = '';
  loading = true;
  certificate: IssuedCertificate | null = null;
  signatory: CertificateSignatory;
  qrDataUrl: string | null = null;

  constructor() {
    this.signatory = this.platform.getCertificateSignatory();
    this.route.paramMap.subscribe(params => {
      this.code = params.get('code') || '';
      this.verify(this.code);
    });
  }

  private verify(code: string) {
    this.loading = true;
    this.certificate = null;
    this.qrDataUrl = null;

    this.platform.verifyCertificateApi(code).subscribe({
      next: res => {
        const cert: IssuedCertificate = {
          id: res.certificateCode,
          certificateCode: res.certificateCode,
          studentUser: res.studentName,
          studentName: res.studentName,
          courseSlug: this.platform.slugify(res.courseTitle),
          courseTitle: res.courseTitle,
          issuedAt: res.issuedAt,
          verificationUrl: res.verificationUrl
        };
        this.finish(cert);
      },
      error: () => {
        const local = this.platform.findCertificateByCode(code);
        this.finish(local);
      }
    });
  }

  private finish(cert: IssuedCertificate | null) {
    this.certificate = cert;
    this.loading = false;
    if (cert) {
      const url = `${window.location.origin}/verify/${cert.certificateCode}`;
      void this.certService.qrDataUrl(url, 160).then(img => this.qrDataUrl = img);
    }
  }

  download(cert: IssuedCertificate) {
    void this.certService.downloadPdf(cert);
  }
}
