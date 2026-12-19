package learning.example.demo.model;
import jakarta.persistence.*;
import org.hibernate.annotations.UuidGenerator;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="surveys") public class Survey {
    @Id @GeneratedValue @UuidGenerator private UUID id; @Column(nullable=false,length=200) private String title; @Column(nullable=false,columnDefinition="TEXT") private String description; @Column(nullable=false,length=20) private String status; @Column(name="created_at",nullable=false) private Instant createdAt;
    protected Survey(){} public Survey(String title,String description){this.title=title;this.description=description;this.status="DRAFT";this.createdAt=Instant.now();} public UUID getId(){return id;} public String getTitle(){return title;} public String getDescription(){return description;} public String getStatus(){return status;} public Instant getCreatedAt(){return createdAt;}
}
