import { Component, ElementRef, HostListener, ViewChild, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AssessmentSubmission,
  CourseAssessment,
  Flashcard,
  IssuedCertificate,
  LearningItem,
  LessonNote,
  MAX_ASSESSMENT_QUESTIONS,
  PlatformService
} from '../services/platform.service';
import { FileVaultService } from '../services/file-vault.service';
import { CertificateService } from '../services/certificate.service';
import { DocViewerComponent } from '../components/doc-viewer.component';

@Component({
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule, DocViewerComponent],
  template: `
    <div class="lesson-app">
      <header class="lesson-header">
        <a routerLink="/student" class="brand"><span class="brand-mark">L</span><b>learnova</b></a>
        <span>{{ courseTitle }} / {{ title }}</span>
        <div class="header-links">
          <a routerLink="/student/courses">My courses</a>
          <a routerLink="/student">Exit lesson</a>
        </div>
      </header>

      <div class="lesson-body">
        <aside class="lesson-outline">
          <span class="eyebrow">Course contents</span>
          <h2>{{ courseTitle }}</h2>

          <ng-container *ngIf="courseChapters.length; else singleLessonOutline">
            <a
              *ngFor="let ch of courseChapters; let i = index"
              class="outline-item"
              [class.active]="ch.id === activeChapterId"
              [class.done]="isChapterDone(ch.id || String(i + 1))"
              [routerLink]="['/student/learn', courseSlug, ch.id || (i + 1)]">
              {{ (i + 1).toString().padStart(2, '0') }}
              <span>
                {{ displayChapterTitle(ch) }}
                <small>{{ isChapterDone(ch.id || String(i + 1)) ? 'Completed ✓' : 'YouTube video lesson' }}</small>
              </span>
            </a>
          </ng-container>
          <ng-template #singleLessonOutline>
            <a class="outline-item active">01 <span>{{ title }}<small>Active recall lesson</small></span></a>
          </ng-template>

          <div class="study-summary">
            <div class="summary-chip">
              <strong>{{ notes.length }}</strong>
              <small>Notes</small>
            </div>
            <div class="summary-chip">
              <strong>{{ assessment?.questions?.length || 0 }}</strong>
              <small>Quiz Qs</small>
            </div>
            <div class="summary-chip">
              <strong>{{ cards.length }}</strong>
              <small>Cards</small>
            </div>
          </div>
          <span class="sync-pill" [class.local]="localMode">
            {{ localMode ? 'Local preview mode' : 'Synced to server' }}
          </span>
        </aside>

        <main class="lesson-main">
          <div class="video has-media" *ngIf="videoEmbedUrl">
            <iframe
              #ytFrame
              [src]="videoEmbedUrl"
              title="Course lesson video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen>
            </iframe>
          </div>
          <div class="video video-native has-media" *ngIf="!videoEmbedUrl && directVideoUrl">
            <video #htmlVideo [src]="directVideoUrl" controls preload="metadata" (ended)="markVideoWatched(true)"></video>
          </div>
          <div class="video" *ngIf="!videoEmbedUrl && !directVideoUrl">
            <span class="play">PLAY</span>
            <small>Video will appear here once published by your administrator. You can still pin timestamped notes and study flashcards below.</small>
          </div>

          <!-- Completion Requirements Checklist Bar -->
          <div class="completion-bar">
            <div class="step-pill" [class.done]="videoWatched">
              <span>{{ videoWatched ? '✓' : '1' }}</span>
              <div>
                <b>Video lesson</b>
                <small>{{ videoWatched ? 'Watched' : 'Watch video first' }}</small>
              </div>
              <button type="button" class="button outline mini-btn" *ngIf="!videoWatched" (click)="markVideoWatched(true)">
                Mark video watched
              </button>
            </div>

            <div class="step-pill" [class.done]="submission?.status === 'ACCEPTED'" [class.pending]="submission?.status === 'PENDING'" [class.rejected]="submission?.status === 'REJECTED'">
              <span>{{ submission?.status === 'ACCEPTED' ? '✓' : '2' }}</span>
              <div>
                <b>Assessment</b>
                <small>{{ assessmentStepLabel() }}</small>
              </div>
              <button type="button" class="button soft mini-btn" *ngIf="videoWatched && assessment?.questions?.length && (!submission || submission.status === 'REJECTED')" (click)="openAssessmentTab()">
                {{ submission?.status === 'REJECTED' ? 'Retake' : 'Start' }}
              </button>
            </div>

            <div class="step-pill" [class.done]="isCompleted">
              <span>{{ isCompleted ? '✓' : '3' }}</span>
              <div>
                <b>Admin approval</b>
                <small>{{ completionStepLabel() }}</small>
              </div>
            </div>
          </div>

          <div class="lesson-title">
            <div>
              <span class="eyebrow">Course lesson</span>
              <h1>{{ title }}</h1>
            </div>
            <div class="lesson-cta-row">
              <a *ngIf="activeYoutubeUrl" class="button outline small-btn" [href]="activeYoutubeUrl" target="_blank" rel="noopener">
                Open on YouTube
              </a>
              <button type="button" class="button outline small-btn" *ngIf="nextChapter()" (click)="goNextChapter()">
                Next lesson →
              </button>
              <button
                type="button"
                class="button completion-btn"
                [class.completed-btn]="isCompleted"
                [class.pending-btn]="submission?.status === 'PENDING' && videoWatched"
                [disabled]="isCompleted || (videoWatched && (!assessment?.questions?.length || submission?.status === 'PENDING'))"
                (click)="onCompletionAction()">
                {{ completionButtonLabel() }}
              </button>
            </div>
          </div>
          <p class="lesson-description">
            Completion unlocks automatically once you finish the video, submit the course assessment, and your administrator accepts your submission.
          </p>

          <div class="lesson-tabs" role="tablist">
            <button type="button" class="tab-btn" [class.active]="activeTab === 'notes'" (click)="activeTab = 'notes'">
              Timestamped notes <span class="tab-count">{{ notes.length }}</span>
            </button>
            <button type="button" class="tab-btn" [class.active]="activeTab === 'assessment'" (click)="activeTab = 'assessment'">
              Assessment
              <span class="tab-count" [class.due]="submission?.status !== 'ACCEPTED' && (assessment?.questions?.length || 0) > 0">
                {{ assessment?.questions?.length || 0 }}/{{ maxQuestions }}
              </span>
            </button>
            <button type="button" class="tab-btn" [class.active]="activeTab === 'flashcards'" (click)="activeTab = 'flashcards'">
              Flashcards <span class="tab-count due" *ngIf="dueCards.length">{{ dueCards.length }} due</span>
            </button>
            <button type="button" class="tab-btn" [class.active]="activeTab === 'resources'" (click)="activeTab = 'resources'">
              Resources <span class="tab-count">{{ materials.length }}</span>
            </button>
          </div>

          <p class="feedback-banner" *ngIf="statusMessage">{{ statusMessage }}</p>

          <!-- Assessment Tab -->
          <section class="notes study-panel" *ngIf="activeTab === 'assessment'">
            <div class="panel-head">
              <div>
                <h2>{{ assessment?.title || (courseTitle + ' Assessment') }}</h2>
                <small class="muted" *ngIf="assessment?.questions?.length">
                  {{ assessment!.questions.length }} question(s) (max {{ maxQuestions }}) · Pass mark {{ assessment!.passPercent }}% · Requires Admin acceptance
                </small>
              </div>
              <span
                class="status-pill"
                *ngIf="submission"
                [class.pending]="submission.status === 'PENDING'"
                [class.accepted]="submission.status === 'ACCEPTED'"
                [class.rejected]="submission.status === 'REJECTED'">
                {{ submission.status }}
              </span>
            </div>

            <!-- Status banners -->
            <div class="assessment-banner accepted" *ngIf="isCompleted">
              <b>Assessment accepted — Course Completed!</b>
              <span>Your score: {{ submission!.scorePercent }}% ({{ submission!.correctCount }}/{{ submission!.totalQuestions }} correct).</span>
              <small *ngIf="submission?.feedback">Admin feedback: {{ submission!.feedback }}</small>
              <div class="cert-inline-actions" *ngIf="certificate as cert">
                <button type="button" class="button accept-btn small-btn" (click)="downloadCertificate(cert)">
                  Download Certificate (PDF)
                </button>
                <a class="button outline small-btn" [routerLink]="['/verify', cert.certificateCode]" target="_blank">
                  Verify ({{ cert.certificateCode }})
                </a>
              </div>
            </div>

            <div class="assessment-banner pending" *ngIf="submission?.status === 'PENDING'">
              <b>Submitted — Waiting for Admin approval</b>
              <span>You scored {{ submission!.scorePercent }}% ({{ submission!.correctCount }}/{{ submission!.totalQuestions }} correct). Once your administrator clicks Accept, this course will be marked <b>Completed</b>.</span>
            </div>

            <div class="assessment-banner accepted" *ngIf="submission?.status === 'ACCEPTED' && !videoWatched">
              <b>Assessment accepted! Finish watching the video to complete this lesson.</b>
              <span>You scored {{ submission!.scorePercent }}% ({{ submission!.correctCount }}/{{ submission!.totalQuestions }} correct).</span>
            </div>

            <div class="assessment-banner rejected" *ngIf="submission?.status === 'REJECTED' && !retaking">
              <b>Assessment rejected — Please retake</b>
              <span>Previous score: {{ submission!.scorePercent }}% ({{ submission!.correctCount }}/{{ submission!.totalQuestions }} correct).</span>
              <small *ngIf="submission?.feedback">Admin feedback: {{ submission!.feedback }}</small>
              <button type="button" class="button small-btn" (click)="startRetake()">Retake assessment</button>
            </div>

            <!-- Locked until video watched -->
            <div class="assessment-locked" *ngIf="!videoWatched && (!submission || submission.status === 'REJECTED')">
              <h3>Finish watching the video first</h3>
              <p class="muted">Watch the lesson video above (or click <b>Mark video watched</b>) to unlock the course assessment.</p>
              <button type="button" class="button soft small-btn" (click)="markVideoWatched(true)">Mark video watched</button>
            </div>

            <!-- No assessment published yet -->
            <div class="assessment-locked" *ngIf="!assessment?.questions?.length">
              <h3>No assessment published yet</h3>
              <p class="muted">Your administrator hasn't added questions for this course yet. Once published, you can take it here to complete the course.</p>
            </div>

            <!-- Quiz Form -->
            <form
              class="quiz-form"
              *ngIf="videoWatched && assessment?.questions?.length && (!submission || (submission.status === 'REJECTED' && retaking))"
              (ngSubmit)="submitAssessment()">
              <article class="quiz-question-card" *ngFor="let q of assessment!.questions; let qi = index">
                <p class="quiz-prompt"><b>Q{{ qi + 1 }}.</b> {{ q.prompt }}</p>
                <div class="quiz-options">
                  <label
                    class="quiz-option"
                    *ngFor="let opt of q.options; let oi = index"
                    [class.selected]="selectedAnswers[q.id] === oi">
                    <input
                      type="radio"
                      [name]="'q_' + q.id"
                      [value]="oi"
                      [checked]="selectedAnswers[q.id] === oi"
                      (change)="selectedAnswers[q.id] = oi">
                    <span class="opt-letter">{{ optionLetters[oi] }}</span>
                    <span>{{ opt }}</span>
                  </label>
                </div>
              </article>

              <div class="cert-name-box">
                <label class="form-label" style="margin:0">
                  <span>Full name to print on your E-Certificate</span>
                  <input
                    type="text"
                    name="studentCertName"
                    [(ngModel)]="studentCertName"
                    placeholder="e.g. Karthikeyan S">
                </label>
                <small class="muted">You can enter your full official name here (or update it later from My Results).</small>
              </div>

              <p class="error" *ngIf="quizError">{{ quizError }}</p>
              <div class="composer-actions">
                <small class="muted">{{ answeredCount() }} / {{ assessment!.questions.length }} answered</small>
                <button type="submit" class="button" [disabled]="answeredCount() < assessment!.questions.length">
                  Submit assessment for approval
                </button>
              </div>
            </form>
          </section>

          <!-- Timestamped Notes Tab -->
          <section class="notes study-panel" *ngIf="activeTab === 'notes'">
            <div class="instructor-notes-card" *ngIf="instructorNotes">
              <div class="panel-head">
                <div class="notes-head-title">
                  <span class="type-badge">Lesson notes</span>
                  <h2>Study notes from your instructor</h2>
                </div>
                <button type="button" class="button soft small-btn" (click)="copyInstructorNotesToFlashcard()">
                  Make flashcard
                </button>
              </div>
              <div class="formatted-notes" [innerHTML]="formatMarkdown(instructorNotes)"></div>
            </div>

            <div class="panel-head">
              <h2>{{ editingNoteId ? 'Edit timestamped note' : 'Add timestamped note' }}</h2>
              <div class="notes-head-actions">
                <button type="button" class="button outline small-btn" *ngIf="notes.length || instructorNotes" (click)="exportNotes()">
                  Download notes (.md)
                </button>
                <button type="button" class="close-button" *ngIf="editingNoteId" (click)="cancelNoteEdit()">Cancel edit</button>
              </div>
            </div>

            <form class="note-composer" (ngSubmit)="saveNote()">
              <div class="time-row">
                <label class="time-field">
                  <span>Timestamp (mm:ss)</span>
                  <input type="text" name="noteTime" [(ngModel)]="noteTimeInput" placeholder="01:30" />
                </label>
                <button type="button" class="button soft small-btn" *ngIf="directVideoUrl" (click)="captureCurrentTime()">
                  Use current time
                </button>
                <button type="button" class="button outline small-btn" (click)="nudgeTime(-15)">-15s</button>
                <button type="button" class="button outline small-btn" (click)="nudgeTime(15)">+15s</button>
              </div>
              <textarea
                name="noteContent"
                [(ngModel)]="noteContent"
                rows="3"
                placeholder="Write a key takeaway, formula, or question pinned to this moment (markdown supported)..."></textarea>
              <div class="composer-actions">
                <small class="muted" *ngIf="lastSeekLabel">{{ lastSeekLabel }}</small>
                <button type="submit" class="button small-btn" [disabled]="!noteContent.trim() || savingNote">
                  {{ savingNote ? 'Saving...' : (editingNoteId ? 'Update note' : 'Save note') }}
                </button>
              </div>
            </form>

            <div class="note-list" *ngIf="notes.length; else emptyNotes">
              <article class="note-card" *ngFor="let note of notes">
                <button type="button" class="timestamp-pill" (click)="seekTo(note.timestampSeconds)" title="Jump to timestamp">
                  {{ formatTime(note.timestampSeconds) }}
                </button>
                <div class="note-body">
                  <div class="formatted-notes" [innerHTML]="formatMarkdown(note.content)"></div>
                  <div class="note-actions">
                    <button type="button" (click)="turnNoteIntoCard(note)">Make flashcard</button>
                    <button type="button" (click)="editNote(note)">Edit</button>
                    <button type="button" class="danger-link" (click)="removeNote(note)">Delete</button>
                  </div>
                </div>
              </article>
            </div>
            <ng-template #emptyNotes>
              <p class="muted empty-hint">No notes yet for this lesson. Pin your first takeaway above.</p>
            </ng-template>
          </section>

          <!-- Spaced Repetition Flashcards Tab -->
          <section class="notes study-panel" *ngIf="activeTab === 'flashcards'">
            <div class="panel-head">
              <h2>Spaced repetition (SM-2)</h2>
              <div class="mode-switch">
                <button type="button" class="pill-btn" [class.active]="flashcardMode === 'review'" (click)="flashcardMode = 'review'; showAnswer = false">
                  Review ({{ dueCards.length }})
                </button>
                <button type="button" class="pill-btn" [class.active]="flashcardMode === 'manage'" (click)="flashcardMode = 'manage'">
                  Manage ({{ cards.length }})
                </button>
              </div>
            </div>

            <div *ngIf="flashcardMode === 'review'">
              <div class="review-card" *ngIf="currentDueCard as card; else allCaughtUp">
                <span class="eyebrow">Active recall · Ease {{ card.easeFactor | number:'1.2-2' }} · Rep {{ card.repetitions }}</span>
                <h3 class="card-front">{{ card.front }}</h3>

                <div class="card-back" *ngIf="showAnswer">
                  <span class="eyebrow">Answer</span>
                  <p>{{ card.back }}</p>
                </div>

                <div class="review-controls" *ngIf="!showAnswer">
                  <button type="button" class="button" (click)="showAnswer = true">Show answer</button>
                </div>

                <div class="rating-grid" *ngIf="showAnswer">
                  <button type="button" class="rate-btn again" (click)="rateCard(card, 1)">
                    <b>Again</b><small>Reset · 1d</small>
                  </button>
                  <button type="button" class="rate-btn hard" (click)="rateCard(card, 3)">
                    <b>Hard</b><small>{{ previewInterval(card, 3) }}d</small>
                  </button>
                  <button type="button" class="rate-btn good" (click)="rateCard(card, 4)">
                    <b>Good</b><small>{{ previewInterval(card, 4) }}d</small>
                  </button>
                  <button type="button" class="rate-btn easy" (click)="rateCard(card, 5)">
                    <b>Easy</b><small>{{ previewInterval(card, 5) }}d</small>
                  </button>
                </div>
              </div>
              <ng-template #allCaughtUp>
                <div class="caught-up">
                  <h3>All caught up!</h3>
                  <p class="muted">No flashcards are due right now for this lesson. Add more cards or generate them from your notes.</p>
                  <button type="button" class="button soft small-btn" (click)="flashcardMode = 'manage'">Manage flashcards</button>
                </div>
              </ng-template>
            </div>

            <div *ngIf="flashcardMode === 'manage'">
              <form class="card-composer" (ngSubmit)="addFlashcard()">
                <label class="form-label">
                  <span>Question (front)</span>
                  <input type="text" name="cardFront" [(ngModel)]="cardFront" maxlength="500" placeholder="What problem does spaced repetition solve?" />
                </label>
                <label class="form-label">
                  <span>Answer (back)</span>
                  <textarea name="cardBack" [(ngModel)]="cardBack" rows="2" placeholder="It schedules reviews right before you are likely to forget."></textarea>
                </label>
                <div class="composer-actions">
                  <button type="submit" class="button small-btn" [disabled]="!cardFront.trim() || !cardBack.trim() || savingCard">
                    {{ savingCard ? 'Adding...' : 'Add flashcard' }}
                  </button>
                  <button type="button" class="button outline small-btn" [disabled]="generatingCards" (click)="generateFromNotes()">
                    {{ generatingCards ? 'Generating...' : 'AI generate from notes' }}
                  </button>
                </div>
              </form>

              <p class="error" *ngIf="aiError">{{ aiError }}</p>

              <div class="flashcard-list" *ngIf="cards.length; else emptyCards">
                <article class="flashcard-row" *ngFor="let card of cards">
                  <div>
                    <strong>{{ card.front }}</strong>
                    <p>{{ card.back }}</p>
                    <small>
                      {{ isDue(card) ? 'Due now' : 'Next: ' + (card.nextReviewAt | date:'mediumDate') }}
                      · Interval {{ card.intervalDays }}d · Ease {{ card.easeFactor | number:'1.2-2' }} · Lapses {{ card.lapses }}
                    </small>
                  </div>
                  <button type="button" class="danger-link" (click)="removeCard(card)">Delete</button>
                </article>
              </div>
              <ng-template #emptyCards>
                <p class="muted empty-hint">No flashcards yet. Add one manually, promote a timestamped note, or generate with AI.</p>
              </ng-template>
            </div>
          </section>

          <!-- Resources Tab -->
          <section class="notes study-panel" *ngIf="activeTab === 'resources'">
            <h2>Course materials &amp; docs</h2>
            <div *ngIf="materials.length; else emptyMaterials">
              <div class="doc-row" *ngFor="let item of materials">
                <span class="fmt-badge" [class]="vault.describe(item.name, item.mimeType).badgeClass">
                  {{ vault.describe(item.name, item.mimeType).label }}
                </span>
                <div class="doc-row-info">
                  <b>{{ item.name }}</b>
                  <small>{{ item.kind }}<span *ngIf="item.size"> · {{ vault.formatSize(item.size) }}</span></small>
                </div>
                <div class="doc-row-actions">
                  <button type="button" class="button soft small-btn" (click)="previewDoc = item">View doc</button>
                </div>
              </div>
            </div>
            <ng-template #emptyMaterials>
              <p class="muted">Use the course materials and Digital Library to access PDFs and study docs.</p>
            </ng-template>
          </section>
        </main>
      </div>
    </div>

    <app-doc-viewer [item]="previewDoc" (closed)="previewDoc = null"></app-doc-viewer>
  `
})
export class LessonComponent {
  @ViewChild('ytFrame') ytFrame?: ElementRef<HTMLIFrameElement>;
  @ViewChild('htmlVideo') htmlVideo?: ElementRef<HTMLVideoElement>;

