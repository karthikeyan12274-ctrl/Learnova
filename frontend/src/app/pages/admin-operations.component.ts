import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AssessmentSubmission,
  CourseAssessment,
  CourseAssessmentQuestion,
  LearningItem,
  MAX_ASSESSMENT_QUESTIONS,
  PlatformService,
  SubmissionStatus
} from '../services/platform.service';
import { FileVaultService } from '../services/file-vault.service';
import { DocViewerComponent } from '../components/doc-viewer.component';

@Component({
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule, DocViewerComponent],
  template: `
    <div class="portal">
      <aside class="sidebar">
        <a routerLink="/" class="brand"><span class="brand-mark">L</span><b>learnova <small>STUDIO</small></b></a>
        <span class="side-label">Management</span>
        <a routerLink="/admin" class="side-link">HOME <span>Overview</span></a>
        <a routerLink="/admin/courses" class="side-link">BOOK <span>Courses</span></a>
        <a routerLink="/admin/students" class="side-link">PEOPLE <span>Students</span></a>
        <a routerLink="/admin/categories" class="side-link">TAG <span>Categories</span></a>
        <a routerLink="/admin/materials" class="side-link" [class.active]="!isExamRoute">FILES <span>Learning materials</span></a>
        <a routerLink="/admin/channels" class="side-link">TV <span>Channels</span></a>
        <a routerLink="/admin/examinations" class="side-link" [class.active]="isExamRoute">TEST <span>Examinations</span></a>
        <a routerLink="/admin/analytics" class="side-link">CHART <span>Reports and analytics</span></a>
        <a routerLink="/admin" class="logout">EXIT <span>Admin home</span></a>
      </aside>

      <section class="portal-main">
        <header class="portal-bar">
          <b>{{ isExamRoute ? 'Course assessments & approvals' : 'Admin content studio' }}</b>
          <div class="bar-actions">
            <span>Search</span><span>Alerts</span><span class="avatar admin-avatar">AK</span>
          </div>
        </header>

        <main class="portal-content">
          <div class="welcome">
            <div>
              <span class="eyebrow">Admin portal</span>
              <h1>{{ isExamRoute ? 'Assessments & approvals' : 'Content studio' }}</h1>
              <p class="muted">
                Publish YouTube video chapters with study notes, course assessments (up to 20 MCQ questions per course), and approve student submissions so courses unlock as Completed.
              </p>
            </div>
          </div>

          <!-- Course Assessment Builder (placed first on /admin/examinations) -->
          <section class="panel assessment-builder-panel" id="assessment-builder" [class.builder-top]="isExamRoute">
            <div class="panel-head">
              <div>
                <h2>Course assessment builder</h2>
                <small class="muted">Add multiple-choice questions and options (max {{ maxQuestions }} questions per course). Students must pass and be accepted by Admin to complete the course.</small>
              </div>
              <span class="pill" [class.limit-pill]="currentQuestions().length >= maxQuestions">
                {{ currentQuestions().length }} / {{ maxQuestions }} questions
              </span>
            </div>

            <div class="assessment-meta-grid">
              <label class="form-label">
                Course
                <select [(ngModel)]="assessmentCourse" (ngModelChange)="onAssessmentCourseChange()">
                  <option *ngFor="let name of courseOptions" [value]="name">{{ name }}</option>
                </select>
              </label>
              <label class="form-label">
                Assessment title
                <input [(ngModel)]="assessmentTitle" placeholder="e.g. Modern JavaScript Final Assessment">
              </label>
              <label class="form-label">
                Pass score (%)
                <input type="number" min="1" max="100" [(ngModel)]="assessmentPassPercent">
              </label>
            </div>

            <form class="question-composer" (ngSubmit)="saveQuestion()">
              <label class="form-label">
                {{ editingQuestionId ? 'Edit question' : 'New question' }}
                <textarea class="chapter-notes-input" name="qPrompt" [(ngModel)]="questionPrompt" rows="2" placeholder="Enter your assessment question..."></textarea>
              </label>

              <div class="options-grid">
                <label class="form-label" *ngFor="let letter of optionLetters; let idx = index">
                  Option {{ letter }}
                  <input [name]="'opt' + idx" [attr.name]="'opt' + idx" [(ngModel)]="questionOptions[idx]" [placeholder]="'Enter option ' + letter">
                </label>
              </div>

              <div class="question-submit-row">
                <label class="correct-select">
                  <span>Correct answer:</span>
                  <select name="correctIdx" [(ngModel)]="correctIndex">
                    <option *ngFor="let letter of optionLetters; let idx = index" [ngValue]="idx">Option {{ letter }}</option>
                  </select>
                </label>
                <div class="form-actions" style="margin-top:0">
                  <button
                    type="submit"
                    class="button small-btn"
                    [disabled]="!editingQuestionId && currentQuestions().length >= maxQuestions">
                    {{ editingQuestionId ? 'Update question' : '+ Add question' }}
                  </button>
                  <button type="button" class="button outline small-btn" *ngIf="editingQuestionId" (click)="cancelQuestionEdit()">Cancel</button>
                </div>
              </div>
            </form>

            <p class="error" *ngIf="assessmentError">{{ assessmentError }}</p>
            <p class="success-text" *ngIf="assessmentMessage">{{ assessmentMessage }}</p>

            <div class="question-list" *ngIf="currentQuestions().length; else noQuestions">
              <article class="question-card" *ngFor="let q of currentQuestions(); let qi = index">
                <div class="question-card-head">
                  <b>Q{{ qi + 1 }}. {{ q.prompt }}</b>
                  <div class="doc-row-actions">
                    <button type="button" class="link-btn" (click)="editQuestion(q)">Edit</button>
                    <button type="button" class="danger-link" (click)="deleteQuestion(q.id)">Delete</button>
                  </div>
                </div>
                <div class="question-options-preview">
                  <span
                    *ngFor="let opt of q.options; let oi = index"
                    class="opt-chip"
                    [class.correct-chip]="oi === q.correctIndex">
                    <b>{{ optionLetters[oi] }}.</b> {{ opt }}
                    <span *ngIf="oi === q.correctIndex"> ✓</span>
                  </span>
                </div>
              </article>
            </div>
            <ng-template #noQuestions>
              <p class="muted empty-hint">No questions added for "{{ assessmentCourse }}" yet. Add up to {{ maxQuestions }} MCQ questions above.</p>
            </ng-template>
          </section>

          <!-- Student Assessment Submissions Review Queue -->
          <section class="panel uploaded-docs-panel" id="submissions-queue">
            <div class="panel-head doc-toolbar">
              <div>
                <h2>Student assessment submissions</h2>
                <small class="muted">Accepting a student's assessment marks their course as <b>Completed</b> (once the video is watched).</small>
              </div>
              <div class="filter-pills" style="margin:0">
                <button type="button" class="pill-btn" [class.active]="submissionFilter === 'ALL'" (click)="submissionFilter = 'ALL'">All ({{ submissions.length }})</button>
                <button type="button" class="pill-btn" [class.active]="submissionFilter === 'PENDING'" (click)="submissionFilter = 'PENDING'">Pending ({{ countByStatus('PENDING') }})</button>
                <button type="button" class="pill-btn" [class.active]="submissionFilter === 'ACCEPTED'" (click)="submissionFilter = 'ACCEPTED'">Accepted ({{ countByStatus('ACCEPTED') }})</button>
                <button type="button" class="pill-btn" [class.active]="submissionFilter === 'REJECTED'" (click)="submissionFilter = 'REJECTED'">Rejected ({{ countByStatus('REJECTED') }})</button>
              </div>
            </div>

            <div class="submission-card" *ngFor="let sub of filteredSubmissions()">
              <div class="submission-top">
                <span class="student-avatar">{{ sub.studentUser.slice(0, 2).toUpperCase() }}</span>
                <div class="doc-row-info">
                  <b>{{ sub.studentUser }} — {{ sub.courseTitle }}</b>
                  <small>
                    Score: <b>{{ sub.scorePercent }}%</b> ({{ sub.correctCount }}/{{ sub.totalQuestions }} correct)
                    · {{ sub.passed ? 'Passed threshold' : 'Below threshold' }}
                    · {{ sub.submittedAt | date:'medium' }}
                  </small>
                </div>
                <span
                  class="status-pill"
                  [class.pending]="sub.status === 'PENDING'"
                  [class.accepted]="sub.status === 'ACCEPTED'"
                  [class.rejected]="sub.status === 'REJECTED'">
                  {{ sub.status }}
                </span>
              </div>

              <div class="submission-review-row">
                <input
                  type="text"
                  class="feedback-input name-input"
                  [(ngModel)]="studentNameDrafts[sub.id]"
                  [placeholder]="sub.studentName || 'Student full name on certificate'">
                <input
                  type="text"
                  class="feedback-input"
                  [(ngModel)]="feedbackDrafts[sub.id]"
                  [placeholder]="sub.feedback || 'Optional feedback for student...'">
                <button type="button" class="button accept-btn small-btn" *ngIf="sub.status !== 'ACCEPTED'" (click)="decideSubmission(sub, 'ACCEPTED')">
                  Accept
                </button>
                <button type="button" class="button outline small-btn cancel-btn" *ngIf="sub.status !== 'REJECTED'" (click)="decideSubmission(sub, 'REJECTED')">
                  Reject
                </button>
              </div>
            </div>

            <p class="muted empty-hint" *ngIf="!filteredSubmissions().length">
              No student submissions in this filter yet.
            </p>
          </section>

          <!-- Certificate Authorized Signature & Signatory Settings -->
          <section class="panel uploaded-docs-panel" id="certificate-signature">
            <div class="panel-head">
              <div>
                <h2>Certificate signature &amp; signatory</h2>
                <small class="muted">Configure the authorized person's handwritten signature, name, and title printed on every e-certificate PDF and verification page.</small>
              </div>
              <span class="pill">Active on PDFs</span>
            </div>

            <div class="sig-config-grid">
              <div class="sig-form-fields">
                <label class="form-label">
                  Signed person name
                  <input [(ngModel)]="signatoryName" placeholder="e.g. Madhumitha, PhD">
                </label>
                <label class="form-label">
                  Title / designation
                  <input [(ngModel)]="signatoryTitle" placeholder="e.g. Academic Director">
                </label>
                <div class="form-actions">
                  <input #sigInput type="file" hidden accept="image/png,image/jpeg,image/webp" (change)="uploadSignature($event)">
                  <button type="button" class="button outline small-btn" (click)="sigInput.click()">
                    Upload signature image
                  </button>
                  <button type="button" class="button outline small-btn" (click)="resetSignature()">
                    Reset default
                  </button>
                  <button type="button" class="button small-btn" (click)="saveSignatory()">
                    Save signature settings
                  </button>
                </div>
                <p class="success-text" *ngIf="signatoryMessage">{{ signatoryMessage }}</p>
              </div>

              <div class="sig-preview-card">
                <span class="eyebrow">Certificate preview</span>
                <div class="sig-preview-box">
                  <img *ngIf="signaturePreviewUrl" [src]="signaturePreviewUrl" alt="Authorized signature preview" class="sig-preview-img">
                  <div class="sig-preview-line"></div>
                  <b>{{ signatoryName || 'Madhumitha, PhD' }}</b>
                  <small>{{ signatoryTitle || 'Academic Director' }}</small>
                </div>
              </div>
            </div>
          </section>

          <div class="operation-grid" style="margin-top:18px" *ngIf="!isExamRoute">
            <section class="panel">
              <div class="panel-head"><h2>Add chapter (YouTube video)</h2><span class="operation-icon">01</span></div>
              <label class="form-label">
                Chapter title
                <input [(ngModel)]="chapterTitle" placeholder="e.g. Introduction to JavaScript">
              </label>

              <label class="form-label">
                Course
                <select [(ngModel)]="chapterCourse">
                  <option *ngFor="let name of courseOptions" [value]="name">{{ name }}</option>
                  <option value="__custom__">+ Type a new course name...</option>
                </select>
              </label>

              <label class="form-label" *ngIf="chapterCourse === '__custom__'">
                New course name
                <input [(ngModel)]="customCourseName" placeholder="e.g. System Design Crash Course">
              </label>

              <label class="form-label">
                YouTube lesson URL
                <input [(ngModel)]="videoUrl" placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/...">
              </label>

              <label class="form-label">
                Lesson study notes (optional)
                <textarea class="chapter-notes-input" [(ngModel)]="chapterNotes" rows="3" placeholder="Add key takeaways, formulas, links, or markdown notes students will see under the video..."></textarea>
              </label>

              <div class="yt-preview-box" *ngIf="previewThumbnail()">
                <img [src]="previewThumbnail()" alt="YouTube video thumbnail">
                <div>
                  <b>YouTube video detected</b>
                  <small>Students will watch this video directly inside the course player.</small>
                </div>
              </div>

              <p class="error" *ngIf="chapterError">{{ chapterError }}</p>
              <div class="form-actions">
                <button type="button" class="button" (click)="addChapter()">+ Add chapter</button>
                <button type="button" class="button outline" *ngIf="chapterTitle || videoUrl" (click)="cancelChapter()">Cancel</button>
              </div>
              <p class="success-text" *ngIf="chapterMessage">{{ chapterMessage }}</p>
            </section>

            <section class="panel">
              <div class="panel-head"><h2>Learning materials &amp; library</h2><span class="operation-icon purple">DOCS</span></div>
              <p class="muted small-copy">PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, TXT, MD, CSV, images, video, or audio.</p>
              <div class="form-actions">
                <input #materialInput type="file" hidden [accept]="acceptedTypes" (change)="selectFile($event,'MATERIAL')">
                <button type="button" class="button" [disabled]="uploadingMaterial" (click)="materialInput.click()">
                  {{ uploadingMaterial ? 'Saving...' : '+ Upload material' }}
                </button>
                <input #libraryInput type="file" hidden [accept]="acceptedTypes" (change)="selectFile($event,'LIBRARY')">
                <button type="button" class="button soft" [disabled]="uploadingLibrary" (click)="libraryInput.click()">
                  {{ uploadingLibrary ? 'Saving...' : '+ Upload library doc' }}
                </button>
              </div>
              <p class="file-name" *ngIf="materialName">{{ materialName }}</p>
              <p class="success-text" *ngIf="uploadMessage">{{ uploadMessage }}</p>
              <p class="file-name" *ngIf="libraryName">{{ libraryName }}</p>
              <p class="success-text" *ngIf="libraryMessage">{{ libraryMessage }}</p>
            </section>
          </div>

          <!-- Published YouTube Video Chapters -->
          <section class="panel uploaded-docs-panel" *ngIf="!isExamRoute">
            <div class="panel-head">
              <h2>Published YouTube video chapters</h2>
              <span class="pill">{{ chapters.length }} video(s)</span>
            </div>

            <div class="chapter-item-wrap" *ngFor="let ch of chapters">
              <div class="doc-row">
                <img *ngIf="service.youtubeThumbnail(ch.url)" [src]="service.youtubeThumbnail(ch.url)" [alt]="ch.name" class="yt-mini-thumb">
                <span class="fmt-badge fmt-media" *ngIf="!service.youtubeThumbnail(ch.url)">YT</span>
                <div class="doc-row-info">
                  <b>{{ ch.name }}</b>
                  <small>
                    <span class="type-badge">{{ ch.course || 'Course' }}</span>
                    <span class="notes-tag" *ngIf="ch.notes">Has notes</span>
                    · {{ ch.url }}
                  </small>
                </div>
                <div class="doc-row-actions">
                  <button type="button" class="button outline small-btn" (click)="openChapterNotes(ch)">
                    {{ ch.notes ? 'Edit notes' : '+ Notes' }}
                  </button>
                  <a class="button soft small-btn" [href]="ch.url" target="_blank" rel="noopener">Open YT</a>
                  <button type="button" class="danger-link" (click)="removeItem(ch)">Cancel / Delete</button>
                </div>
              </div>
              <div class="inline-notes-editor" *ngIf="editingChapterKey === chapterKey(ch)">
                <textarea [(ngModel)]="editingChapterNotes" rows="4" placeholder="Write lesson notes, summaries, bullet points, or code examples (**bold**, \`code\`)..."></textarea>
                <div class="form-actions">
                  <button type="button" class="button small-btn" (click)="saveChapterNotes(ch)">Save notes</button>
                  <button type="button" class="button outline small-btn" (click)="editingChapterKey = null">Cancel</button>
                </div>
              </div>
            </div>

            <p class="muted empty-hint" *ngIf="!chapters.length">
              No YouTube video chapters added yet. Paste a YouTube link above so students can stream lessons directly in Learnova.
            </p>
          </section>

          <!-- Uploaded Documents -->
          <section class="panel uploaded-docs-panel" *ngIf="!isExamRoute">
            <div class="panel-head">
              <h2>Uploaded documents &amp; files</h2>
              <span class="pill">{{ uploadedItems.length }} file(s)</span>
            </div>

            <div class="doc-row" *ngFor="let item of uploadedItems">
              <span class="fmt-badge" [class]="vault.describe(item.name, item.mimeType).badgeClass">
                {{ vault.describe(item.name, item.mimeType).label }}
              </span>
              <div class="doc-row-info">
                <b>{{ item.name }}</b>
                <small>
                  {{ item.kind }}
                  <span *ngIf="item.size"> · {{ vault.formatSize(item.size) }}</span>
                  <span *ngIf="item.url"> · Server</span>
                  <span *ngIf="!item.url && item.localId"> · Stored locally</span>
                  <span *ngIf="!item.url && !item.localId" class="warning-text"> · Missing file data (re-upload)</span>
                </small>
              </div>
              <div class="doc-row-actions">
                <button type="button" class="button soft small-btn" (click)="previewItem = item">View</button>
                <button type="button" class="danger-link" (click)="removeItem(item)">Delete</button>
              </div>
            </div>

            <p class="muted empty-hint" *ngIf="!uploadedItems.length">
              No files uploaded yet. Upload a PDF, DOC, slide deck, or image above.
            </p>
          </section>
        </main>
      </section>
    </div>

    <app-doc-viewer [item]="previewItem" (closed)="previewItem = null"></app-doc-viewer>
  `
})
export class AdminOperationsComponent {
  service = inject(PlatformService);
  vault = inject(FileVaultService);
  private route = inject(ActivatedRoute);

