package learning.example.demo.service;

import learning.example.demo.model.Course;
import learning.example.demo.repository.CourseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Service
public class CourseService {
    private final CourseRepository courses;
    public CourseService(CourseRepository courses) { this.courses = courses; }

    @Transactional
    public Course create(String title, String category, String description, boolean published) {
        String base = title.trim().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        String slug = base;
        int suffix = 2;
        while (courses.existsBySlug(slug)) slug = base + "-" + suffix++;
        return courses.save(new Course(null, title.trim(), slug, category.trim(), description.trim(), published));
    }

    @Transactional
    public Course update(UUID id, String title, String category, String description, boolean published) {
        Course course = courses.findById(id).orElseThrow(() -> new IllegalArgumentException("Course not found"));
        course.update(title.trim(), category.trim(), description.trim(), published);
        return courses.save(course);
    }
}
