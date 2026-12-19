package learning.example.demo.repository;
import learning.example.demo.model.Examination; import org.springframework.data.jpa.repository.JpaRepository; import java.util.UUID;
public interface ExaminationRepository extends JpaRepository<Examination,UUID>{}
