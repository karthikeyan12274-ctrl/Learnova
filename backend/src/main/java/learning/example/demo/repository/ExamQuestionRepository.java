package learning.example.demo.repository;
import learning.example.demo.model.ExamQuestion; import org.springframework.data.jpa.repository.JpaRepository; import java.util.*;
public interface ExamQuestionRepository extends JpaRepository<ExamQuestion,UUID>{List<ExamQuestion> findByExaminationId(UUID examinationId);}
