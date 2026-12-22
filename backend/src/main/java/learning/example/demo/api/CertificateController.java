package learning.example.demo.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import learning.example.demo.model.Certificate;
import learning.example.demo.service.CertificateService;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/certificates")
public class CertificateController {
    private final CertificateService certificateService;

    public CertificateController(CertificateService certificateService) {
        this.certificateService = certificateService;
    }

    @PostMapping("/issue")
    @ResponseStatus(HttpStatus.CREATED)
    public CertificateResponse issue(Authentication auth, @Valid @RequestBody IssueCertificateRequest req) {
        Certificate cert = certificateService.issueCertificate(auth, req.courseSlug(), req.studentName());
        return CertificateResponse.from(cert, certificateService.verificationUrl(cert.getCertificateCode()));
    }

    @GetMapping("/mine")
    public List<CertificateResponse> mine(Authentication auth) {
        return certificateService.listForUser(auth).stream()
                .map(c -> CertificateResponse.from(c, certificateService.verificationUrl(c.getCertificateCode())))
                .toList();
    }

    @GetMapping("/verify/{certificateCode}")
    public VerifyResponse verify(@PathVariable String certificateCode) {
        Certificate cert = certificateService.findByCode(certificateCode);
        return new VerifyResponse(
                true,
                cert.getCertificateCode(),
                cert.getStudentName() != null ? cert.getStudentName() : cert.getUserEmail(),
                cert.getCourseTitle(),
                cert.getIssuedAt(),
                certificateService.verificationUrl(cert.getCertificateCode()));
    }

    @GetMapping("/{certificateCode}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable String certificateCode) {
        Certificate cert = certificateService.findByCode(certificateCode);
        byte[] pdf = certificateService.renderCertificatePdf(cert);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + cert.getCertificateCode() + ".pdf\"")
                .body(pdf);
    }

    public record IssueCertificateRequest(@NotBlank String courseSlug, String studentName) {}

    public record CertificateResponse(
            UUID id, String certificateCode, String studentName, String userEmail,
            UUID courseId, String courseTitle, Instant issuedAt, String verificationUrl, String pdfUrl) {
        static CertificateResponse from(Certificate c, String verifyUrl) {
            return new CertificateResponse(
                    c.getId(), c.getCertificateCode(), c.getStudentName(), c.getUserEmail(),
                    c.getCourseId(), c.getCourseTitle(), c.getIssuedAt(), verifyUrl,
                    "/api/certificates/" + c.getCertificateCode() + "/pdf");
        }
    }

    public record VerifyResponse(
            boolean valid, String certificateCode, String studentName, String courseTitle,
            Instant issuedAt, String verificationUrl) {}
}
