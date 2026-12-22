package learning.example.demo.repository;

import learning.example.demo.model.Flashcard;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FlashcardRepository extends JpaRepository<Flashcard, UUID> {
    List<Flashcard> findByUserIdAndCourseSlugAndLessonKeyOrderByNextReviewAtAscCreatedAtAsc(
            UUID userId, String courseSlug, String lessonKey);

    List<Flashcard> findByUserIdAndCourseSlugAndLessonKeyAndNextReviewAtLessThanEqualOrderByNextReviewAtAsc(
            UUID userId, String courseSlug, String lessonKey, Instant cutoff);

    List<Flashcard> findByUserIdAndNextReviewAtLessThanEqualOrderByNextReviewAtAsc(UUID userId, Instant cutoff);

    List<Flashcard> findByUserIdOrderByNextReviewAtAscCreatedAtAsc(UUID userId);

    Optional<Flashcard> findByIdAndUserId(UUID id, UUID userId);
}
