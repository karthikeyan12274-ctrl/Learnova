import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgFor, NgIf } from '@angular/common';
import { COURSE_TYPES, PlatformService, Course } from '../services/platform.service';

@Component({
  standalone: true,
  imports: [RouterLink, FormsModule, NgFor, NgIf],
  template: `
    <header class="public-nav">
      <a routerLink="/" class="brand"><span class="brand-mark">L</span><b>learnova</b></a>
      <nav>
        <a routerLink="/">Home</a>
        <a routerLink="/student/courses">My learning</a>
        <a routerLink="/student/channels">Channels</a>
        <a routerLink="/student" class="button soft small-btn">Student portal</a>
      </nav>
    </header>

    <main class="page">
      <div class="catalog-hero">
        <div>
          <span class="eyebrow">Learnova Plus Catalog</span>
          <h1>Find your next skill.</h1>
          <p class="muted">Explore courses, specializations, guided projects, and YouTube video lessons published by your administrator. Enroll or cancel anytime.</p>
        </div>
        <div class="search catalog-search">
          <input placeholder="Search courses, skills, or topics..." [(ngModel)]="searchTerm">
        </div>
      </div>

      <div class="filter-pills catalog-filters" *ngIf="!loading && courses.length">
        <button type="button" class="pill-btn" [class.active]="selectedType === 'All'" (click)="selectedType = 'All'">
          All ({{ courses.length }})
        </button>
        <button type="button" class="pill-btn" *ngFor="let t of availableTypes()" [class.active]="selectedType === t" (click)="selectedType = t">
          {{ t }}
        </button>
      </div>

      <p class="feedback-banner" *ngIf="banner">{{ banner }}</p>
      <p class="muted" *ngIf="loading">Loading courses...</p>

      <section class="course-grid coursera-grid" *ngIf="!loading && filteredCourses().length">
        <article class="course-card coursera-card" *ngFor="let course of filteredCourses()">
          <div class="course-art" [class]="course.color">
            <img *ngIf="course.thumb" [src]="course.thumb" [alt]="course.title" class="card-thumb">
            <span *ngIf="!course.thumb">{{ course.category.slice(0, 1).toUpperCase() || '+' }}</span>
            <span class="art-type-chip">{{ course.courseType || 'Course' }}</span>
          </div>

          <div class="coursera-body">
            <div class="course-meta-top">
              <span class="eyebrow">{{ course.category }}</span>
              <span class="level-tag" *ngIf="course.level">{{ course.level }}</span>
            </div>
            <h2>{{ course.title }}</h2>
            <p class="muted">{{ course.description || 'Practical video lessons and hands-on learning.' }}</p>
            <small class="video-meta">
              {{ course.chapterCount }} video lesson{{ course.chapterCount === 1 ? '' : 's' }}
              <span *ngIf="isEnrolled(course.slug)"> · Enrolled</span>
            </small>

            <div class="coursera-actions">
              <a class="button small-btn" [routerLink]="['/student/learn', course.slug, firstLessonKey(course.slug)]">
                {{ course.chapterCount ? 'Watch video' : 'Start learning' }}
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

      <section class="panel empty-state" *ngIf="!loading && filteredCourses().length === 0">
        <h2>{{ courses.length === 0 ? 'No published courses yet' : 'No matching courses found' }}</h2>
        <p class="muted">
          {{ courses.length === 0
            ? 'Courses and YouTube video lessons uploaded by your administrator will appear here once published.'
            : 'Try a different keyword or course type filter.' }}
        </p>
        <a routerLink="/student" class="button">Back to student portal</a>
      </section>
    </main>
  `
})
export class CoursesComponent {
  private platform = inject(PlatformService);
  loading = true;
  searchTerm = '';
  selectedType = 'All';
  banner = '';
  enrolled = new Set<string>();
  courses: (Course & { color: string; thumb: string | null; chapterCount: number })[] = [];

  constructor() {
    this.enrolled = new Set(this.platform.enrolledSlugs());
    this.platform.courses().subscribe(items => {
      this.courses = this.mergeWithVideoCourses(items);
      this.loading = false;
    });
  }

  private mergeWithVideoCourses(apiOrLocalCourses: Course[]) {
    const palette = ['blue-art', 'purple-art', 'green-art', 'orange-art'];
    const bySlug = new Map<string, Course>();

    for (const c of apiOrLocalCourses) {
      bySlug.set(c.slug, c);
    }

    // Surface courses created implicitly via Admin YouTube chapters too
    for (const ch of this.platform.videoChapters()) {
      const title = ch.course || (ch.name.includes(':') ? ch.name.split(':')[0].trim() : 'Video Course');
      const slug = ch.courseSlug || this.platform.slugify(title);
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

    return Array.from(bySlug.values()).map((course, index) => {
      const chapters = this.platform.chaptersForCourse(course.slug);
      const fallbackChapters = chapters.length ? chapters : this.platform.chaptersForCourse(course.title);
      return {
        ...course,
        courseType: course.courseType || 'Course',
        color: palette[index % 4],
        chapterCount: fallbackChapters.length,
        thumb: this.platform.youtubeThumbnail(fallbackChapters[0]?.url)
      };
    });
  }

  availableTypes(): string[] {
    const set = new Set<string>(COURSE_TYPES);
    for (const c of this.courses) if (c.courseType) set.add(c.courseType);
    return Array.from(set).filter(t => this.courses.some(c => (c.courseType || 'Course') === t));
  }

  filteredCourses() {
    const term = this.searchTerm.trim().toLowerCase();
    return this.courses.filter(c => {
      const matchesType = this.selectedType === 'All' || (c.courseType || 'Course') === this.selectedType;
      const matchesTerm = !term ||
        c.title.toLowerCase().includes(term) ||
        c.category.toLowerCase().includes(term) ||
        (c.courseType || '').toLowerCase().includes(term) ||
        (c.description || '').toLowerCase().includes(term);
      return matchesType && matchesTerm;
    });
  }

  isEnrolled(slug: string): boolean {
    return this.enrolled.has(slug);
  }

  enroll(course: Course) {
    this.enrolled = new Set(this.platform.enroll(course.slug));
    this.banner = `Enrolled in "${course.title}". It's now in My Learning.`;
  }

  cancel(course: Course) {
    this.enrolled = new Set(this.platform.cancelEnrollment(course.slug));
    this.banner = `Enrollment cancelled for "${course.title}". You can re-enroll anytime.`;
  }

  firstLessonKey(slug: string): string {
    const first = this.platform.chaptersForCourse(slug)[0];
    return first?.id || '1';
  }
}