  private service = inject(PlatformService);
  private sanitizer = inject(DomSanitizer);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private certService = inject(CertificateService);
  vault = inject(FileVaultService);
  protected readonly String = String;
  readonly maxQuestions = MAX_ASSESSMENT_QUESTIONS;
  readonly optionLetters = ['A', 'B', 'C', 'D'];

  certificate: IssuedCertificate | null = null;

  courseSlug = 'course';
  courseTitle = 'Course';
  lessonKey = '1';
  title = 'Course lesson';
  instructorNotes = '';
  previewDoc: LearningItem | null = null;
  activeChapterId: string | null = null;
  activeYoutubeUrl: string | null = null;
  courseChapters: LearningItem[] = [];
  videoEmbedUrl: SafeResourceUrl | null = null;
  directVideoUrl: string | null = null;
  materials: LearningItem[] = [];

  // Gated completion state
  videoWatched = false;
  assessment: CourseAssessment | null = null;
  submission: AssessmentSubmission | null = null;
  selectedAnswers: Record<string, number> = {};
  studentCertName = '';
  retaking = false;
  quizError = '';

  activeTab: 'notes' | 'assessment' | 'flashcards' | 'resources' = 'notes';
  flashcardMode: 'review' | 'manage' = 'review';
  localMode = false;
  statusMessage = '';
  lastSeekLabel = '';
  aiError = '';

