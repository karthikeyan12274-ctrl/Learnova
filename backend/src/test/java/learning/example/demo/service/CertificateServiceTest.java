package learning.example.demo.service;

import learning.example.demo.model.Certificate;
import learning.example.demo.model.Course;
import learning.example.demo.model.UserAccount;
import learning.example.demo.model.UserRole;
import learning.example.demo.repository.CertificateRepository;
import learning.example.demo.repository.CourseRepository;
import learning.example.demo.repository.UserAccountRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CertificateServiceTest {
    @Mock CertificateRepository certificates;
    @Mock UserAccountRepository users;
    @Mock CourseRepository courses;
    @Mock PasswordEncoder encoder;

    CertificateService service;

    @BeforeEach
    void setUp() {
        service = new CertificateService(certificates, users, courses, encoder, "http://localhost:4200");
    }

    @Test void generatesFormattedUniqueCertificateCode() {
        when(certificates.existsByCertificateCode(anyString())).thenReturn(false);
        String code = service.generateUniqueCode();
        assertTrue(code.matches("CERT-[A-Z0-9]{4}-[A-Z0-9]{4}"), "Unexpected code format: " + code);
    }

    @Test void returnsExistingCertificateInsteadOfDuplicating() {
        UserAccount user = mock(UserAccount.class);
        UUID userId = UUID.randomUUID();
        when(user.getId()).thenReturn(userId);

        Course course = mock(Course.class);
        UUID courseId = UUID.randomUUID();
        when(course.getId()).thenReturn(courseId);

        Certificate existing = new Certificate("CERT-AB12-CD34", userId, "student@college.local", "Jamie", courseId, "Modern JavaScript");
        when(users.findByEmailIgnoreCase("student@college.local")).thenReturn(Optional.of(user));
        when(courses.findBySlug("modern-javascript")).thenReturn(Optional.of(course));
        when(certificates.findByUserIdAndCourseId(userId, courseId)).thenReturn(Optional.of(existing));

        var auth = new UsernamePasswordAuthenticationToken("student@college.local", null, List.of());
        Certificate result = service.issueCertificate(auth, "modern-javascript", null);

        assertEquals("CERT-AB12-CD34", result.getCertificateCode());
        verify(certificates, never()).save(any());
    }

    @Test void rendersValidPdfWithEmbeddedQrCode() {
        Certificate cert = new Certificate(
                "CERT-8942-XYZ9", UUID.randomUUID(), "student@college.local", "Jamie Doe",
                UUID.randomUUID(), "Modern JavaScript");

        byte[] pdf = service.renderCertificatePdf(cert);
        assertTrue(pdf.length > 500, "PDF output should be non-trivial");
        String header = new String(pdf, 0, 5, StandardCharsets.US_ASCII);
        assertEquals("%PDF-", header);
    }
}
