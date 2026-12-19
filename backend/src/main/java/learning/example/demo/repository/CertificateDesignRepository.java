package learning.example.demo.repository;
import learning.example.demo.model.CertificateDesign;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;
public interface CertificateDesignRepository extends JpaRepository<CertificateDesign,UUID>{}
