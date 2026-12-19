package learning.example.demo.model;
import jakarta.persistence.*;
import java.util.UUID;
@Entity @Table(name="lessons") public class Lesson { @Id private UUID id; @Column(name="course_id",nullable=false) private UUID courseId; @Column(nullable=false) private String title; @Column(nullable=false,columnDefinition="TEXT") private String notes; protected Lesson(){} public UUID getId(){return id;} public String getNotes(){return notes;} }
