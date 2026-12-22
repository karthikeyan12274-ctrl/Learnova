package learning.example.demo.repository;

import learning.example.demo.model.LessonNote;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LessonNoteRepository extends JpaRepository<LessonNote, UUID> {
    List<LessonNote> findByUserIdAndCourseSlugAndLessonKeyOrderByTimestampSecondsAscCreatedAtAsc(
            UUID userId, String courseSlug, String lessonKey);

    Optional<LessonNote> findByIdAndUserId(UUID id, UUID userId);
}
