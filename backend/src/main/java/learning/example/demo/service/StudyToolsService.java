package learning.example.demo.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import learning.example.demo.ai.AiService;
import learning.example.demo.model.Flashcard;
import learning.example.demo.model.LessonNote;
import learning.example.demo.model.UserAccount;
import learning.example.demo.model.UserRole;
import learning.example.demo.repository.FlashcardRepository;
import learning.example.demo.repository.LessonNoteRepository;
import learning.example.demo.repository.UserAccountRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@Service
public class StudyToolsService {
    private static final String DEMO_STUDENT_EMAIL = "student@college.local";
    private final LessonNoteRepository notes;
    private final FlashcardRepository flashcards;
    private final UserAccountRepository users;
    private final PasswordEncoder encoder;
    private final SpacedRepetitionService srs;
    private final AiService aiService;
    private final ObjectMapper mapper;

    public StudyToolsService(
            LessonNoteRepository notes,
            FlashcardRepository flashcards,
            UserAccountRepository users,
            PasswordEncoder encoder,
            SpacedRepetitionService srs,
            AiService aiService,
            ObjectMapper mapper) {
        this.notes = notes;
        this.flashcards = flashcards;
        this.users = users;
        this.encoder = encoder;
        this.srs = srs;
        this.aiService = aiService;
        this.mapper = mapper;
    }

    public UUID resolveUserId(Authentication auth) {
        if (auth != null && auth.isAuthenticated() && auth.getName() != null && !auth.getName().isBlank() && !"anonymousUser".equalsIgnoreCase(auth.getName())) {
            return users.findByEmailIgnoreCase(auth.getName())
                    .map(UserAccount::getId)
                    .orElseGet(this::demoStudentId);
        }
        return demoStudentId();
    }

    private UUID demoStudentId() {
        return users.findByEmailIgnoreCase(DEMO_STUDENT_EMAIL)
                .orElseGet(() -> users.save(new UserAccount("College Student", DEMO_STUDENT_EMAIL, encoder.encode("college-demo"), UserRole.STUDENT)))
                .getId();
    }

    @Transactional(readOnly = true)
    public List<LessonNote> listNotes(UUID userId, String courseSlug, String lessonKey) {
        return notes.findByUserIdAndCourseSlugAndLessonKeyOrderByTimestampSecondsAscCreatedAtAsc(
                userId, courseSlug.trim(), lessonKey.trim());
    }

    @Transactional
    public LessonNote createNote(UUID userId, String courseSlug, String lessonKey, int timestampSeconds, String content) {
        return notes.save(new LessonNote(userId, courseSlug.trim(), lessonKey.trim(), timestampSeconds, content.trim()));
    }

    @Transactional
    public LessonNote updateNote(UUID userId, UUID id, int timestampSeconds, String content) {
        LessonNote note = notes.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Note not found"));
        note.update(timestampSeconds, content.trim());
        return notes.save(note);
    }

    @Transactional
    public void deleteNote(UUID userId, UUID id) {
        LessonNote note = notes.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Note not found"));
        notes.delete(note);
    }

    @Transactional(readOnly = true)
    public List<Flashcard> listFlashcards(UUID userId, String courseSlug, String lessonKey, boolean dueOnly) {
        boolean hasLesson = courseSlug != null && !courseSlug.isBlank() && lessonKey != null && !lessonKey.isBlank();
        Instant now = Instant.now();
        if (hasLesson) {
            return dueOnly
                    ? flashcards.findByUserIdAndCourseSlugAndLessonKeyAndNextReviewAtLessThanEqualOrderByNextReviewAtAsc(
                            userId, courseSlug.trim(), lessonKey.trim(), now)
                    : flashcards.findByUserIdAndCourseSlugAndLessonKeyOrderByNextReviewAtAscCreatedAtAsc(
                            userId, courseSlug.trim(), lessonKey.trim());
        }
        return dueOnly
                ? flashcards.findByUserIdAndNextReviewAtLessThanEqualOrderByNextReviewAtAsc(userId, now)
                : flashcards.findByUserIdOrderByNextReviewAtAscCreatedAtAsc(userId);
    }