  isExamRoute = false;
  maxQuestions = MAX_ASSESSMENT_QUESTIONS;
  optionLetters = ['A', 'B', 'C', 'D'];
  acceptedTypes = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.ods,.rtf,.txt,.md,.csv,.json,.xml,.png,.jpg,.jpeg,.webp,.gif,.svg,.mp4,.webm,.mov,.mp3,.wav,.m4a';

  courseOptions: string[] = [];

  // Assessment builder state
  assessmentCourse = 'Modern JavaScript';
  assessmentTitle = '';
  assessmentPassPercent = 60;
  currentAssessment: CourseAssessment | null = null;
  questionPrompt = '';
  questionOptions = ['', '', '', ''];
  correctIndex = 0;
  editingQuestionId: string | null = null;
  assessmentError = '';
  assessmentMessage = '';

  // Submission review state
  submissions: AssessmentSubmission[] = [];
  submissionFilter: 'ALL' | SubmissionStatus = 'ALL';
  feedbackDrafts: Record<string, string> = {};
  studentNameDrafts: Record<string, string> = {};

  // Certificate signatory state
  signatoryName = '';
  signatoryTitle = '';
  signaturePreviewUrl = '';
  signatoryMessage = '';

  // Chapter state
  chapterTitle = '';
  chapterCourse = 'Modern JavaScript';
  customCourseName = '';
  videoUrl = '';
  chapterNotes = '';
  chapterMessage = '';
  chapterError = '';
  editingChapterKey: string | null = null;
  editingChapterNotes = '';

