package learning.example.demo.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import learning.example.demo.model.Flashcard;
import learning.example.demo.model.LessonNote;
import learning.example.demo.service.StudyToolsService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/student")
public class StudyToolsController {
    private final StudyToolsService studyTools;

    public StudyToolsController(StudyToolsService studyTools) {
        this.studyTools = studyTools;
    }

    @GetMapping("/lessons/notes")
    public List<NoteResponse> listNotes(
            Authentication auth,
            @RequestParam @NotBlank String courseSlug,
            @RequestParam @NotBlank String lessonKey) {
        UUID userId = studyTools.resolveUserId(auth);
        return studyTools.listNotes(userId, courseSlug, lessonKey).stream().map(NoteResponse::from).toList();
    }

    @PostMapping("/lessons/notes")
    @ResponseStatus(HttpStatus.CREATED)
    public NoteResponse createNote(Authentication auth, @Valid @RequestBody CreateNoteRequest req) {
        UUID userId = studyTools.resolveUserId(auth);
        return NoteResponse.from(studyTools.createNote(userId, req.courseSlug(), req.lessonKey(), req.timestampSeconds(), req.content()));
    }

    @PutMapping("/lessons/notes/{id}")
    public NoteResponse updateNote(Authentication auth, @PathVariable UUID id, @Valid @RequestBody UpdateNoteRequest req) {
        UUID userId = studyTools.resolveUserId(auth);
        return NoteResponse.from(studyTools.updateNote(userId, id, req.timestampSeconds(), req.content()));
    }

    @DeleteMapping("/lessons/notes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteNote(Authentication auth, @PathVariable UUID id) {
        UUID userId = studyTools.resolveUserId(auth);
        studyTools.deleteNote(userId, id);
    }

    @GetMapping("/flashcards")
    public List<FlashcardResponse> listFlashcards(
            Authentication auth,
            @RequestParam(required = false) String courseSlug,
            @RequestParam(required = false) String lessonKey,
            @RequestParam(defaultValue = "false") boolean dueOnly) {
        UUID userId = studyTools.resolveUserId(auth);
        return studyTools.listFlashcards(userId, courseSlug, lessonKey, dueOnly).stream().map(FlashcardResponse::from).toList();
    }

    @PostMapping("/flashcards")
    @ResponseStatus(HttpStatus.CREATED)
    public FlashcardResponse createFlashcard(Authentication auth, @Valid @RequestBody CreateFlashcardRequest req) {
        UUID userId = studyTools.resolveUserId(auth);
        return FlashcardResponse.from(studyTools.createFlashcard(
                userId, req.courseSlug(), req.lessonKey(), req.front(), req.back(), req.sourceNoteId()));
    }

    @PostMapping("/flashcards/{id}/review")
    public FlashcardResponse reviewFlashcard(Authentication auth, @PathVariable UUID id, @Valid @RequestBody ReviewRequest req) {
        UUID userId = studyTools.resolveUserId(auth);
        return FlashcardResponse.from(studyTools.reviewFlashcard(userId, id, req.quality()));
    }

    @DeleteMapping("/flashcards/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFlashcard(Authentication auth, @PathVariable UUID id) {
        UUID userId = studyTools.resolveUserId(auth);
        studyTools.deleteFlashcard(userId, id);
    }

    @PostMapping("/flashcards/generate")
    @ResponseStatus(HttpStatus.CREATED)
    public List<FlashcardResponse> generateFlashcards(Authentication auth, @Valid @RequestBody GenerateFlashcardsRequest req) {
        UUID userId = studyTools.resolveUserId(auth);
        return studyTools.generateFlashcards(userId, req.courseSlug(), req.lessonKey(), req.sourceText(), req.count(), req.lessonId())
                .stream().map(FlashcardResponse::from).toList();
    }

    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
    public ErrorResponse unavailable(IllegalStateException ex) {
        return new ErrorResponse(ex.getMessage());
    }

    public record CreateNoteRequest(
            @NotBlank @Size(max = 220) String courseSlug,
            @NotBlank @Size(max = 220) String lessonKey,
            @Min(0) @Max(86400) int timestampSeconds,
            @NotBlank @Size(max = 10000) String content) {}

    public record UpdateNoteRequest(
            @Min(0) @Max(86400) int timestampSeconds,
            @NotBlank @Size(max = 10000) String content) {}

    public record NoteResponse(
            UUID id, String courseSlug, String lessonKey, int timestampSeconds, String content,
            Instant createdAt, Instant updatedAt) {
        static NoteResponse from(LessonNote n) {
            return new NoteResponse(n.getId(), n.getCourseSlug(), n.getLessonKey(), n.getTimestampSeconds(),
                    n.getContent(), n.getCreatedAt(), n.getUpdatedAt());
        }
    }

    public record CreateFlashcardRequest(
            @NotBlank @Size(max = 220) String courseSlug,
            @NotBlank @Size(max = 220) String lessonKey,
            @NotBlank @Size(max = 500) String front,
            @NotBlank @Size(max = 5000) String back,
            UUID sourceNoteId) {}

    public record ReviewRequest(@Min(0) @Max(5) int quality) {}

    public record GenerateFlashcardsRequest(
            @NotBlank @Size(max = 220) String courseSlug,
            @NotBlank @Size(max = 220) String lessonKey,
            @Size(max = 20000) String sourceText,
            @Min(1) @Max(10) int count,
            String lessonId) {}

    public record FlashcardResponse(
            UUID id, String courseSlug, String lessonKey, String front, String back, UUID sourceNoteId,
            BigDecimal easeFactor, int intervalDays, int repetitions, int lapses,
            Instant nextReviewAt, Instant lastReviewedAt, Instant createdAt, Instant updatedAt) {
        static FlashcardResponse from(Flashcard c) {
            return new FlashcardResponse(c.getId(), c.getCourseSlug(), c.getLessonKey(), c.getFront(), c.getBack(),
                    c.getSourceNoteId(), c.getEaseFactor(), c.getIntervalDays(), c.getRepetitions(), c.getLapses(),
                    c.getNextReviewAt(), c.getLastReviewedAt(), c.getCreatedAt(), c.getUpdatedAt());
        }
    }

    public record ErrorResponse(String error) {}
}
