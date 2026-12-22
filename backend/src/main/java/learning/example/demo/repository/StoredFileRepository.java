package learning.example.demo.repository;
import learning.example.demo.model.StoredFile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;
public interface StoredFileRepository extends JpaRepository<StoredFile,UUID>{
    List<StoredFile> findByKindOrderByCreatedAtDesc(String kind);
    List<StoredFile> findAllByOrderByCreatedAtDesc();
}
