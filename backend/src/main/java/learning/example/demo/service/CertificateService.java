package learning.example.demo.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import learning.example.demo.model.Certificate;
import learning.example.demo.model.Course;
import learning.example.demo.model.UserAccount;
import learning.example.demo.model.UserRole;
import learning.example.demo.repository.CertificateRepository;
import learning.example.demo.repository.CourseRepository;
import learning.example.demo.repository.UserAccountRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.security.SecureRandom;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class CertificateService {
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final DateTimeFormatter ISSUE_DATE_FMT = DateTimeFormatter.ofPattern("MMMM d, yyyy").withZone(ZoneOffset.UTC);

    private final CertificateRepository certificates;
    private final UserAccountRepository users;
    private final CourseRepository courses;
    private final PasswordEncoder encoder;
    private final String frontendUrl;
    private final String signatoryName;
    private final String signatoryTitle;
    private final String defaultSignatureDataUri;

    public CertificateService(
            CertificateRepository certificates,
            UserAccountRepository users,
            CourseRepository courses,
            PasswordEncoder encoder,
            @Value("${app.frontend-url:http://localhost:4200}") String frontendUrl,
            @Value("${app.certificate.signatory-name:Madhumitha, PhD}") String signatoryName,
            @Value("${app.certificate.signatory-title:Academic Director}") String signatoryTitle) {
        this.certificates = certificates;
        this.users = users;
        this.courses = courses;
        this.encoder = encoder;
        this.frontendUrl = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
        this.signatoryName = signatoryName;
        this.signatoryTitle = signatoryTitle;
        this.defaultSignatureDataUri = loadDefaultSignatureDataUri();
    }

    // Backwards-compatible constructor used by unit tests
    CertificateService(
            CertificateRepository certificates,
            UserAccountRepository users,
            CourseRepository courses,
            PasswordEncoder encoder,
            String frontendUrl) {
        this(certificates, users, courses, encoder, frontendUrl,
                "Madhumitha, PhD", "Academic Director");
    }

    private static String loadDefaultSignatureDataUri() {
        try {
            ClassPathResource resource = new ClassPathResource("certificate/director-signature.png");
            if (!resource.exists()) return "";
            try (InputStream in = resource.getInputStream()) {
                byte[] bytes = in.readAllBytes();
                return "data:image/png;base64," + Base64.getEncoder().encodeToString(bytes);
            }
        } catch (Exception ignored) {
            return "";
        }
    }

    @Transactional
    public Certificate issueCertificate(Authentication auth, String courseSlug, String studentNameOverride) {
        UserAccount user = resolveUser(auth);
        Course course = courses.findBySlug(courseSlug.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));

        // Prevent duplicate certificates for the same (user_id, course_id)
        return certificates.findByUserIdAndCourseId(user.getId(), course.getId())
                .orElseGet(() -> {
                    String code = generateUniqueCode();
                    String displayName = (studentNameOverride != null && !studentNameOverride.isBlank())
                            ? studentNameOverride.trim()
                            : user.getName();
                    return certificates.save(new Certificate(
                            code, user.getId(), user.getEmail(), displayName, course.getId(), course.getTitle()));
                });
    }

    @Transactional(readOnly = true)
    public List<Certificate> listForUser(Authentication auth) {
        UserAccount user = resolveUser(auth);
        return certificates.findByUserEmailIgnoreCaseOrderByIssuedAtDesc(user.getEmail());
    }

    @Transactional(readOnly = true)
    public Certificate findByCode(String certificateCode) {
        return certificates.findByCertificateCodeIgnoreCase(certificateCode.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Certificate not found"));
    }

    public String verificationUrl(String certificateCode) {
        return frontendUrl + "/verify/" + certificateCode;
    }

    public String getSignatoryName() { return signatoryName; }
    public String getSignatoryTitle() { return signatoryTitle; }

    public String generateUniqueCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            String candidate = "CERT-" + randomSegment(4) + "-" + randomSegment(4);
            if (!certificates.existsByCertificateCode(candidate)) {
                return candidate;
            }
        }
        return "CERT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private static String randomSegment(int len) {
        StringBuilder sb = new StringBuilder(len);
        for (int i = 0; i < len; i++) {
            sb.append(CODE_ALPHABET.charAt(RANDOM.nextInt(CODE_ALPHABET.length())));
        }
        return sb.toString();
    }

    public byte[] renderCertificatePdf(Certificate cert) {
        String verifyUrl = verificationUrl(cert.getCertificateCode());
        String qrDataUri = generateQrDataUri(verifyUrl, 160);
        String html = buildCertificateHtml(cert, verifyUrl, qrDataUri);

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PdfRendererBuilder builder = new PdfRendererBuilder();
            builder.useFastMode();
            builder.withHtmlContent(html, null);
            builder.toStream(out);
            builder.run();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate certificate PDF", ex);
        }
    }

    String generateQrDataUri(String content, int sizePx) {
        try {
            QRCodeWriter writer = new QRCodeWriter();
            BitMatrix matrix = writer.encode(content, BarcodeFormat.QR_CODE, sizePx, sizePx);
            ByteArrayOutputStream png = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", png);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(png.toByteArray());
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate QR code", ex);
        }
    }

    String buildCertificateHtml(Certificate cert, String verifyUrl, String qrDataUri) {
        String name = escapeXml(cert.getStudentName() != null && !cert.getStudentName().isBlank()
                ? cert.getStudentName()
                : cert.getUserEmail());
        String course = escapeXml(cert.getCourseTitle() != null ? cert.getCourseTitle() : "Learnova Course");
        String code = escapeXml(cert.getCertificateCode());
        String issuedDate = escapeXml(ISSUE_DATE_FMT.format(cert.getIssuedAt()));
        String safeVerifyUrl = escapeXml(verifyUrl);
        String safeSigner = escapeXml(signatoryName);
        String safeTitle = escapeXml(signatoryTitle);
        String sigBlock = defaultSignatureDataUri.isBlank()
                ? ""
                : "<img class=\"sig-img\" src=\"" + defaultSignatureDataUri + "\" alt=\"Authorized Signature\"/>";

        return """
                <!DOCTYPE html>
                <html xmlns="http://www.w3.org/1999/xhtml">
                <head>
                  <meta charset="UTF-8"/>
                  <style>
                    @page { size: A4 landscape; margin: 0; }
                    body { margin: 0; padding: 28px; font-family: Helvetica, Arial, sans-serif; background: #f5f3ff; color: #121a2a; }
                    .frame { border: 6px solid #5b45e8; border-radius: 12px; background: #ffffff; padding: 14px; }
                    .inner { border: 2px solid #d8b4fe; border-radius: 8px; padding: 36px 54px; text-align: center; }
                    .brand { color: #6d28d9; font-size: 16px; font-weight: bold; letter-spacing: 3px; text-transform: uppercase; margin-bottom: 10px; }
                    h1 { font-size: 38px; margin: 6px 0 8px 0; color: #1e1b4b; letter-spacing: 1px; }
                    .subtitle { font-size: 14px; color: #64748b; margin-bottom: 22px; }
                    .recipient { font-size: 34px; font-weight: bold; color: #6d28d9; border-bottom: 2px solid #e9d5ff; display: inline-block; padding: 0 28px 8px 28px; margin: 10px 0 18px 0; }
                    .statement { font-size: 14px; color: #475569; margin: 6px 0; }
                    .course { font-size: 24px; font-weight: bold; color: #121a2a; margin: 10px 0 18px 0; }
                    .footer { width: 100%%; margin-top: 18px; border-collapse: collapse; }
                    .footer td { vertical-align: bottom; padding: 4px 10px; }
                    .sig-img { max-height: 64px; max-width: 170px; display: block; margin: 0 auto 2px auto; }
                    .sig-line { border-top: 1px solid #94a3b8; width: 190px; margin: 0 auto 6px auto; }
                    .meta-label { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; }
                    .meta-val { font-size: 13px; font-weight: bold; color: #121a2a; margin-top: 2px; }
                    .qr { width: 104px; height: 104px; border: 1px solid #e2e8f0; padding: 4px; border-radius: 6px; }
                    .verify-text { font-size: 9px; color: #64748b; margin-top: 4px; }
                  </style>
                </head>
                <body>
                  <div class="frame">
                    <div class="inner">
                      <div class="brand">LEARNOVA ACADEMY</div>
                      <h1>Certificate of Completion</h1>
                      <div class="subtitle">This certifies that</div>
                      <div class="recipient">%s</div>
                      <div class="statement">has successfully watched all video lessons, passed the course assessment, and been approved by the administrator for</div>
                      <div class="course">%s</div>
                      <table class="footer">
                        <tr>
                          <td style="width:33%%; text-align:left;">
                            <div class="meta-label">Issued On</div>
                            <div class="meta-val">%s</div>
                            <div class="meta-label" style="margin-top:12px;">Verification ID</div>
                            <div class="meta-val">%s</div>
                          </td>
                          <td style="width:34%%; text-align:center;">
                            %s
                            <div class="sig-line"></div>
                            <div class="meta-val">%s</div>
                            <div class="meta-label">%s</div>
                          </td>
                          <td style="width:33%%; text-align:right;">
                            <img class="qr" src="%s" alt="Verification QR Code"/>
                            <div class="verify-text">Scan to verify: %s</div>
                          </td>
                        </tr>
                      </table>
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(name, course, issuedDate, code, sigBlock, safeSigner, safeTitle, qrDataUri, safeVerifyUrl);
    }

    private UserAccount resolveUser(Authentication auth) {
        if (auth != null && auth.isAuthenticated() && auth.getName() != null
                && !auth.getName().isBlank() && !"anonymousUser".equalsIgnoreCase(auth.getName())) {
            return users.findByEmailIgnoreCase(auth.getName())
                    .orElseGet(this::demoStudent);
        }
        return demoStudent();
    }

    private UserAccount demoStudent() {
        return users.findByEmailIgnoreCase("student@college.local")
                .orElseGet(() -> users.save(new UserAccount("College Student", "student@college.local",
                        encoder.encode("college-demo"), UserRole.STUDENT)));
    }

    private static String escapeXml(String input) {
        if (input == null) return "";
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}