  materialName = '';
  libraryName = '';
  uploadMessage = '';
  libraryMessage = '';
  uploadingMaterial = false;
  uploadingLibrary = false;

  chapters: LearningItem[] = [];
  uploadedItems: LearningItem[] = [];
  previewItem: LearningItem | null = null;

  constructor() {
    this.route.url.subscribe(segments => {
      this.isExamRoute = segments.some(s => s.path === 'examinations');
    });

    this.courseOptions = this.service.allCourseTitles();
    this.chapterCourse = this.courseOptions[0] || 'Modern JavaScript';
    this.assessmentCourse = this.courseOptions[0] || 'Modern JavaScript';
    this.onAssessmentCourseChange();
    this.loadSignatory();
    this.refreshSubmissions();
    this.refreshLists();

    this.service.adminCourses().subscribe(courses => {
      this.courseOptions = this.service.allCourseTitles(courses);
      if (!this.courseOptions.includes(this.chapterCourse) && this.chapterCourse !== '__custom__') {
        this.chapterCourse = this.courseOptions[0] || 'Modern JavaScript';
      }
      if (!this.courseOptions.includes(this.assessmentCourse)) {
        this.assessmentCourse = this.courseOptions[0] || 'Modern JavaScript';
        this.onAssessmentCourseChange();
      }
    });
  }