  notes: LessonNote[] = [];
  noteTimeInput = '00:00';
  noteContent = '';
  editingNoteId: string | null = null;
  savingNote = false;

  cards: Flashcard[] = [];
  cardFront = '';
  cardBack = '';
  sourceNoteId: string | null = null;
  savingCard = false;
  generatingCards = false;
  showAnswer = false;

  constructor() {
    this.route.paramMap.subscribe(params => {
      this.courseSlug = params.get('course') || 'course';
      this.lessonKey = params.get('lesson') || '1';
      this.courseTitle = this.humanize(this.courseSlug);
      this.loadMedia();
      this.loadCompletionState();
      this.loadNotes();
      this.loadFlashcards();
    });
  }

  // Listen for YouTube IFrame API ended event (info === 0)
  @HostListener('window:message', ['$event'])
  onWindowMessage(event: MessageEvent) {
    if (typeof event.data !== 'string' || !event.data.includes('youtube')) return;
    try {
      const data = JSON.parse(event.data) as { event?: string; info?: number | { playerState?: number } };
      if (data.event === 'onStateChange' && data.info === 0) {
        this.markVideoWatched(true);
      } else if (data.event === 'infoDelivery' && typeof data.info === 'object' && data.info?.playerState === 0) {
        this.markVideoWatched(true);
      }
    } catch {}
  }

