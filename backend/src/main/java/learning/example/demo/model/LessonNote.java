package learning.example.demo.model;

import jakarta.persistence.*;
import org.hibernate.annotations.UuidGenerator;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "lesson_notes")
public class LessonNote {
    @Id
    @GeneratedValue
    @UuidGenerator
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "course_slug", nullable = false, length = 220)
    private String courseSlug;

    @Column(name = "lesson_key", nullable = false, length = 220)
    private String lessonKey;

    @Column(name = "timestamp_seconds", nullable = false)
    private int timestampSeconds;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected LessonNote() {}

    public LessonNote(UUID userId, String courseSlug, String lessonKey, int timestampSeconds, String content) {
        this.userId = userId;
        this.courseSlug = courseSlug;
        this.lessonKey = lessonKey;
        this.timestampSeconds = Math.max(0, timestampSeconds);
        this.content = content;
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getCourseSlug() { return courseSlug; }
    public String getLessonKey() { return lessonKey; }
    public int getTimestampSeconds() { return timestampSeconds; }
    public String getContent() { return content; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void update(int timestampSeconds, String content) {
        this.timestampSeconds = Math.max(0, timestampSeconds);
        this.content = content;
        this.updatedAt = Instant.now();
    }
}