  onAssessmentCourseChange() {
    const existing = this.service.getAssessment(this.assessmentCourse);
    this.currentAssessment = existing;
    this.assessmentTitle = existing?.title || `${this.assessmentCourse} Assessment`;
    this.assessmentPassPercent = existing?.passPercent || 60;
    this.cancelQuestionEdit();
    this.assessmentError = '';
    this.assessmentMessage = '';
  }

  currentQuestions(): CourseAssessmentQuestion[] {
    return this.currentAssessment?.questions || [];
  }

  saveQuestion() {
    this.assessmentError = '';
    this.assessmentMessage = '';
    const prompt = this.questionPrompt.trim();
    const options = this.questionOptions.map(o => o.trim());

    if (!prompt) {
      this.assessmentError = 'Enter a question prompt.';
      return;
    }
    if (options.some(o => !o)) {
      this.assessmentError = 'Fill in all 4 options (A, B, C, D).';
      return;
    }

    const existingQuestions = [...this.currentQuestions()];
    if (!this.editingQuestionId && existingQuestions.length >= this.maxQuestions) {
      this.assessmentError = `Maximum ${this.maxQuestions} questions allowed per course.`;
      return;
    }

    let updatedQuestions: CourseAssessmentQuestion[];
    if (this.editingQuestionId) {
      updatedQuestions = existingQuestions.map(q => q.id === this.editingQuestionId
        ? { ...q, prompt, options, correctIndex: this.correctIndex }
        : q);
      this.assessmentMessage = 'Question updated.';
    } else {
      updatedQuestions = [
        ...existingQuestions,
        { id: crypto.randomUUID(), prompt, options, correctIndex: this.correctIndex }
      ];
      this.assessmentMessage = `Question added (${updatedQuestions.length}/${this.maxQuestions}).`;
    }

    this.currentAssessment = this.service.saveAssessment({
      courseSlug: this.service.slugify(this.assessmentCourse),
      courseTitle: this.assessmentCourse,
      title: this.assessmentTitle.trim() || `${this.assessmentCourse} Assessment`,
      passPercent: Math.max(1, Math.min(100, Number(this.assessmentPassPercent) || 60)),
      questions: updatedQuestions,
      updatedAt: new Date().toISOString()
    });
    this.cancelQuestionEdit();
  }