  get isCompleted(): boolean {
    return this.videoWatched && this.submission?.status === 'ACCEPTED';
  }

  get dueCards(): Flashcard[] {
    const now = Date.now();
    return this.cards.filter(c => new Date(c.nextReviewAt).getTime() <= now);
  }

  get currentDueCard(): Flashcard | null {
    return this.dueCards[0] ?? null;
  }

  private loadCompletionState() {
    const key = this.activeChapterId || this.lessonKey;
    this.videoWatched = this.service.isVideoWatched(this.courseSlug, key);
    this.assessment = this.service.getAssessment(this.courseSlug) || this.service.getAssessment(this.courseTitle);
    this.submission = this.service.latestSubmission(this.courseSlug) || this.service.latestSubmission(this.courseTitle);
    this.certificate = this.service.certificateForCourse(this.courseSlug) || this.service.certificateForCourse(this.courseTitle);
    if (this.isCompleted && !this.certificate) {
      this.certificate = this.service.issueCertificateLocal(
        this.submission!.studentUser,
        this.courseSlug,
        this.courseTitle,
        this.submission!.scorePercent
      );
    }
    this.selectedAnswers = {};
    this.studentCertName = this.service.savedCertificateName() || this.certificate?.studentName || '';
    this.retaking = false;
    this.quizError = '';
  }

