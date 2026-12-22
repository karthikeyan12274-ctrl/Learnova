package learning.example.demo.repository;
import learning.example.demo.model.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface CourseRepository extends JpaRepository<Course,UUID>{Optional<Course> findBySlug(String slug); boolean existsBySlug(String slug); List<Course> findByPublishedTrueOrderByCreatedAtDesc();}
