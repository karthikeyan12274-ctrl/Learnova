package learning.example.demo.repository;
import learning.example.demo.model.StudentSettings; import org.springframework.data.jpa.repository.JpaRepository; import java.util.UUID;
public interface StudentSettingsRepository extends JpaRepository<StudentSettings,UUID>{}