  downloadCertificate(cert: IssuedCertificate) {
    void this.certService.downloadPdf(cert);
  }

  markVideoWatched(watched: boolean) {
    const key = this.activeChapterId || this.lessonKey;
    this.videoWatched = watched;
    this.service.setVideoWatched(this.courseSlug, key, watched);
    this.statusMessage = this.assessment?.questions?.length
      ? 'Video completed! Next step: complete the Assessment tab for Admin approval.'
      : 'Video marked as watched. Waiting for Admin to publish the course assessment.';
  }

  openAssessmentTab() {
    this.activeTab = 'assessment';
  }

  assessmentStepLabel(): string {
    if (!this.assessment?.questions?.length) return 'Awaiting Admin quiz';
    if (!this.submission) return 'Not submitted yet';
    if (this.submission.status === 'PENDING') return `Submitted (${this.submission.scorePercent}%)`;
    if (this.submission.status === 'ACCEPTED') return `Accepted (${this.submission.scorePercent}%)`;
    return `Rejected — retake`;
  }

  completionStepLabel(): string {
    if (this.isCompleted) return 'Completed ✓';
    if (this.submission?.status === 'PENDING') return 'Pending Admin review';
    if (this.submission?.status === 'REJECTED') return 'Retake assessment';
    return 'Locked until approved';
  }

