import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { COURSE_TYPES, Course, PlatformService } from '../services/platform.service';

@Component({
  standalone: true,
  imports: [RouterLink, NgFor, NgIf, FormsModule],
  template: `
    <div class="portal">
      <aside class="sidebar">
        <a routerLink="/" class="brand"><span class="brand-mark">L</span><b>learnova <small>STUDIO</small></b></a>
        <span class="side-label">Management</span>
        <a routerLink="/admin" class="side-link">HOME <span>Overview</span></a>
        <a routerLink="/admin/students" class="side-link">PEOPLE <span>Students</span></a>
        <a routerLink="/admin/categories" class="side-link">TAG <span>Categories</span></a>
        <a routerLink="/admin/courses" class="side-link active">BOOK <span>Courses</span></a>
        <a routerLink="/admin/materials" class="side-link">FILES <span>Learning materials</span></a>
        <a routerLink="/admin/channels" class="side-link">TV <span>Channels</span></a>
        <a routerLink="/admin/analytics" class="side-link">CHART <span>Reports and analytics</span></a>
        <a routerLink="/admin" class="logout">EXIT <span>Admin home</span></a>
      </aside>

      <section class="portal-main">
        <header class="portal-bar">
          <b>Course management</b>
          <div class="bar-actions"><span>Search</span><span>Alerts</span><span class="avatar admin-avatar">AK</span></div>
        </header>

        <main class="portal-content">
          <div class="welcome">
            <div>
              <span class="eyebrow">Admin portal</span>
              <h1>Courses</h1>
              <p class="muted">Create Coursera Plus–style courses, specializations, and guided projects with video chapters.</p>
            </div>
            <button type="button" class="button" (click)="openCreate()">+ Add course</button>
          </div>

          <section class="panel create-panel" *ngIf="showForm">
            <div class="panel-head">
              <h2>{{ editingSlug ? 'Edit course' : 'Create a course' }}</h2>
              <button type="button" class="close-button" (click)="cancelForm()">Cancel</button>
            </div>

            <form class="course-form" (ngSubmit)="saveCourse()">
              <label>
                Course title
                <input name="title" [(ngModel)]="newTitle" required placeholder="e.g. Modern JavaScript Mastery">
              </label>

              <label>
                Category
                <input name="category" [(ngModel)]="newCategory" required placeholder="e.g. Development, Data, Design">
              </label>

              <label class="span-full">
                Description
                <textarea name="description" [(ngModel)]="newDescription" required placeholder="What will students learn?"></textarea>
              </label>

              <label>
                Course type
                <select name="courseType" [(ngModel)]="courseType">
                  <option *ngFor="let t of courseTypes" [value]="t">{{ t }}</option>
                  <option value="__custom__">+ Custom type...</option>
                </select>
              </label>

              <label>
                Difficulty level
                <select name="level" [(ngModel)]="level">
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </label>

              <label class="span-full" *ngIf="courseType === '__custom__'">
                Custom course type
                <input name="customType" [(ngModel)]="customType" placeholder="e.g. Bootcamp, Micro-credential">
              </label>

              <label class="check-label">
                <input name="published" type="checkbox" [(ngModel)]="published"> Publish immediately for students
              </label>

              <p class="success-text span-full" *ngIf="message">{{ message }}</p>
              <p class="error span-full" *ngIf="error">{{ error }}</p>

              <div class="form-actions span-full">
                <button class="button" type="submit" [disabled]="saving">
                  {{ saving ? 'Saving...' : (editingSlug ? 'Update course' : 'Save course') }}
                </button>
                <button type="button" class="button outline" (click)="cancelForm()">Cancel</button>
              </div>
            </form>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2>All courses</h2>
              <span class="pill">{{ courses.length }} courses</span>
            </div>

            <div class="admin-course-row" *ngFor="let course of courses; let i = index">
              <div class="thumb" [class]="colors[i % 4]">
                <img *ngIf="courseThumb(course)" [src]="courseThumb(course)" [alt]="course.title" class="thumb-img">
                <span *ngIf="!courseThumb(course)">PLAY</span>
              </div>
              <div class="admin-course-info">
                <div class="course-badges-line">
                  <span class="type-badge">{{ course.courseType || 'Course' }}</span>
                  <span class="level-tag" *ngIf="course.level">{{ course.level }}</span>
                  <span class="video-count-tag">{{ chapterCount(course) }} video(s)</span>
                </div>
                <b>{{ course.title }}</b>
                <small>{{ course.category }} · {{ course.description }}</small>
              </div>
              <span class="pill" [class.pub-pill]="course.published">{{ course.published ? 'Published' : 'Draft' }}</span>
              <div class="course-row-actions">
                <a class="button soft small-btn" routerLink="/admin/materials">+ Video</a>
                <button type="button" class="button outline small-btn" (click)="togglePublish(course)">
                  {{ course.published ? 'Unpublish' : 'Publish' }}
                </button>
                <button type="button" class="text-link link-btn" (click)="editCourse(course)">Edit</button>
                <button type="button" class="danger-link" *ngIf="confirmCancelSlug !== course.slug" (click)="confirmCancelSlug = course.slug">
                  Cancel
                </button>
                <span class="confirm-inline" *ngIf="confirmCancelSlug === course.slug">
                  <button type="button" class="danger-link" (click)="removeCourse(course)">Remove</button>
                  <button type="button" class="link-btn muted-btn" (click)="confirmCancelSlug = null">Keep</button>
                </span>
              </div>
            </div>

            <div class="add-row" (click)="openCreate()">+ Add a new course</div>
          </section>
        </main>
      </section>
    </div>
  `
})
export class AdminCoursesComponent {
  private service = inject(PlatformService);