  editQuestion(q: CourseAssessmentQuestion) {
    this.editingQuestionId = q.id;
    this.questionPrompt = q.prompt;
    this.questionOptions = [...q.options, '', '', '', ''].slice(0, 4);
    this.correctIndex = q.correctIndex;
    this.assessmentError = '';
  }

  cancelQuestionEdit() {
    this.editingQuestionId = null;
    this.questionPrompt = '';
    this.questionOptions = ['', '', '', ''];
    this.correctIndex = 0;
  }

  deleteQuestion(questionId: string) {
    if (!this.currentAssessment) return;
    const next = this.currentAssessment.questions.filter(q => q.id !== questionId);
    this.currentAssessment = this.service.saveAssessment({
      ...this.currentAssessment,
      questions: next
    });
    if (this.editingQuestionId === questionId) this.cancelQuestionEdit();
    this.assessmentMessage = `Question removed (${next.length}/${this.maxQuestions}).`;
  }

  refreshSubmissions() {
    this.submissions = this.service.allSubmissions();
    for (const s of this.submissions) {
      if (this.studentNameDrafts[s.id] === undefined && s.studentName) {
        this.studentNameDrafts[s.id] = s.studentName;
      }
    }
  }

  loadSignatory() {
    const cfg = this.service.getCertificateSignatory();
    this.signatoryName = cfg.name;
    this.signatoryTitle = cfg.title;
    this.signaturePreviewUrl = cfg.signatureDataUrl;
  }

