package learning.example.demo.model;

import jakarta.persistence.*;
import org.hibernate.annotations.UuidGenerator;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "certificates")
public class Certificate {
    @Id
    @GeneratedValue
    @UuidGenerator
    private UUID id;

    @Column(name = "certificate_code", nullable = false, unique = true, length = 40)
    private String certificateCode;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "user_email", nullable = false, length = 320)
    private String userEmail;

    @Column(name = "student_name", length = 160)
    private String studentName;

    @Column(name = "course_id", nullable = false)
    private UUID courseId;

    @Column(name = "course_title", length = 200)
    private String courseTitle;

    @Column(name = "issued_at", nullable = false)
    private Instant issuedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Certificate() {}

    public Certificate(String certificateCode, UUID userId, String userEmail, String studentName, UUID courseId, String courseTitle) {
        this.certificateCode = certificateCode;
        this.userId = userId;
        this.userEmail = userEmail;
        this.studentName = studentName;
        this.courseId = courseId;
        this.courseTitle = courseTitle;
        Instant now = Instant.now();
        this.issuedAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public String getCertificateCode() { return certificateCode; }
    public UUID getUserId() { return userId; }
    public String getUserEmail() { return userEmail; }
    public String getStudentName() { return studentName; }
    public UUID getCourseId() { return courseId; }
    public String getCourseTitle() { return courseTitle; }
    public Instant getIssuedAt() { return issuedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
