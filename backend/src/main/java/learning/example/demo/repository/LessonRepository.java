package learning.example.demo.repository;
import learning.example.demo.model.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;
public interface LessonRepository extends JpaRepository<Lesson,UUID>{}
