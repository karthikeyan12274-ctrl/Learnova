import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgFor, NgIf } from '@angular/common';
import { COURSE_TYPES, Course, PlatformService } from '../services/platform.service';

@Component({
  standalone: true,
  imports: [RouterLink, NgFor, NgIf],
  template: `
    <div class="portal">
      <aside class="sidebar">
        <a routerLink="/" class="brand"><span class="brand-mark">L</span><b>learnova</b></a>
        <span class="side-label">Workspace</span>
        <a routerLink="/student" class="side-link">HOME <span>Overview</span></a>
        <a routerLink="/student/courses" class="side-link active">BOOK <span>My Learning</span></a>
        <a routerLink="/student/channels" class="side-link">TV <span>YouTube Channels</span></a>
        <a routerLink="/student/assignments" class="side-link">TASK <span>Assignments</span></a>
        <a routerLink="/student/examinations" class="side-link">TEST <span>Examinations</span></a>
        <a routerLink="/student/results" class="side-link">SCORE <span>Results</span></a>
        <a routerLink="/student/library" class="side-link">FILES <span>Digital Library</span></a>
        <a routerLink="/student/categories" class="side-link">TAG <span>Categories</span></a>
        <a routerLink="/student/materials" class="side-link">DOCS <span>Materials</span></a>
        <a routerLink="/student/settings" class="side-link">SET <span>Settings</span></a>
        <a routerLink="/student" class="logout">EXIT <span>Student home</span></a>
      </aside>

      <section class="portal-main">
        <header class="portal-bar">
          <b>My learning</b>
          <div class="bar-actions"><span>Search</span><span>Alerts</span><span class="avatar">JD</span></div>
        </header>

        <main class="portal-content">
          <div class="welcome">
            <div>
              <span class="eyebrow">Student portal</span>
              <h1>My courses</h1>
              <p class="muted">Stream YouTube video chapters, track progress, or cancel any course enrollment.</p>
            </div>
            <a routerLink="/courses" class="button">Discover courses</a>
          </div>

          <div class="filter-pills catalog-filters" *ngIf="!loading && courses.length">
            <button type="button" class="pill-btn" [class.active]="filterMode === 'All'" (click)="filterMode = 'All'">
              All ({{ courses.length }})
            </button>
            <button type="button" class="pill-btn" [class.active]="filterMode === 'Enrolled'" (click)="filterMode = 'Enrolled'">
              Enrolled ({{ enrolled.size }})
            </button>
            <button type="button" class="pill-btn" *ngFor="let t of availableTypes()" [class.active]="filterMode === t" (click)="filterMode = t">
              {{ t }}
            </button>
          </div>

          <p class="feedback-banner" *ngIf="banner">
            {{ banner }}
            <button type="button" class="link-btn" *ngIf="lastCancelled" (click)="undoCancel()">Undo</button>
          </p>

          <section class="course-grid coursera-grid" *ngIf="!loading && visibleCourses().length">
            <article class="course-card coursera-card" *ngFor="let course of visibleCourses(); let i = index">
              <div class="course-art" [class]="colors[i % 4]">
                <img *ngIf="course.thumb" [src]="course.thumb" [alt]="course.title" class="card-thumb">
                <span *ngIf="!course.thumb">PLAY</span>
                <span class="art-type-chip">{{ course.courseType || 'Course' }}</span>
              </div>
              <div class="coursera-body">
                <div class="course-meta-top">
                  <span class="eyebrow">{{ course.category }}</span>
                  <span class="level-tag" *ngIf="course.level">{{ course.level }}</span>
                </div>
                <h2>{{ course.title }}</h2>
                <p class="muted">{{ course.description }}</p>
                <div class="bar"><span [style.width.%]="course.chapterCount ? 25 : progress[i % progress.length]"></span></div>
                <div class="bar-label">
                  <small>{{ course.chapterCount }} video lesson{{ course.chapterCount === 1 ? '' : 's' }}</small>
                  <small *ngIf="isEnrolled(course.slug)">Enrolled</small>
                </div>
                <div class="coursera-actions">
                  <a class="button small-btn" [routerLink]="['/student/learn', course.slug, firstLessonKey(course.slug)]">
                    {{ course.chapterCount ? 'Watch video' : 'Resume' }}
                  </a>
                  <button type="button" class="button soft small-btn" *ngIf="!isEnrolled(course.slug)" (click)="enroll(course)">
                    Enroll
                  </button>
                  <button type="button" class="button outline small-btn cancel-btn" *ngIf="isEnrolled(course.slug)" (click)="cancel(course)">
                    Cancel
                  </button>
                </div>
              </div>
            </article>
          </section>

          <section class="panel empty-state" *ngIf="loading">
            <h2>Loading your courses...</h2>
            <p class="muted">Your enrolled learning paths will appear here.</p>
          </section>

          <section class="panel empty-state" *ngIf="!loading && !visibleCourses().length">
            <h2>{{ courses.length === 0 ? 'No published courses yet' : 'No courses in this filter' }}</h2>
            <p class="muted">
              {{ courses.length === 0
                ? 'Courses and YouTube video chapters published by your administrator will appear here.'
                : 'Try selecting All or browse the full course catalog.' }}
            </p>
            <a routerLink="/courses" class="button">Browse catalog</a>
          </section>
        </main>
      </section>
    </div>
  `
})
export class StudentCoursesComponent {
  private service = inject(PlatformService);
  loading = true;
  filterMode = 'All';
  banner = '';
  lastCancelled: Course | null = null;
  enrolled = new Set<string>();
  courses: (Course & { thumb: string | null; chapterCount: number })[] = [];
  colors = ['blue-art', 'purple-art', 'green-art', 'orange-art'];
  progress = [68, 34, 86, 22];

