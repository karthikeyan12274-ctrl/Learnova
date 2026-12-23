import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AssessmentSubmission, CertificateSignatory, IssuedCertificate, PlatformService } from '../services/platform.service';
import { CertificateService } from '../services/certificate.service';

@Component({
  standalone: true,
  imports: [RouterLink, FormsModule, CommonModule],
  template: `
    <div class="portal">
      <aside class="sidebar">
        <a routerLink="/" class="brand"><span class="brand-mark">L</span><b>learnova</b></a>
        <span class="side-label">Workspace</span>
        <a routerLink="/student" class="side-link">HOME <span>Overview</span></a>
        <a routerLink="/student/courses" class="side-link">BOOK <span>My Learning</span></a>
        <a routerLink="/student/results" class="side-link active">SCORE <span>Results</span></a>
        <a routerLink="/student/library" class="side-link">FILES <span>Digital Library</span></a>
        <a routerLink="/student/categories" class="side-link">TAG <span>Categories</span></a>
        <a routerLink="/student/settings" class="side-link">SET <span>Settings</span></a>
        <a routerLink="/student/materials" class="side-link">DOCS <span>Materials</span></a>
        <a routerLink="/student" class="logout">EXIT <span>Student home</span></a>
      </aside>
      <section class="portal-main">
        <header class="portal-bar"><b>My performance &amp; certificates</b><div class="bar-actions"><span>Alerts</span><span class="avatar">JD</span></div></header>
        <main class="portal-content">
          <div class="welcome">
            <div>
              <span class="eyebrow">Student portal</span>
              <h1>Your performance</h1>
              <p class="muted">Track your assessment scores, set your official certificate name, and download QR-verified e-certificates.</p>
            </div>
          </div>

          <div class="metrics">
            <div class="metric"><small>Average score</small><strong>{{ avgScore() }}%</strong><em>Across submitted quizzes</em></div>
            <div class="metric"><small>Assessments submitted</small><strong>{{ submissions.length }}</strong><em>{{ pendingCount() }} pending approval</em></div>
            <div class="metric"><small>Certificates earned</small><strong>{{ certificates.length }}</strong><em>Signed PDF credentials</em></div>
            <div class="metric"><small>Learning streak</small><strong>12 days</strong><em>Personal best</em></div>
          </div>

          <section class="panel" *ngIf="certificates.length" style="margin-bottom:18px">
            <div class="panel-head"><h2>Your E-Certificates</h2><span class="pill">{{ certificates.length }} issued</span></div>
            <p class="success-text" *ngIf="nameMessage" style="margin-bottom:10px">{{ nameMessage }}</p>

            <div class="cert-item-wrap" *ngFor="let cert of certificates">
              <div class="cert-row">
                <img *ngIf="qrMap[cert.certificateCode]" [src]="qrMap[cert.certificateCode]" [alt]="cert.certificateCode" class="cert-mini-qr">
                <div class="doc-row-info">
                  <b>{{ cert.courseTitle }}</b>
                  <small>
                    Awarded to <b>{{ cert.studentName }}</b> · {{ cert.issuedAt | date:'mediumDate' }}
                    · Signed by {{ signatory.name }}
                    · <span class="code-text">{{ cert.certificateCode }}</span>
                  </small>
                </div>
                <div class="doc-row-actions">
                  <button type="button" class="button outline small-btn" (click)="startEditName(cert)">Edit name</button>
                  <button type="button" class="button accept-btn small-btn" (click)="download(cert)">Download PDF</button>
                  <a class="button soft small-btn" [routerLink]="['/verify', cert.certificateCode]" target="_blank">Verify</a>
                </div>
              </div>

              <div class="inline-notes-editor" *ngIf="editingCertCode === cert.certificateCode">
                <div class="submission-review-row">
                  <input
                    type="text"
                    class="feedback-input"
                    [(ngModel)]="editingStudentName"
                    placeholder="Enter your full name for this certificate">
                  <button type="button" class="button small-btn" (click)="saveCertName(cert)">Save name</button>
                  <button type="button" class="button outline small-btn" (click)="editingCertCode = null">Cancel</button>
                </div>
              </div>
            </div>
          </section>

          <section class="panel" *ngIf="submissions.length">
            <div class="panel-head"><h2>Your assessment submissions</h2><span class="pill">Live status</span></div>
            <div class="result-row" *ngFor="let s of submissions">
              <div>
                <b>{{ s.courseTitle }}</b>
                <small>{{ s.correctCount }}/{{ s.totalQuestions }} correct · {{ s.submittedAt | date:'medium' }}<span *ngIf="s.feedback"> · Feedback: {{ s.feedback }}</span></small>
              </div>
              <strong>{{ s.scorePercent }}%</strong>
              <span class="status-pill" [class.pending]="s.status==='PENDING'" [class.accepted]="s.status==='ACCEPTED'" [class.rejected]="s.status==='REJECTED'">
                {{ s.status }}
              </span>
            </div>
          </section>

          <section class="panel empty-state" *ngIf="!submissions.length && !certificates.length">
            <h2>No assessment submissions yet</h2>
            <p class="muted">Watch a course video and submit its assessment to earn your signed, QR-verified PDF certificate after Admin approval.</p>
            <a routerLink="/student/courses" class="button">Go to my courses</a>
          </section>
        </main>
      </section>
    </div>
  `
})
export class StudentResultsComponent {
  private service = inject(PlatformService);
  private certService = inject(CertificateService);
  submissions: AssessmentSubmission[] = [];
  certificates: IssuedCertificate[] = [];
  signatory: CertificateSignatory;
  qrMap: Record<string, string> = {};
  editingCertCode: string | null = null;
  editingStudentName = '';
  nameMessage = '';

  constructor() {
    this.signatory = this.service.getCertificateSignatory();
    this.loadData();
  }

  private loadData() {
    const user = (localStorage.getItem('learnova_user') || 'student').toLowerCase();
    this.submissions = this.service.allSubmissions().filter(s => s.studentUser.toLowerCase() === user);
    this.certificates = this.service.allCertificates().filter(c => c.studentUser.toLowerCase() === user);
    for (const c of this.certificates) {
      const url = `${window.location.origin}/verify/${c.certificateCode}`;
      void this.certService.qrDataUrl(url, 96).then(img => this.qrMap[c.certificateCode] = img);
    }
  }

  startEditName(cert: IssuedCertificate) {
    this.editingCertCode = cert.certificateCode;
    this.editingStudentName = cert.studentName;
    this.nameMessage = '';
  }

  saveCertName(cert: IssuedCertificate) {
    const clean = this.editingStudentName.trim();
    if (!clean) return;
    this.service.saveCertificateName(cert.studentUser, clean);
    this.service.updateCertificateStudentName(cert.certificateCode, clean);
    this.editingCertCode = null;
    this.nameMessage = `Certificate name updated to "${clean}". Click Download PDF for the updated certificate.`;
    this.loadData();
  }

  download(cert: IssuedCertificate) {
    void this.certService.downloadPdf(cert);
  }

  avgScore(): number {
    if (!this.submissions.length) return 0;
    const sum = this.submissions.reduce((acc, s) => acc + s.scorePercent, 0);
    return Math.round(sum / this.submissions.length);
  }

  pendingCount(): number {
    return this.submissions.filter(s => s.status === 'PENDING').length;
  }
}