  completionButtonLabel(): string {
    if (this.isCompleted) return '✓ Completed';
    if (!this.videoWatched) return 'Watch video first';
    if (!this.assessment?.questions?.length) return 'Awaiting assessment';
    if (this.submission?.status === 'PENDING') return 'Pending approval';
    if (this.submission?.status === 'REJECTED') return 'Retake assessment';
    return 'Take assessment';
  }

  onCompletionAction() {
    if (this.isCompleted) return;
    if (!this.videoWatched) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      this.statusMessage = 'Finish watching the video first, then complete the Assessment.';
      return;
    }
    this.activeTab = 'assessment';
    if (this.submission?.status === 'REJECTED') {
      this.startRetake();
    }
  }

  answeredCount(): number {
    if (!this.assessment) return 0;
    return this.assessment.questions.filter(q => this.selectedAnswers[q.id] !== undefined).length;
  }

  startRetake() {
    this.selectedAnswers = {};
    this.retaking = true;
    this.quizError = '';
  }

  submitAssessment() {
    if (!this.assessment || !this.assessment.questions.length) return;
    if (this.answeredCount() < this.assessment.questions.length) {
      this.quizError = 'Please answer every question before submitting.';
      return;
    }
    this.quizError = '';
    this.submission = this.service.submitAssessment(this.assessment, this.selectedAnswers, undefined, this.studentCertName);
    this.retaking = false;
    this.statusMessage = `Assessment submitted (${this.submission.scorePercent}%). Waiting for Admin to accept so this course is marked Completed.`;
  }

  private loadMedia() {
    const all = this.service.studentMaterials();
    this.materials = all.filter(x => x.kind === 'MATERIAL' || x.kind === 'LIBRARY');

    this.courseChapters = this.service.chaptersForCourse(this.courseSlug);
    if (!this.courseChapters.length) {
      this.courseChapters = this.service.chaptersForCourse(this.courseTitle);
    }

    let selected = this.courseChapters.find(ch => ch.id === this.lessonKey);
    if (!selected && /^\d+$/.test(this.lessonKey)) {
      const idx = Math.max(0, Number(this.lessonKey) - 1);
      selected = this.courseChapters[idx];
    }
    if (!selected && this.courseChapters.length) {
      selected = this.courseChapters[0];
    }
    if (!selected) {
      selected = this.service.videoChapters()[0];
    }

    if (!selected?.url) {
      this.title = this.humanize(this.lessonKey);
      this.instructorNotes = '';
      this.activeChapterId = null;
      this.activeYoutubeUrl = null;
      this.videoEmbedUrl = null;
      this.directVideoUrl = null;
      return;
    }

    this.activeChapterId = selected.id || null;
    this.title = this.displayChapterTitle(selected);
    this.instructorNotes = (selected.notes || '').trim();
    if (selected.course) this.courseTitle = selected.course;

    if (this.service.youtubeVideoId(selected.url) || this.service.youtubePlaylistId(selected.url)) {
      this.activeYoutubeUrl = selected.url;
      this.videoEmbedUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.service.youtubeEmbedUrl(selected.url));
      this.directVideoUrl = null;
    } else {
      this.activeYoutubeUrl = null;
      this.directVideoUrl = selected.url;
      this.videoEmbedUrl = null;
    }
  }

  displayChapterTitle(item: LearningItem): string {
    if (item.course && item.name.startsWith(item.course + ':')) {
      return item.name.slice(item.course.length + 1).trim();
    }
    return item.name.includes(':') ? item.name.split(':').slice(1).join(':').trim() : item.name;
  }

  nextChapter(): LearningItem | null {
    if (this.courseChapters.length < 2) return null;
    const idx = this.courseChapters.findIndex(ch => ch.id === this.activeChapterId);
    if (idx >= 0 && idx + 1 < this.courseChapters.length) {
      return this.courseChapters[idx + 1];
    }
    return null;
  }

  goNextChapter() {
    const next = this.nextChapter();
    if (!next) return;
    const idx = this.courseChapters.indexOf(next);
    void this.router.navigate(['/student/learn', this.courseSlug, next.id || String(idx + 1)]);
  }

  isChapterDone(lessonKey: string): boolean {
    return this.service.isCourseFullyCompleted(this.courseSlug, lessonKey);
  }

  seekTo(seconds: number) {
    const target = Math.max(0, Math.floor(seconds));
    this.noteTimeInput = this.formatTime(target);
    if (this.htmlVideo?.nativeElement) {
      this.htmlVideo.nativeElement.currentTime = target;
      void this.htmlVideo.nativeElement.play().catch(() => {});
      this.lastSeekLabel = `Jumped to ${this.formatTime(target)}.`;
      return;
    }
    if (this.ytFrame?.nativeElement?.contentWindow) {
      this.ytFrame.nativeElement.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'seekTo', args: [target, true] }),
        '*'
      );
      this.lastSeekLabel = `Sent seek to ${this.formatTime(target)}.`;
      return;
    }
    this.lastSeekLabel = `Pinned timestamp ${this.formatTime(target)}.`;
  }

  captureCurrentTime() {
    if (this.htmlVideo?.nativeElement) {
      this.noteTimeInput = this.formatTime(Math.floor(this.htmlVideo.nativeElement.currentTime));
    }
  }

  nudgeTime(deltaSeconds: number) {
    const next = Math.max(0, this.parseTime(this.noteTimeInput) + deltaSeconds);
    this.noteTimeInput = this.formatTime(next);
  }

  formatTime(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  parseTime(value: string): number {
    const trimmed = (value || '').trim();
    if (!trimmed) return 0;
    if (/^\d+$/.test(trimmed)) return Math.max(0, Number(trimmed));
    const parts = trimmed.split(':').map(p => Number(p));
    if (parts.some(n => Number.isNaN(n) || n < 0)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  }

  loadNotes() {
    this.service.lessonNotes(this.courseSlug, this.lessonKey).subscribe({
      next: rows => {
        this.notes = rows;
        this.localMode = false;
      },
      error: () => {
        this.localMode = true;
        this.notes = this.readLocal<LessonNote[]>(this.notesStorageKey(), []);
      }
    });
  }

  saveNote() {
    const content = this.noteContent.trim();
    if (!content) return;
    const timestampSeconds = this.parseTime(this.noteTimeInput);
    this.savingNote = true;
    this.statusMessage = '';

    if (this.editingNoteId) {
      const id = this.editingNoteId;
      this.service.updateLessonNote(id, { timestampSeconds, content }).subscribe({
        next: updated => {
          this.notes = this.sortNotes(this.notes.map(n => n.id === id ? updated : n));
          this.resetNoteForm('Note updated.');
        },
        error: () => {
          this.localMode = true;
          this.notes = this.sortNotes(this.notes.map(n => n.id === id
            ? { ...n, timestampSeconds, content, updatedAt: new Date().toISOString() }
            : n));
          this.writeLocal(this.notesStorageKey(), this.notes);
          this.resetNoteForm('Note updated locally.');
        }
      });
      return;
    }

    this.service.createLessonNote({ courseSlug: this.courseSlug, lessonKey: this.lessonKey, timestampSeconds, content }).subscribe({
      next: created => {
        this.notes = this.sortNotes([...this.notes, created]);
        this.resetNoteForm('Timestamped note saved.');
      },
      error: () => {
        this.localMode = true;
        const now = new Date().toISOString();
        const localNote: LessonNote = {
          id: crypto.randomUUID(),
          courseSlug: this.courseSlug,
          lessonKey: this.lessonKey,
          timestampSeconds,
          content,
          createdAt: now,
          updatedAt: now
        };
        this.notes = this.sortNotes([...this.notes, localNote]);
        this.writeLocal(this.notesStorageKey(), this.notes);
        this.resetNoteForm('Saved in local preview mode.');
      }
    });
  }

  editNote(note: LessonNote) {
    this.editingNoteId = note.id;
    this.noteTimeInput = this.formatTime(note.timestampSeconds);
    this.noteContent = note.content;
  }

  cancelNoteEdit() {
    this.editingNoteId = null;
    this.noteContent = '';
  }

  removeNote(note: LessonNote) {
    this.service.deleteLessonNote(note.id).subscribe({
      next: () => {
        this.notes = this.notes.filter(n => n.id !== note.id);
        this.statusMessage = 'Note deleted.';
      },
      error: () => {
        this.localMode = true;
        this.notes = this.notes.filter(n => n.id !== note.id);
        this.writeLocal(this.notesStorageKey(), this.notes);
        this.statusMessage = 'Note deleted locally.';
      }
    });
  }

  turnNoteIntoCard(note: LessonNote) {
    this.activeTab = 'flashcards';
    this.flashcardMode = 'manage';
    this.cardFront = `Key point at ${this.formatTime(note.timestampSeconds)} in ${this.title}`;
    this.cardBack = note.content;
    this.sourceNoteId = note.id;
    this.statusMessage = 'Note copied to flashcard editor — refine the question and click Add.';
  }

  copyInstructorNotesToFlashcard() {
    if (!this.instructorNotes) return;
    this.activeTab = 'flashcards';
    this.flashcardMode = 'manage';
    this.cardFront = `Summarize the key concepts from "${this.title}"`;
    this.cardBack = this.instructorNotes;
    this.sourceNoteId = null;
    this.statusMessage = 'Lesson notes copied to flashcard editor.';
  }

  formatMarkdown(raw: string): string {
    const escaped = (raw || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return escaped
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
      .replace(/^[-*]\s+(.+)$/gm, '• $1')
      .replace(/\n/g, '<br>');
  }

  exportNotes() {
    const lines: string[] = [`# ${this.courseTitle} — ${this.title}`, ''];
    if (this.instructorNotes) {
      lines.push('## Lesson Notes', this.instructorNotes, '');
    }
    if (this.notes.length) {
      lines.push('## Timestamped Study Notes');
      for (const n of this.notes) {
        lines.push(`- **[${this.formatTime(n.timestampSeconds)}]** ${n.content}`);
      }
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.courseSlug}-${this.service.slugify(this.title) || 'lesson'}-notes.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.statusMessage = 'Study notes downloaded as Markdown (.md).';
  }

  loadFlashcards() {
    this.service.flashcards(this.courseSlug, this.lessonKey).subscribe({
      next: rows => {
        this.cards = rows;
        this.localMode = false;
      },
      error: () => {
        this.localMode = true;
        this.cards = this.readLocal<Flashcard[]>(this.cardsStorageKey(), []);
      }
    });
  }

  addFlashcard() {
    const front = this.cardFront.trim();
    const back = this.cardBack.trim();
    if (!front || !back) return;
    this.savingCard = true;
    this.aiError = '';

    this.service.createFlashcard({
      courseSlug: this.courseSlug,
      lessonKey: this.lessonKey,
      front,
      back,
      sourceNoteId: this.sourceNoteId
    }).subscribe({
      next: created => {
        this.cards = [created, ...this.cards];
        this.resetCardForm('Flashcard added to your review queue.');
      },
      error: () => {
        this.localMode = true;
        const now = new Date().toISOString();
        const localCard: Flashcard = {
          id: crypto.randomUUID(),
          courseSlug: this.courseSlug,
          lessonKey: this.lessonKey,
          front,
          back,
          sourceNoteId: this.sourceNoteId,
          easeFactor: 2.5,
          intervalDays: 0,
          repetitions: 0,
          lapses: 0,
          nextReviewAt: now,
          createdAt: now,
          updatedAt: now
        };
        this.cards = [localCard, ...this.cards];
        this.writeLocal(this.cardsStorageKey(), this.cards);
        this.resetCardForm('Flashcard saved in local preview mode.');
      }
    });
  }

  rateCard(card: Flashcard, quality: number) {
    this.showAnswer = false;
    this.service.reviewFlashcard(card.id, quality).subscribe({
      next: updated => {
        this.cards = this.cards.map(c => c.id === card.id ? updated : c);
        this.statusMessage = `Scheduled next review in ${updated.intervalDays} day(s).`;
      },
      error: () => {
        this.localMode = true;
        const updated = this.computeLocalSm2(card, quality);
        this.cards = this.cards.map(c => c.id === card.id ? updated : c);
        this.writeLocal(this.cardsStorageKey(), this.cards);
        this.statusMessage = `Reviewed locally — next review in ${updated.intervalDays} day(s).`;
      }
    });
  }

  removeCard(card: Flashcard) {
    this.service.deleteFlashcard(card.id).subscribe({
      next: () => {
        this.cards = this.cards.filter(c => c.id !== card.id);
        this.statusMessage = 'Flashcard deleted.';
      },
      error: () => {
        this.localMode = true;
        this.cards = this.cards.filter(c => c.id !== card.id);
        this.writeLocal(this.cardsStorageKey(), this.cards);
        this.statusMessage = 'Flashcard deleted locally.';
      }
    });
  }

  generateFromNotes() {
    const sourceText = this.notes.map(n => `[${this.formatTime(n.timestampSeconds)}] ${n.content}`).join('\n');
    if (!sourceText.trim()) {
      this.aiError = 'Add at least one timestamped note before generating flashcards with AI.';
      return;
    }
    this.generatingCards = true;
    this.aiError = '';
    this.service.generateFlashcards({
      courseSlug: this.courseSlug,
      lessonKey: this.lessonKey,
      sourceText,
      count: 4
    }).subscribe({
      next: created => {
        this.cards = [...created, ...this.cards];
        this.generatingCards = false;
        this.statusMessage = `Generated ${created.length} AI flashcards.`;
      },
      error: err => {
        this.generatingCards = false;
        this.aiError = err?.error?.error || 'AI flashcard generation requires the backend server and MODEL_API_KEY.';
      }
    });
  }

  previewInterval(card: Flashcard, quality: number): number {
    return this.computeLocalSm2(card, quality).intervalDays;
  }

  isDue(card: Flashcard): boolean {
    return new Date(card.nextReviewAt).getTime() <= Date.now();
  }

  private computeLocalSm2(card: Flashcard, quality: number): Flashcard {
    let ease = card.easeFactor || 2.5;
    let interval = 1;
    let repetitions = card.repetitions || 0;
    let lapses = card.lapses || 0;
    if (quality < 3) {
      repetitions = 0;
      interval = 1;
      lapses += 1;
    } else {
      if (repetitions === 0) interval = 1;
      else if (repetitions === 1) interval = 6;
      else interval = Math.max(1, Math.round(Math.max(1, card.intervalDays) * ease));
      repetitions += 1;
      const delta = 5 - quality;
      ease = Math.max(1.3, Number((ease + (0.1 - delta * (0.08 + delta * 0.02))).toFixed(2)));
    }
    const now = new Date();
    const next = new Date(now.getTime() + interval * 86400000);
    return {
      ...card,
      easeFactor: ease,
      intervalDays: interval,
      repetitions,
      lapses,
      lastReviewedAt: now.toISOString(),
      nextReviewAt: next.toISOString(),
      updatedAt: now.toISOString()
    };
  }

  private resetNoteForm(msg: string) {
    this.savingNote = false;
    this.editingNoteId = null;
    this.noteContent = '';
    this.statusMessage = msg;
  }

  private resetCardForm(msg: string) {
    this.savingCard = false;
    this.cardFront = '';
    this.cardBack = '';
    this.sourceNoteId = null;
    this.statusMessage = msg;
  }

  private sortNotes(list: LessonNote[]): LessonNote[] {
    return [...list].sort((a, b) => a.timestampSeconds - b.timestampSeconds || a.createdAt.localeCompare(b.createdAt));
  }

  private notesStorageKey() { return `learnova_notes_${this.courseSlug}_${this.lessonKey}`; }
  private cardsStorageKey() { return `learnova_cards_${this.courseSlug}_${this.lessonKey}`; }

  private readLocal<T>(key: string, fallback: T): T {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
  }

  private writeLocal(key: string, value: unknown) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  private humanize(slug: string): string {
    return slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase());
  }
}