  constructor() {
    this.enrolled = new Set(this.service.enrolledSlugs());
    this.service.courses().subscribe(items => {
      const bySlug = new Map<string, Course>();
      for (const c of items) bySlug.set(c.slug, c);

      // Include courses that have YouTube video chapters published by Admin
      for (const ch of this.service.videoChapters()) {
        const title = ch.course || (ch.name.includes(':') ? ch.name.split(':')[0].trim() : 'Video Course');
        const slug = ch.courseSlug || this.service.slugify(title);
        if (!bySlug.has(slug)) {
          bySlug.set(slug, {
            slug,
            title,
            category: 'Video Series',
            description: 'YouTube video lessons published by your administrator.',
            published: true,
            courseType: 'Course',
            level: 'All levels'
          });
        }
      }

      this.courses = Array.from(bySlug.values()).map(course => {
        const chapters = this.service.chaptersForCourse(course.slug);
        const fallback = chapters.length ? chapters : this.service.chaptersForCourse(course.title);
        return {
          ...course,
          courseType: course.courseType || 'Course',
          chapterCount: fallback.length,
          thumb: this.service.youtubeThumbnail(fallback[0]?.url)
        };
      });
      this.loading = false;
    });
  }

  availableTypes(): string[] {
    const set = new Set<string>(COURSE_TYPES);
    for (const c of this.courses) if (c.courseType) set.add(c.courseType);
    return Array.from(set).filter(t => this.courses.some(c => (c.courseType || 'Course') === t));
  }

  visibleCourses() {
    if (this.filterMode === 'All') return this.courses;
    if (this.filterMode === 'Enrolled') return this.courses.filter(c => this.isEnrolled(c.slug));
    return this.courses.filter(c => (c.courseType || 'Course') === this.filterMode);
  }

  isEnrolled(slug: string) {
    return this.enrolled.has(slug);
  }

  enroll(course: Course) {
    this.enrolled = new Set(this.service.enroll(course.slug));
    this.lastCancelled = null;
    this.banner = `Enrolled in "${course.title}".`;
  }

  cancel(course: Course) {
    this.enrolled = new Set(this.service.cancelEnrollment(course.slug));
    this.lastCancelled = course;
    this.banner = `Cancelled enrollment in "${course.title}".`;
  }

  undoCancel() {
    if (!this.lastCancelled) return;
    this.enroll(this.lastCancelled);
  }

  firstLessonKey(slug: string): string {
    return this.service.chaptersForCourse(slug)[0]?.id || '1';
  }
}