  uploadSignature(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    const reader = new FileReader();
    reader.onload = () => {
      this.signaturePreviewUrl = String(reader.result);
      this.signatoryMessage = 'Signature image loaded — click Save signature settings to apply.';
    };
    reader.readAsDataURL(file);
  }

  saveSignatory() {
    const saved = this.service.saveCertificateSignatory({
      name: this.signatoryName,
      title: this.signatoryTitle,
      signatureDataUrl: this.signaturePreviewUrl
    });
    this.signatoryName = saved.name;
    this.signatoryTitle = saved.title;
    this.signaturePreviewUrl = saved.signatureDataUrl;
    this.signatoryMessage = 'Signature & signatory saved for all certificates.';
  }

  resetSignature() {
    const cfg = this.service.resetCertificateSignatory();
    this.signatoryName = cfg.name;
    this.signatoryTitle = cfg.title;
    this.signaturePreviewUrl = cfg.signatureDataUrl;
    this.signatoryMessage = 'Reset to the default authorized signature.';
  }

  countByStatus(status: SubmissionStatus): number {
    return this.submissions.filter(s => s.status === status).length;
  }

  filteredSubmissions(): AssessmentSubmission[] {
    if (this.submissionFilter === 'ALL') return this.submissions;
    return this.submissions.filter(s => s.status === this.submissionFilter);
  }

