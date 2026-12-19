package learning.example.demo.model;

import jakarta.persistence.*;
import org.hibernate.annotations.UuidGenerator;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name="courses")
public class Course {
    @Id @GeneratedValue @UuidGenerator private UUID id;
    @Column(name="creator_id") private UUID creatorId;
    @Column(nullable=false, length=200) private String title;
    @Column(nullable=false, unique=true, length=220) private String slug;
    @Column(nullable=false, length=80) private String category;
    @Column(nullable=false, columnDefinition="TEXT") private String description;
    @Column(name="is_published", nullable=false) private boolean published;
    @Column(name="created_at", nullable=false) private Instant createdAt;
    protected Course() {}
    public Course(UUID creatorId,String title,String slug,String category,String description,boolean published){this.creatorId=creatorId;this.title=title;this.slug=slug;this.category=category;this.description=description;this.published=published;this.createdAt=Instant.now();}
    public UUID getId(){return id;} public UUID getCreatorId(){return creatorId;} public String getTitle(){return title;} public String getSlug(){return slug;} public String getCategory(){return category;} public String getDescription(){return description;} public boolean isPublished(){return published;} public Instant getCreatedAt(){return createdAt;}
    public void update(String title,String category,String description,boolean published){this.title=title;this.category=category;this.description=description;this.published=published;}
}
