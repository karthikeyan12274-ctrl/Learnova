package learning.example.demo.repository;
import learning.example.demo.model.Survey;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;
public interface SurveyRepository extends JpaRepository<Survey,UUID>{}
