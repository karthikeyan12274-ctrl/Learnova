package learning.example.demo.repository;

import learning.example.demo.model.Certificate;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CertificateRepository extends JpaRepository<Certificate, UUID> {
    Optional<Certificate> findByCertificateCodeIgnoreCase(String certificateCode);

    Optional<Certificate> findByUserIdAndCourseId(UUID userId, UUID courseId);

    boolean existsByCertificateCode(String certificateCode);

    List<Certificate> findByUserEmailIgnoreCaseOrderByIssuedAtDesc(String userEmail);
}
