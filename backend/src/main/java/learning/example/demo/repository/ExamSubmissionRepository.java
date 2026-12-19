package learning.example.demo.repository;
import learning.example.demo.model.ExamSubmission; import org.springframework.data.jpa.repository.JpaRepository; import java.util.UUID;
public interface ExamSubmissionRepository extends JpaRepository<ExamSubmission,UUID>{}