    @Transactional
    public Flashcard createFlashcard(UUID userId, String courseSlug, String lessonKey, String front, String back, UUID sourceNoteId) {
        UUID verifiedNoteId = null;
        if (sourceNoteId != null) {
            verifiedNoteId = notes.findByIdAndUserId(sourceNoteId, userId)
                    .map(LessonNote::getId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Source note not found"));
        }
        return flashcards.save(new Flashcard(userId, courseSlug.trim(), lessonKey.trim(), trimMax(front, 500), back.trim(), verifiedNoteId));
    }

    @Transactional
    public Flashcard reviewFlashcard(UUID userId, UUID id, int quality) {
        Flashcard card = flashcards.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Flashcard not found"));
        Instant now = Instant.now();
        var result = srs.schedule(card.getEaseFactor(), card.getIntervalDays(), card.getRepetitions(), card.getLapses(), quality, now);
        card.applyReview(result.easeFactor(), result.intervalDays(), result.repetitions(), result.lapses(), now, result.nextReviewAt());
        return flashcards.save(card);
    }

    @Transactional
    public void deleteFlashcard(UUID userId, UUID id) {
        Flashcard card = flashcards.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Flashcard not found"));
        flashcards.delete(card);
    }

    @Transactional
    public List<Flashcard> generateFlashcards(UUID userId, String courseSlug, String lessonKey, String sourceText, int count, String lessonId) {
        int cappedCount = Math.max(1, Math.min(count, 10));
        String material = (sourceText == null || sourceText.isBlank())
                ? notes.findByUserIdAndCourseSlugAndLessonKeyOrderByTimestampSecondsAscCreatedAtAsc(userId, courseSlug.trim(), lessonKey.trim())
                        .stream()
                        .map(LessonNote::getContent)
                        .reduce((a, b) -> a + "\n" + b)
                        .orElse("")
                : sourceText.trim();

        if (material.isBlank() && (lessonId == null || lessonId.isBlank())) {
            throw new IllegalArgumentException("Add lesson notes or paste study text before generating flashcards");
        }

        String prompt = "Create exactly " + cappedCount + " concise active-recall flashcards as a JSON array of objects "
                + "with keys \"front\" (question, max 200 chars) and \"back\" (clear short answer). "
                + "Return only the JSON array with no extra commentary.\n\nStudy material:\n" + material;

        String raw = aiService.ask(prompt, lessonId);
        List<GeneratedPair> pairs = parseGeneratedCards(raw, cappedCount);
        if (pairs.isEmpty()) {
            throw new IllegalStateException("AI response did not contain usable flashcards");
        }

        List<Flashcard> saved = new ArrayList<>();
        for (GeneratedPair pair : pairs) {
            saved.add(flashcards.save(new Flashcard(userId, courseSlug.trim(), lessonKey.trim(),
                    trimMax(pair.front(), 500), pair.back().trim(), null)));
        }
        return saved;
    }

    List<GeneratedPair> parseGeneratedCards(String raw, int maxCards) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        String cleaned = raw.trim();
        if (cleaned.startsWith("```")) {
            int firstNewline = cleaned.indexOf('\n');
            if (firstNewline >= 0) {
                cleaned = cleaned.substring(firstNewline + 1);
            }
            if (cleaned.endsWith("```")) {
                cleaned = cleaned.substring(0, cleaned.length() - 3);
            }
            cleaned = cleaned.trim();
        }
        int start = cleaned.indexOf('[');
        int end = cleaned.lastIndexOf(']');
        if (start >= 0 && end > start) {
            cleaned = cleaned.substring(start, end + 1);
        }
        try {
            List<Map<String, Object>> rows = mapper.readValue(cleaned, new TypeReference<>() {});
            List<GeneratedPair> result = new ArrayList<>();
            for (Map<String, Object> row : rows) {
                if (result.size() >= maxCards) break;
                String front = Objects.toString(row.get("front"), "").trim();
                String back = Objects.toString(row.get("back"), "").trim();
                if (!front.isBlank() && !back.isBlank()) {
                    result.add(new GeneratedPair(front, back));
                }
            }
            return result;
        } catch (Exception ex) {
            return List.of();
        }
    }

    private static String trimMax(String value, int max) {
        String trimmed = value.trim();
        return trimmed.length() <= max ? trimmed : trimmed.substring(0, max);
    }

    record GeneratedPair(String front, String back) {}
}
