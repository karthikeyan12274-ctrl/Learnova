package learning.example.demo.model;

import jakarta.persistence.*;
import org.hibernate.annotations.UuidGenerator;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Entity @Table(name="users")
public class UserAccount {
    @Id @GeneratedValue @UuidGenerator private UUID id;
    @Column(nullable=false,length=120) private String name;
    @Column(nullable=false,unique=true,length=320) private String email;
    @Column(name="password_hash",nullable=false) private String passwordHash;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) private UserRole role;
    @Column(name="created_at",nullable=false) private Instant createdAt;
    protected UserAccount(){}
    public UserAccount(String name,String email,String passwordHash,UserRole role){this.name=name;this.email=email;this.passwordHash=passwordHash;this.role=role;this.createdAt=Instant.now();}
    public UUID getId(){return id;} public String getEmail(){return email;} public String getPasswordHash(){return passwordHash;} public UserRole getRole(){return role;} public String getName(){return name;}
    public User toUserDetails(){return new User(email,passwordHash,List.of(new SimpleGrantedAuthority("ROLE_"+role.name())));}
}