  decideSubmission(sub: AssessmentSubmission, status: SubmissionStatus) {
    const feedback = this.feedbackDrafts[sub.id];
    const studentName = this.studentNameDrafts[sub.id];
    this.submissions = this.service.reviewSubmission(sub.id, status, feedback, studentName);
    this.assessmentMessage = status === 'ACCEPTED'
      ? `Accepted ${studentName || sub.studentName || sub.studentUser}'s assessment for ${sub.courseTitle}. E-certificate issued with authorized signature.`
      : `Rejected ${sub.studentUser}'s assessment for ${sub.courseTitle}. Student may retake it.`;
  }

  private refreshLists() {
    const all = this.service.studentMaterials();
    this.chapters = all.filter(item => item.kind === 'VIDEO');
    this.uploadedItems = all.filter(item => item.kind === 'MATERIAL' || item.kind === 'LIBRARY');
  }

  previewThumbnail(): string | null {
    return this.service.youtubeThumbnail(this.videoUrl);
  }

  cancelChapter() {
    this.chapterTitle = '';
    this.videoUrl = '';
    this.chapterNotes = '';
    this.customCourseName = '';
    this.chapterError = '';
    this.chapterMessage = '';
  }

  chapterKey(ch: LearningItem): string {
    return ch.id || `${ch.name}::${ch.url || ''}`;
  }

  openChapterNotes(ch: LearningItem) {
    this.editingChapterKey = this.chapterKey(ch);
    this.editingChapterNotes = ch.notes || '';
  }

  saveChapterNotes(ch: LearningItem) {
    const notes = this.editingChapterNotes.trim();
    this.service.updateDemoMaterial(
      existing => (ch.id && existing.id === ch.id) || (!ch.id && existing.name === ch.name && existing.url === ch.url),
      { notes }
    );
    this.editingChapterKey = null;
    this.editingChapterNotes = '';
    this.refreshLists();
    this.chapterMessage = `Notes updated for "${ch.name}".`;
  }

