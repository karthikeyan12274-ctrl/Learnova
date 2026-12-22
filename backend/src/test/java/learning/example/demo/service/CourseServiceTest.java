package learning.example.demo.service;

import learning.example.demo.model.Course;
import learning.example.demo.repository.CourseRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CourseServiceTest {
    @Mock CourseRepository courses;
    @InjectMocks CourseService service;

    @Test void createsCourseWithNormalizedUniqueSlug() {
        when(courses.existsBySlug("java-21")).thenReturn(false);
        when(courses.save(any(Course.class))).thenAnswer(call -> call.getArgument(0));
        Course result = service.create(" Java 21 ", " Backend ", " Fundamentals ", true);
        assertEquals("java-21", result.getSlug());
        assertEquals("Java 21", result.getTitle());
        assertTrue(result.isPublished());
        verify(courses).save(any(Course.class));
    }

    @Test void createsAnotherSlugWhenTitleAlreadyExists() {
        when(courses.existsBySlug("java-21")).thenReturn(true);
        when(courses.existsBySlug("java-21-2")).thenReturn(false);
        when(courses.save(any(Course.class))).thenAnswer(call -> call.getArgument(0));
        assertEquals("java-21-2", service.create("Java 21", "Backend", "Fundamentals", false).getSlug());
    }

    @Test void updatesExistingCourse() {
        UUID id = UUID.randomUUID();
        Course course = new Course(null, "Old title", "old-title", "Other", "Old", false);
        when(courses.findById(id)).thenReturn(java.util.Optional.of(course));
        when(courses.save(course)).thenReturn(course);
        Course updated = service.update(id, "New title", "Science", "Course details", true);
        assertEquals("New title", updated.getTitle());
        assertTrue(updated.isPublished());
    }
}
