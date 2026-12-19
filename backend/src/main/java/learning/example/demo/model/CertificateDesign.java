package learning.example.demo.model;
import jakarta.persistence.*;
import org.hibernate.annotations.UuidGenerator;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="certificate_designs") public class CertificateDesign {
    @Id @GeneratedValue @UuidGenerator private UUID id; @Column(nullable=false,length=120) private String name; @Column(name="template_color",nullable=false,length=30) private String templateColor; @Column(name="created_at",nullable=false) private Instant createdAt;
    protected CertificateDesign(){} public CertificateDesign(String name,String templateColor){this.name=name;this.templateColor=templateColor;this.createdAt=Instant.now();} public UUID getId(){return id;} public String getName(){return name;} public String getTemplateColor(){return templateColor;} public Instant getCreatedAt(){return createdAt;}
}