  addChapter() {
    this.chapterError = '';
    this.chapterMessage = '';

    const title = this.chapterTitle.trim();
    const courseName = (this.chapterCourse === '__custom__' ? this.customCourseName : this.chapterCourse).trim();
    const url = this.videoUrl.trim();

    if (!title) {
      this.chapterError = 'Enter a chapter title.';
      return;
    }
    if (!courseName) {
      this.chapterError = 'Select or type a course name.';
      return;
    }
    if (!url || (!this.service.youtubeVideoId(url) && !this.service.youtubePlaylistId(url))) {
      this.chapterError = 'Paste a valid YouTube video or playlist URL (youtube.com/watch?v=... or youtu.be/...).';
      return;
    }

    const courseSlug = this.service.slugify(courseName);
    this.service.saveDemoMaterial({
      id: crypto.randomUUID(),
      name: `${courseName}: ${title}`,
      course: courseName,
      courseSlug,
      kind: 'VIDEO',
      url,
      notes: this.chapterNotes.trim() || undefined,
      createdAt: new Date().toISOString()
    });

    if (this.chapterCourse === '__custom__' && !this.service.localCourses().some(c => c.slug === courseSlug)) {
      this.service.createCourse({
        title: courseName,
        category: 'General',
        description: `Video lessons and study materials for ${courseName}.`,
        published: true,
        courseType: 'Course',
        level: 'Beginner'
      }).subscribe();
      this.courseOptions = this.service.allCourseTitles();
      this.chapterCourse = courseName;
      this.customCourseName = '';
    }

    this.chapterTitle = '';
    this.videoUrl = '';
    this.chapterNotes = '';
    this.refreshLists();
    this.chapterMessage = `Chapter published! Students can now watch "${title}" under ${courseName}.`;
  }

  selectFile(event: Event, kind: 'MATERIAL' | 'LIBRARY') {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';

    const setBusy = (state: boolean) => {
      if (kind === 'MATERIAL') this.uploadingMaterial = state;
      else this.uploadingLibrary = state;
    };
    const setMsg = (msg: string) => {
      if (kind === 'MATERIAL') { this.materialName = file.name; this.uploadMessage = msg; }
      else { this.libraryName = file.name; this.libraryMessage = msg; }
    };

    const inferredMime = file.type || this.vault.describe(file.name).mimeType;
    setBusy(true);
    setMsg('Uploading...');

    this.service.uploadAdminFile(file, kind).subscribe({
      next: res => {
        const entry: LearningItem = {
          id: res.id,
          name: res.fileName || file.name,
          kind: res.kind || kind,
          url: this.service.toAbsoluteUrl(res.url),
          mimeType: res.contentType || inferredMime,
          size: res.size ?? file.size,
          createdAt: new Date().toISOString()
        };
        this.service.saveDemoMaterial(entry);
        this.refreshLists();
        setBusy(false);
        setMsg(`${file.name} uploaded to server and ready to view.`);
      },
      error: async () => {
        const localId = crypto.randomUUID();
        try {
          await this.vault.saveFile(localId, file);
          const entry: LearningItem = {
            id: localId,
            localId,
            name: file.name,
            kind,
            mimeType: inferredMime,
            size: file.size,
            createdAt: new Date().toISOString()
          };
          this.service.saveDemoMaterial(entry);
          this.refreshLists();
          setMsg(`${file.name} saved in browser storage (${this.vault.formatSize(file.size)}) — ready in Docs viewer.`);
        } catch {
          setMsg(`Could not store ${file.name}. Ensure the backend is running or browser storage is available.`);
        } finally {
          setBusy(false);
        }
      }
    });
  }

  async removeItem(item: LearningItem) {
    if (item.localId) {
      await this.vault.deleteFile(item.localId).catch(() => {});
    }
    this.service.removeDemoMaterial(existing =>
      (item.id && existing.id === item.id) ||
      (item.localId && existing.localId === item.localId) ||
      (!item.id && !item.localId && existing.name === item.name && existing.kind === item.kind)
    );
    if (this.previewItem === item) this.previewItem = null;
    this.refreshLists();
  }
}