  courses: Course[] = [];
  courseTypes = COURSE_TYPES;
  colors = ['blue-art', 'purple-art', 'green-art', 'orange-art'];

  showForm = false;
  saving = false;
  message = '';
  error = '';
  editingSlug: string | null = null;
  confirmCancelSlug: string | null = null;

  newTitle = '';
  newCategory = '';
  newDescription = '';
  courseType: string = 'Course';
  customType = '';
  level = 'Beginner';
  published = true;

  constructor() {
    this.load();
  }

  load() {
    this.service.adminCourses().subscribe(c => this.courses = c);
  }

  openCreate() {
    this.editingSlug = null;
    this.resetFields();
    this.showForm = true;
  }

  editCourse(course: Course) {
    this.editingSlug = course.slug;
    this.newTitle = course.title;
    this.newCategory = course.category;
    this.newDescription = course.description;
    const t = course.courseType || 'Course';
    if ((COURSE_TYPES as readonly string[]).includes(t)) {
      this.courseType = t;
      this.customType = '';
    } else {
      this.courseType = '__custom__';
      this.customType = t;
    }
    this.level = course.level || 'Beginner';
    this.published = course.published;
    this.message = '';
    this.error = '';
    this.showForm = true;
  }

  cancelForm() {
    this.showForm = false;
    this.editingSlug = null;
    this.resetFields();
    this.message = '';
    this.error = '';
  }

  private resetFields() {
    this.newTitle = '';
    this.newCategory = '';
    this.newDescription = '';
    this.courseType = 'Course';
    this.customType = '';
    this.level = 'Beginner';
    this.published = true;
  }

  private resolvedType(): string {
    if (this.courseType === '__custom__') {
      return this.customType.trim() || 'Course';
    }
    return this.courseType || 'Course';
  }

  saveCourse() {
    if (!this.newTitle.trim() || !this.newCategory.trim()) {
      this.error = 'Enter both a course title and category.';
      return;
    }
    this.saving = true;
    this.message = '';
    this.error = '';
    const payload = {
      title: this.newTitle.trim(),
      category: this.newCategory.trim(),
      description: this.newDescription.trim(),
      published: this.published,
      courseType: this.resolvedType(),
      level: this.level
    };

    if (this.editingSlug) {
      this.service.updateCourseLocal(this.editingSlug, payload);
      this.courses = this.courses.map(c => c.slug === this.editingSlug ? { ...c, ...payload } : c);
      this.saving = false;
      this.message = 'Course updated.';
      this.editingSlug = null;
      this.showForm = false;
      this.resetFields();
      return;
    }

    this.service.createCourse(payload).subscribe({
      next: course => {
        const enriched = { ...course, courseType: payload.courseType, level: payload.level };
        this.service.updateCourseLocal(course.slug, { courseType: payload.courseType, level: payload.level });
        this.courses = [enriched, ...this.courses];
        this.message = 'Course created successfully.';
        this.resetFields();
        this.saving = false;
      },
      error: () => {
        this.error = 'Unable to create course. Please check the backend connection.';
        this.saving = false;
      }
    });
  }

  togglePublish(course: Course) {
    const published = !course.published;
    this.service.updateCourseLocal(course.slug, { published });
    this.courses = this.courses.map(c => c.slug === course.slug ? { ...c, published } : c);
  }

  removeCourse(course: Course) {
    this.service.deleteCourseLocal(course.slug);
    this.courses = this.courses.filter(c => c.slug !== course.slug);
    this.confirmCancelSlug = null;
  }

  chapterCount(course: Course): number {
    return this.service.chaptersForCourse(course.slug).length || this.service.chaptersForCourse(course.title).length;
  }

  courseThumb(course: Course): string | null {
    const first = this.service.chaptersForCourse(course.slug)[0] || this.service.chaptersForCourse(course.title)[0];
    return this.service.youtubeThumbnail(first?.url);
  }
}
