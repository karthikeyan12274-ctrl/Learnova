import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { catchError, Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';

export const MAX_ASSESSMENT_QUESTIONS = 20;

export const COURSE_TYPES = [
  'Course',
  'Specialization',
  'Guided Project',
  'Professional Certificate',
  'Workshop'
] as const;

export interface Course {
  id?: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  published: boolean;
  courseType?: string;
  level?: string;
}

export interface Dashboard { coursesInProgress: number; learningHours: number; completedCourses: number; dayStreak: number; completionRate: number; }

export interface CourseAssessmentQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface CourseAssessment {
  courseSlug: string;
  courseTitle: string;
  title: string;
  passPercent: number;
  questions: CourseAssessmentQuestion[];
  updatedAt: string;
}

export type SubmissionStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface AssessmentSubmission {
  id: string;
  courseSlug: string;
  courseTitle: string;
  studentUser: string;
  studentName?: string;
  answers: Record<string, number>;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  passed: boolean;
  status: SubmissionStatus;
  feedback?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface CertificateSignatory {
  name: string;
  title: string;
  signatureDataUrl: string;
}

export const DEFAULT_SIGNATURE_ASSET = 'assets/director-signature.png';

export interface IssuedCertificate {
  id: string;
  certificateCode: string;
  studentUser: string;
  studentName: string;
  courseSlug: string;
  courseTitle: string;
  scorePercent?: number;
  issuedAt: string;
  verificationUrl: string;
  signatoryName?: string;
  signatoryTitle?: string;
  signatureDataUrl?: string;
}

export interface LearningItem {
  id?: string;
  name: string;
  kind: string;
  url?: string;
  localId?: string;
  mimeType?: string;
  size?: number;
  createdAt?: string;
  course?: string;
  courseSlug?: string;
  notes?: string;
}

export interface StoredFileMeta { id:string; fileName:string; kind:string; contentType?:string; size:number; url:string; createdAt:string; }
export interface StudentSettings { videoSpeed:number; autoplayNextLesson:boolean; captions:boolean; reminderTime:string|null; weeklyTargetHours:number; emailAlerts:boolean; twoFactorEnabled:boolean; leaderboardVisibility:boolean; }
export interface AdminSettings { enrollmentMode:string; smtpEnabled:boolean; bulkAnnouncementLimit:number; maintenanceMode:boolean; selfRegistrationEnabled:boolean; maxUploadSizeMb:number; }
export interface YoutubeChannel { id:string; name:string; url:string; playlist:string|null; category:string; approved:boolean; visible:boolean; }
export interface LessonNote { id:string; courseSlug:string; lessonKey:string; timestampSeconds:number; content:string; createdAt:string; updatedAt:string; }
export interface Flashcard { id:string; courseSlug:string; lessonKey:string; front:string; back:string; sourceNoteId?:string|null; easeFactor:number; intervalDays:number; repetitions:number; lapses:number; nextReviewAt:string; lastReviewedAt?:string|null; createdAt:string; updatedAt:string; }

const DEFAULT_COURSES = ['Modern JavaScript', 'Product Design Foundations', 'Data Storytelling'];

@Injectable({ providedIn: 'root' })
export class PlatformService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  courses(): Observable<Course[]> {
    return this.http.get<Course[]>(`${this.api}/courses`).pipe(
      catchError(() => of(this.localCourses().filter(c => c.published !== false)))
    );
  }

  studentDashboard(): Observable<Dashboard> {
    return this.http.get<Dashboard>(`${this.api}/student/dashboard`).pipe(
      catchError(() => of({ coursesInProgress: 4, learningHours: 12.5, completedCourses: 7, dayStreak: 12, completionRate: 68 }))
    );
  }

  private auth() {
    return { headers: new HttpHeaders({ Authorization: `Bearer ${localStorage.getItem('learnova_token') || ''}` }) };
  }

  adminCourses(): Observable<Course[]> {
    return this.http.get<Course[]>(`${this.api}/admin/courses`, this.auth()).pipe(
      catchError(() => of(this.localCourses()))
    );
  }

  createCourse(input: Pick<Course, 'title' | 'category' | 'description' | 'published' | 'courseType' | 'level'>): Observable<Course> {
    return this.http.post<Course>(`${this.api}/admin/courses`, input, this.auth()).pipe(
      catchError(() => {
        const course: Course = {
          ...input,
          courseType: input.courseType?.trim() || 'Course',
          level: input.level?.trim() || 'Beginner',
          id: crypto.randomUUID(),
          slug: this.uniqueSlug(input.title)
        };
        localStorage.setItem('learnova_demo_courses', JSON.stringify([course, ...this.localCourses()]));
        return of(course);
      })
    );
  }

  updateCourseLocal(slug: string, patch: Partial<Course>): Course[] {
    const next = this.localCourses().map(c => c.slug === slug ? { ...c, ...patch } : c);
    localStorage.setItem('learnova_demo_courses', JSON.stringify(next));
    return next;
  }

  deleteCourseLocal(slug: string): Course[] {
    const next = this.localCourses().filter(c => c.slug !== slug);
    localStorage.setItem('learnova_demo_courses', JSON.stringify(next));
    return next;
  }

  allCourseTitles(extra: Course[] = []): string[] {
    const titles = new Set<string>();
    for (const c of [...extra, ...this.localCourses()]) {
      if (c.title?.trim()) titles.add(c.title.trim());
    }
    for (const t of DEFAULT_COURSES) titles.add(t);
    return Array.from(titles);
  }

  private uniqueSlug(title: string): string {
    const base = this.slugify(title) || 'course';
    const existing = new Set(this.localCourses().map(c => c.slug));
    if (!existing.has(base)) return base;
    let i = 2;
    while (existing.has(`${base}-${i}`)) i++;
    return `${base}-${i}`;
  }

  slugify(text: string): string {
    return (text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  localCourses(): Course[] {
    try { return JSON.parse(localStorage.getItem('learnova_demo_courses') || '[]') as Course[]; } catch { return []; }
  }

  // Enrollments (Coursera Plus-style enroll / cancel enrollment)
  enrolledSlugs(): string[] {
    try { return JSON.parse(localStorage.getItem('learnova_enrollments') || '[]') as string[]; } catch { return []; }
  }

  isEnrolled(slug: string): boolean {
    return this.enrolledSlugs().includes(slug);
  }

  enroll(slug: string): string[] {
    const list = this.enrolledSlugs();
    if (!list.includes(slug)) {
      const next = [slug, ...list];
      localStorage.setItem('learnova_enrollments', JSON.stringify(next));
      return next;
    }
    return list;
  }

  cancelEnrollment(slug: string): string[] {
    const next = this.enrolledSlugs().filter(s => s !== slug);
    localStorage.setItem('learnova_enrollments', JSON.stringify(next));
    return next;
  }

  // Course Assessments (max 20 questions per course) & Admin Acceptance
  allAssessments(): CourseAssessment[] {
    try { return JSON.parse(localStorage.getItem('learnova_course_assessments') || '[]') as CourseAssessment[]; } catch { return []; }
  }

  getAssessment(courseSlugOrTitle: string): CourseAssessment | null {
    const target = this.slugify(courseSlugOrTitle);
    return this.allAssessments().find(a => this.slugify(a.courseSlug) === target || this.slugify(a.courseTitle) === target) || null;
  }

  saveAssessment(assessment: CourseAssessment): CourseAssessment {
    const capped: CourseAssessment = {
      ...assessment,
      courseSlug: this.slugify(assessment.courseSlug || assessment.courseTitle),
      questions: assessment.questions.slice(0, MAX_ASSESSMENT_QUESTIONS),
      updatedAt: new Date().toISOString()
    };
    const others = this.allAssessments().filter(a => a.courseSlug !== capped.courseSlug);
    localStorage.setItem('learnova_course_assessments', JSON.stringify([capped, ...others]));
    return capped;
  }

  allSubmissions(): AssessmentSubmission[] {
    try { return JSON.parse(localStorage.getItem('learnova_assessment_submissions') || '[]') as AssessmentSubmission[]; } catch { return []; }
  }

  latestSubmission(courseSlugOrTitle: string, studentUser?: string): AssessmentSubmission | null {
    const target = this.slugify(courseSlugOrTitle);
    const user = (studentUser || localStorage.getItem('learnova_user') || 'student').toLowerCase();
    return this.allSubmissions().find(s =>
      (this.slugify(s.courseSlug) === target || this.slugify(s.courseTitle) === target) &&
      s.studentUser.toLowerCase() === user
    ) || null;
  }

  submitAssessment(assessment: CourseAssessment, answers: Record<string, number>, studentUser?: string, studentName?: string): AssessmentSubmission {
    const total = assessment.questions.length;
    let correct = 0;
    for (const q of assessment.questions) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    const user = studentUser || localStorage.getItem('learnova_user') || 'student';
    const resolvedName = (studentName || '').trim() || this.savedCertificateName(user);
    if (resolvedName) {
      this.saveCertificateName(user, resolvedName);
    }
    const scorePercent = total ? Math.round((correct * 100) / total) : 0;
    const submission: AssessmentSubmission = {
      id: crypto.randomUUID(),
      courseSlug: assessment.courseSlug,
      courseTitle: assessment.courseTitle,
      studentUser: user,
      studentName: resolvedName || undefined,
      answers: { ...answers },
      correctCount: correct,
      totalQuestions: total,
      scorePercent,
      passed: scorePercent >= (assessment.passPercent || 60),
      status: 'PENDING',
      submittedAt: new Date().toISOString()
    };
    localStorage.setItem('learnova_assessment_submissions', JSON.stringify([submission, ...this.allSubmissions()]));
    return submission;
  }

  reviewSubmission(submissionId: string, status: SubmissionStatus, feedback?: string, studentNameOverride?: string): AssessmentSubmission[] {
    let acceptedSub: AssessmentSubmission | null = null;
    const next = this.allSubmissions().map(s => {
      if (s.id !== submissionId) return s;
      const cleanName = (studentNameOverride || '').trim() || s.studentName;
      const updated = {
        ...s,
        studentName: cleanName,
        status,
        feedback: feedback?.trim() || undefined,
        reviewedAt: new Date().toISOString()
      };
      if (status === 'ACCEPTED') acceptedSub = updated;
      return updated;
    });
    localStorage.setItem('learnova_assessment_submissions', JSON.stringify(next));
    if (acceptedSub) {
      const sub = acceptedSub as AssessmentSubmission;
      const cert = this.issueCertificateLocal(sub.studentUser, sub.courseSlug, sub.courseTitle, sub.scorePercent, sub.studentName);
      if (sub.studentName && cert.studentName !== sub.studentName) {
        this.updateCertificateStudentName(cert.certificateCode, sub.studentName);
      }
    }
    return next;
  }

  // Student's saved full name for certificates
  savedCertificateName(studentUser?: string): string {
    const user = (studentUser || localStorage.getItem('learnova_user') || 'student').toLowerCase();
    try {
      const map = JSON.parse(localStorage.getItem('learnova_student_cert_names') || '{}') as Record<string, string>;
      return map[user] || '';
    } catch { return ''; }
  }

  saveCertificateName(studentUser: string, fullName: string): void {
    const user = (studentUser || 'student').toLowerCase();
    try {
      const map = JSON.parse(localStorage.getItem('learnova_student_cert_names') || '{}') as Record<string, string>;
      map[user] = fullName.trim();
      localStorage.setItem('learnova_student_cert_names', JSON.stringify(map));
    } catch {}
  }

  // Certificate signatory & handwritten signature image
  getCertificateSignatory(): CertificateSignatory {
    try {
      const raw = JSON.parse(localStorage.getItem('learnova_certificate_signatory') || 'null') as Partial<CertificateSignatory> | null;
      return {
        name: (raw?.name || '').trim() || 'Madhumitha, PhD',
        title: (raw?.title || '').trim() || 'Academic Director',
        signatureDataUrl: raw?.signatureDataUrl || DEFAULT_SIGNATURE_ASSET
      };
    } catch {
      return {
        name: 'Madhumitha, PhD',
        title: 'Academic Director',
        signatureDataUrl: DEFAULT_SIGNATURE_ASSET
      };
    }
  }

  saveCertificateSignatory(cfg: CertificateSignatory): CertificateSignatory {
    const clean: CertificateSignatory = {
      name: cfg.name.trim() || 'Madhumitha, PhD',
      title: cfg.title.trim() || 'Academic Director',
      signatureDataUrl: cfg.signatureDataUrl || DEFAULT_SIGNATURE_ASSET
    };
    localStorage.setItem('learnova_certificate_signatory', JSON.stringify(clean));
    return clean;
  }

  resetCertificateSignatory(): CertificateSignatory {
    localStorage.removeItem('learnova_certificate_signatory');
    return this.getCertificateSignatory();
  }

  // E-Certificates with unique verification code & duplicate prevention
  allCertificates(): IssuedCertificate[] {
    try { return JSON.parse(localStorage.getItem('learnova_certificates') || '[]') as IssuedCertificate[]; } catch { return []; }
  }

  certificateForCourse(courseSlugOrTitle: string, studentUser?: string): IssuedCertificate | null {
    const target = this.slugify(courseSlugOrTitle);
    const user = (studentUser || localStorage.getItem('learnova_user') || 'student').toLowerCase();
    return this.allCertificates().find(c =>
      (this.slugify(c.courseSlug) === target || this.slugify(c.courseTitle) === target) &&
      c.studentUser.toLowerCase() === user
    ) || null;
  }

  findCertificateByCode(code: string): IssuedCertificate | null {
    const target = (code || '').trim().toUpperCase();
    return this.allCertificates().find(c => c.certificateCode.toUpperCase() === target) || null;
  }

  updateCertificateStudentName(certificateCode: string, studentName: string): IssuedCertificate[] {
    const clean = studentName.trim();
    if (!clean) return this.allCertificates();
    const target = certificateCode.trim().toUpperCase();
    const next = this.allCertificates().map(c =>
      c.certificateCode.toUpperCase() === target ? { ...c, studentName: clean } : c
    );
    localStorage.setItem('learnova_certificates', JSON.stringify(next));
    return next;
  }

  issueCertificateLocal(studentUser: string, courseSlug: string, courseTitle: string, scorePercent?: number, studentNameOverride?: string): IssuedCertificate {
    const existing = this.certificateForCourse(courseSlug, studentUser);
    if (existing) return existing;

    const code = this.generateCertificateCode();
    const savedName = this.savedCertificateName(studentUser);
    const fallbackName = studentUser.toLowerCase() === 'student'
      ? 'Student'
      : studentUser.replace(/@.*/, '').replace(/[._-]+/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase());
    const displayName = (studentNameOverride || '').trim() || savedName || fallbackName;
    const signatory = this.getCertificateSignatory();
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4200';
    const cert: IssuedCertificate = {
      id: crypto.randomUUID(),
      certificateCode: code,
      studentUser,
      studentName: displayName,
      courseSlug: this.slugify(courseSlug || courseTitle),
      courseTitle,
      scorePercent,
      issuedAt: new Date().toISOString(),
      verificationUrl: `${origin}/verify/${code}`,
      signatoryName: signatory.name,
      signatoryTitle: signatory.title,
      signatureDataUrl: signatory.signatureDataUrl
    };
    localStorage.setItem('learnova_certificates', JSON.stringify([cert, ...this.allCertificates()]));
    return cert;
  }

  private generateCertificateCode(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const seg = () => Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
    let code = `CERT-${seg()}-${seg()}`;
    while (this.findCertificateByCode(code)) {
      code = `CERT-${seg()}-${seg()}`;
    }
    return code;
  }

  verifyCertificateApi(code: string): Observable<{ valid: boolean; certificateCode: string; studentName: string; courseTitle: string; issuedAt: string; verificationUrl: string }> {
    return this.http.get<{ valid: boolean; certificateCode: string; studentName: string; courseTitle: string; issuedAt: string; verificationUrl: string }>(
      `${this.api}/certificates/verify/${encodeURIComponent(code)}`
    );
  }

  certificatePdfUrl(code: string): string {
    return `${this.api}/certificates/${encodeURIComponent(code)}/pdf`;
  }

  isVideoWatched(courseSlug: string, lessonKey: string): boolean {
    return localStorage.getItem(`learnova_video_watched_${this.slugify(courseSlug)}_${lessonKey}`) === 'true';
  }

  setVideoWatched(courseSlug: string, lessonKey: string, watched: boolean): void {
    localStorage.setItem(`learnova_video_watched_${this.slugify(courseSlug)}_${lessonKey}`, watched ? 'true' : 'false');
  }

  isCourseFullyCompleted(courseSlug: string, lessonKey: string, studentUser?: string): boolean {
    const watched = this.isVideoWatched(courseSlug, lessonKey);
    const sub = this.latestSubmission(courseSlug, studentUser);
    return watched && sub?.status === 'ACCEPTED';
  }

  // Materials, Library & YouTube Video Chapters
  studentMaterials(): LearningItem[] {
    try { return JSON.parse(localStorage.getItem('learnova_demo_materials') || '[]') as LearningItem[]; } catch { return []; }
  }

  saveDemoMaterial(item: LearningItem) {
    localStorage.setItem('learnova_demo_materials', JSON.stringify([item, ...this.studentMaterials()]));
  }

  removeDemoMaterial(predicate: (item: LearningItem) => boolean) {
    localStorage.setItem('learnova_demo_materials', JSON.stringify(this.studentMaterials().filter(item => !predicate(item))));
  }

  updateDemoMaterial(predicate: (item: LearningItem) => boolean, patch: Partial<LearningItem>) {
    const next = this.studentMaterials().map(item => predicate(item) ? { ...item, ...patch } : item);
    localStorage.setItem('learnova_demo_materials', JSON.stringify(next));
  }

  videoChapters(): LearningItem[] {
    return this.studentMaterials().filter(item => item.kind === 'VIDEO' && item.url);
  }

  chaptersForCourse(courseSlugOrTitle: string): LearningItem[] {
    const targetSlug = this.slugify(courseSlugOrTitle);
    const items = this.videoChapters().filter(item => {
      if (item.courseSlug) return this.slugify(item.courseSlug) === targetSlug;
      if (item.course) return this.slugify(item.course) === targetSlug;
      const prefix = item.name.includes(':') ? item.name.split(':')[0] : '';
      return prefix ? this.slugify(prefix) === targetSlug : false;
    });
    // Display in chronological order (01, 02, 03...)
    return [...items].reverse();
  }

  youtubeVideoId(url?: string): string | null {
    if (!url) return null;
    try {
      const parsed = new URL(url.trim());
      const host = parsed.hostname.toLowerCase();
      if (!host.includes('youtube.com') && !host.includes('youtu.be') && !host.includes('youtube-nocookie.com')) {
        return null;
      }
      if (host.includes('youtu.be')) {
        return parsed.pathname.split('/').filter(Boolean)[0] || null;
      }
      const v = parsed.searchParams.get('v');
      if (v) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const markerIdx = parts.findIndex(p => p === 'embed' || p === 'shorts' || p === 'live' || p === 'v');
      if (markerIdx >= 0 && parts[markerIdx + 1]) return parts[markerIdx + 1];
      return null;
    } catch {
      return null;
    }
  }

  youtubePlaylistId(url?: string): string | null {
    if (!url) return null;
    try {
      const parsed = new URL(url.trim());
      return parsed.searchParams.get('list');
    } catch {
      return null;
    }
  }

  youtubeEmbedUrl(url: string): string {
    const videoId = this.youtubeVideoId(url);
    const playlistId = this.youtubePlaylistId(url);
    if (videoId) {
      let start = 0;
      try {
        const t = new URL(url.trim()).searchParams.get('t') || new URL(url.trim()).searchParams.get('start');
        if (t) start = parseInt(t.replace(/\D/g, ''), 10) || 0;
      } catch {}
      const params = new URLSearchParams({ rel: '0', modestbranding: '1', enablejsapi: '1' });
      if (start > 0) params.set('start', String(start));
      if (playlistId) params.set('list', playlistId);
      return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
    }
    if (playlistId) {
      return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(playlistId)}&rel=0&modestbranding=1`;
    }
    return url;
  }

  youtubeThumbnail(url?: string): string | null {
    const id = this.youtubeVideoId(url);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
  }

  files(kind?: string): Observable<StoredFileMeta[]> {
    return this.http.get<StoredFileMeta[]>(`${this.api}/files`, kind ? { params: { kind } } : {});
  }

  toAbsoluteUrl(url: string): string {
    if (!url || url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) return url;
    const origin = this.api.replace(/\/api\/?$/, '');
    return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  createCertificateDesign(input: { name: string; templateColor: string }): Observable<unknown> { return this.http.post(`${this.api}/admin/certificate-designs`, input, this.auth()); }
  createSurvey(input: { title: string; description: string }): Observable<unknown> { return this.http.post(`${this.api}/admin/surveys`, input, this.auth()); }
  addStudent(input: { name: string; email: string }): Observable<{ id: string; name: string; email: string; status: string }> { return this.http.post<{ id: string; name: string; email: string; status: string }>(`${this.api}/admin/students`, input, this.auth()); }
  getStudentSettings(): Observable<StudentSettings> { return this.http.get<StudentSettings>(`${this.api}/settings/student`); }
  saveStudentSettings(input: StudentSettings): Observable<StudentSettings> { return this.http.put<StudentSettings>(`${this.api}/settings/student`, input); }
  getAdminSettings(): Observable<Record<string, string>> { return this.http.get<Record<string, string>>(`${this.api}/settings/admin`); }
  saveAdminSettings(input: AdminSettings): Observable<Record<string, string>> { return this.http.put<Record<string, string>>(`${this.api}/settings/admin`, input); }
  uploadAdminFile(file: File, kind: 'MATERIAL' | 'LIBRARY'): Observable<{ id: string; fileName: string; kind: string; contentType?: string; url: string; size: number }> { const data = new FormData(); data.append('file', file); data.append('kind', kind); return this.http.post<{ id: string; fileName: string; kind: string; contentType?: string; url: string; size: number }>(`${this.api}/admin/files`, data, this.auth()); }
  channels(): Observable<YoutubeChannel[]> { return this.http.get<YoutubeChannel[]>(`${this.api}/channels`); }
  adminChannels(): Observable<YoutubeChannel[]> { return this.http.get<YoutubeChannel[]>(`${this.api}/admin/channels`, this.auth()); }
  createChannel(input: Omit<YoutubeChannel, 'id'>): Observable<YoutubeChannel> { return this.http.post<YoutubeChannel>(`${this.api}/admin/channels`, { name: input.name, channelUrl: input.url, playlistUrl: input.playlist, category: input.category, approved: input.approved, visible: input.visible }, this.auth()); }
  updateChannel(id: string, input: Omit<YoutubeChannel, 'id'>): Observable<YoutubeChannel> { return this.http.put<YoutubeChannel>(`${this.api}/admin/channels/${id}`, { name: input.name, channelUrl: input.url, playlistUrl: input.playlist, category: input.category, approved: input.approved, visible: input.visible }, this.auth()); }
  lessonNotes(courseSlug: string, lessonKey: string): Observable<LessonNote[]> { return this.http.get<LessonNote[]>(`${this.api}/student/lessons/notes`, { ...this.auth(), params: { courseSlug, lessonKey } }); }
  createLessonNote(input: { courseSlug: string; lessonKey: string; timestampSeconds: number; content: string }): Observable<LessonNote> { return this.http.post<LessonNote>(`${this.api}/student/lessons/notes`, input, this.auth()); }
  updateLessonNote(id: string, input: { timestampSeconds: number; content: string }): Observable<LessonNote> { return this.http.put<LessonNote>(`${this.api}/student/lessons/notes/${id}`, input, this.auth()); }
  deleteLessonNote(id: string): Observable<void> { return this.http.delete<void>(`${this.api}/student/lessons/notes/${id}`, this.auth()); }
  flashcards(courseSlug: string, lessonKey: string, dueOnly = false): Observable<Flashcard[]> { return this.http.get<Flashcard[]>(`${this.api}/student/flashcards`, { ...this.auth(), params: { courseSlug, lessonKey, dueOnly: String(dueOnly) } }); }
  createFlashcard(input: { courseSlug: string; lessonKey: string; front: string; back: string; sourceNoteId?: string | null }): Observable<Flashcard> { return this.http.post<Flashcard>(`${this.api}/student/flashcards`, input, this.auth()); }
  reviewFlashcard(id: string, quality: number): Observable<Flashcard> { return this.http.post<Flashcard>(`${this.api}/student/flashcards/${id}/review`, { quality }, this.auth()); }
  deleteFlashcard(id: string): Observable<void> { return this.http.delete<void>(`${this.api}/student/flashcards/${id}`, this.auth()); }
  generateFlashcards(input: { courseSlug: string; lessonKey: string; sourceText?: string; count: number; lessonId?: string }): Observable<Flashcard[]> { return this.http.post<Flashcard[]>(`${this.api}/student/flashcards/generate`, input, this.auth()); }
}
