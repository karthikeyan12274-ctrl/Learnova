CREATE TABLE lesson_notes (
  id BINARY(16) PRIMARY KEY,
  user_id BINARY(16) NOT NULL,
  course_slug VARCHAR(220) NOT NULL,
  lesson_key VARCHAR(220) NOT NULL,
  timestamp_seconds INT NOT NULL DEFAULT 0,
  content TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_lesson_notes_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_lesson_notes_user_lesson (user_id, course_slug, lesson_key, timestamp_seconds)
);

CREATE TABLE flashcards (
  id BINARY(16) PRIMARY KEY,
  user_id BINARY(16) NOT NULL,
  course_slug VARCHAR(220) NOT NULL,
  lesson_key VARCHAR(220) NOT NULL,
  front VARCHAR(500) NOT NULL,
  back TEXT NOT NULL,
  source_note_id BINARY(16) NULL,
  ease_factor DECIMAL(4,2) NOT NULL DEFAULT 2.50,
  interval_days INT NOT NULL DEFAULT 0,
  repetitions INT NOT NULL DEFAULT 0,
  lapses INT NOT NULL DEFAULT 0,
  next_review_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_flashcards_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_flashcards_source_note FOREIGN KEY (source_note_id) REFERENCES lesson_notes(id) ON DELETE SET NULL,
  INDEX idx_flashcards_user_lesson (user_id, course_slug, lesson_key),
  INDEX idx_flashcards_user_due (user_id, next_review_at)
);
