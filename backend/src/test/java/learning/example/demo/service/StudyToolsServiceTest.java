package learning.example.demo.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import learning.example.demo.ai.AiService;
import learning.example.demo.model.Flashcard;
import learning.example.demo.repository.FlashcardRepository;
import learning.example.demo.repository.LessonNoteRepository;
import learning.example.demo.repository.UserAccountRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudyToolsServiceTest {
    @Mock LessonNoteRepository notes;
    @Mock FlashcardRepository flashcards;
    @Mock UserAccountRepository users;
    @Mock PasswordEncoder encoder;
    @Mock AiService aiService;

    StudyToolsService service;

    @BeforeEach
    void setUp() {
        service = new StudyToolsService(notes, flashcards, users, encoder, new SpacedRepetitionService(), aiService, new ObjectMapper());
    }

    @Test void parsesMarkdownFencedJsonArray() {
        String raw = """
                ```json
                [
                  {"front": "What is SM-2?", "back": "A spaced repetition algorithm using ease factor and intervals."},
                  {"front": "What happens on quality < 3?", "back": "Repetitions reset to 0 and lapses increment."}
                ]
                ```
                """;
        var cards = service.parseGeneratedCards(raw, 5);
        assertEquals(2, cards.size());
        assertEquals("What is SM-2?", cards.getFirst().front());
    }

    @Test void generatesAndPersistsFlashcardsFromSourceText() {
        UUID userId = UUID.randomUUID();
        when(aiService.ask(anyString(), isNull())).thenReturn(
                "[{\"front\":\"Q1\",\"back\":\"A1\"},{\"front\":\"Q2\",\"back\":\"A2\"}]");
        when(flashcards.save(any(Flashcard.class))).thenAnswer(inv -> inv.getArgument(0));

        List<Flashcard> created = service.generateFlashcards(userId, "modern-javascript", "lesson-1", "Closures capture lexical scope.", 2, null);
        assertEquals(2, created.size());
        assertEquals("modern-javascript", created.get(0).getCourseSlug());
        assertEquals("Q1", created.get(0).getFront());
        verify(flashcards, times(2)).save(any(Flashcard.class));
    }

    @Test void rejectsGenerationWithoutNotesOrSourceText() {
        UUID userId = UUID.randomUUID();
        when(notes.findByUserIdAndCourseSlugAndLessonKeyOrderByTimestampSecondsAscCreatedAtAsc(userId, "js", "l1"))
                .thenReturn(List.of());
        assertThrows(IllegalArgumentException.class,
                () -> service.generateFlashcards(userId, "js", "l1", "   ", 3, null));
    }
}
