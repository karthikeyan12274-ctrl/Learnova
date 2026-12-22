import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgIf } from '@angular/common';
import { AuthService } from '../services/auth.service';

@Component({
  standalone: true,
  imports: [RouterLink, FormsModule, NgIf],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <a routerLink="/" class="back">← Back to home</a>
        <div class="auth-brand brand">
          <span class="brand-mark">L</span>
          <b>learnova</b>
        </div>
        <span class="eyebrow">Student portal</span>
        <h1>Student sign in</h1>
        <p class="muted">Access your courses, timestamped notes, and SM-2 flashcards.</p>

        <form (ngSubmit)="submit()">
          <label>
            Username or email
            <input type="text" name="username" [(ngModel)]="username" autocomplete="username" placeholder="student" required>
          </label>
          <label>
            Password
            <input type="password" name="password" [(ngModel)]="password" autocomplete="current-password" placeholder="Enter password" required>
          </label>
          <p class="error" *ngIf="error">{{ error }}</p>
          <button type="submit" class="button full" [disabled]="loading">
            {{ loading ? 'Signing in...' : 'Sign in to Student Portal' }}
          </button>
        </form>

        <div class="demo-hint">
          <span><b>Demo credentials:</b> <code>student</code> / <code>student</code></span>
          <small>Local preview login. Email accounts authenticate via the backend API.</small>
        </div>

        <p class="auth-foot">
          <a routerLink="/courses">Browse published courses</a>
        </p>
      </div>
    </div>
  `
})
export class StudentLoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  username = '';
  password = '';
  error = '';
  loading = false;

  constructor() {
    if (this.auth.isStudent()) {
      void this.router.navigateByUrl('/student');
    } else if (this.auth.isAdmin()) {
      void this.router.navigateByUrl('/admin');
    }
  }

  submit() {
    this.error = '';
    this.loading = true;
    this.auth.login('STUDENT', this.username, this.password).subscribe(res => {
      this.loading = false;
      if (res.ok) {
        void this.router.navigateByUrl('/student');
      } else {
        this.error = res.error || 'Sign in failed.';
      }
    });
  }
}
