package learning.example.demo.model;

import jakarta.persistence.*;
import org.hibernate.annotations.UuidGenerator;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "flashcards")
public class Flashcard {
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

    @Column(nullable = false, length = 500)
    private String front;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String back;

    @Column(name = "source_note_id")
    private UUID sourceNoteId;

    @Column(name = "ease_factor", nullable = false, precision = 4, scale = 2)
    private BigDecimal easeFactor = new BigDecimal("2.50");

    @Column(name = "interval_days", nullable = false)
    private int intervalDays;

    @Column(nullable = false)
    private int repetitions;

    @Column(nullable = false)
    private int lapses;

    @Column(name = "next_review_at", nullable = false)
    private Instant nextReviewAt;

    @Column(name = "last_reviewed_at")
    private Instant lastReviewedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Flashcard() {}

    public Flashcard(UUID userId, String courseSlug, String lessonKey, String front, String back, UUID sourceNoteId) {
        this.userId = userId;
        this.courseSlug = courseSlug;
        this.lessonKey = lessonKey;
        this.front = front;
        this.back = back;
        this.sourceNoteId = sourceNoteId;
        Instant now = Instant.now();
        this.nextReviewAt = now;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getCourseSlug() { return courseSlug; }
    public String getLessonKey() { return lessonKey; }
    public String getFront() { return front; }
    public String getBack() { return back; }
    public UUID getSourceNoteId() { return sourceNoteId; }
    public BigDecimal getEaseFactor() { return easeFactor; }
    public int getIntervalDays() { return intervalDays; }
    public int getRepetitions() { return repetitions; }
    public int getLapses() { return lapses; }
    public Instant getNextReviewAt() { return nextReviewAt; }
    public Instant getLastReviewedAt() { return lastReviewedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void applyReview(BigDecimal easeFactor, int intervalDays, int repetitions, int lapses, Instant reviewedAt, Instant nextReviewAt) {
        this.easeFactor = easeFactor;
        this.intervalDays = intervalDays;
        this.repetitions = repetitions;
        this.lapses = lapses;
        this.lastReviewedAt = reviewedAt;
        this.nextReviewAt = nextReviewAt;
        this.updatedAt = reviewedAt;
    }
}
