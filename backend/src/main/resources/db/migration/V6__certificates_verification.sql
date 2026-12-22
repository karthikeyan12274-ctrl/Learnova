ALTER TABLE enrollments
  ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS',
  ADD COLUMN completed_at TIMESTAMP NULL;

ALTER TABLE certificates
  ADD COLUMN certificate_code VARCHAR(40) NULL,
  ADD COLUMN user_id BINARY(16) NULL,
  ADD COLUMN student_name VARCHAR(160) NULL,
  ADD COLUMN course_title VARCHAR(200) NULL;

-- Backfill unique codes for any pre-existing rows before enforcing NOT NULL + UNIQUE
UPDATE certificates
SET certificate_code = CONCAT('CERT-', UPPER(SUBSTRING(REPLACE(UUID(), '-', ''), 1, 4)), '-', UPPER(SUBSTRING(REPLACE(UUID(), '-', ''), 5, 4)))
WHERE certificate_code IS NULL;

ALTER TABLE certificates
  MODIFY COLUMN certificate_code VARCHAR(40) NOT NULL,
  ADD UNIQUE KEY uq_certificates_code (certificate_code),
  ADD UNIQUE KEY uq_certificates_user_course (user_id, course_id),
  ADD CONSTRAINT fk_certificates_user FOREIGN KEY (user_id) REFERENCES users(id),
  ADD INDEX idx_certificates_code (certificate_code);
