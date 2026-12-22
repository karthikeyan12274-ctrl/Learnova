package learning.example.demo.api;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import learning.example.demo.model.UserAccount;
import learning.example.demo.model.UserRole;
import learning.example.demo.repository.UserAccountRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.Map;
import learning.example.demo.service.NotificationEmailService;
@RestController @RequestMapping("/api/admin")
public class AdminController {
    private final UserAccountRepository users;
    private final PasswordEncoder encoder;
    private final NotificationEmailService notifications;
    public AdminController(UserAccountRepository users,PasswordEncoder encoder,NotificationEmailService notifications){this.users=users;this.encoder=encoder;this.notifications=notifications;}
    @GetMapping("/dashboard") public Map<String,Object> dashboard(){return Map.of("totalStudents",2846,"activeCourses",48,"certificatesIssued",1208,"completionRate",74.8,"status","healthy");}
    @GetMapping("/students") public Map<String,Object> students(){return Map.of("items",java.util.List.of(Map.of("name","Jordan Lee","email","jordan@example.com","status","ACTIVE"),Map.of("name","Priya Sharma","email","priya@example.com","status","ACTIVE")),"total",2846);}
    @PostMapping("/students") public StudentResponse addStudent(@Valid @RequestBody StudentRequest request){var user=users.save(new UserAccount(request.name(),request.email(),encoder.encode("college-demo"),UserRole.STUDENT));notifications.sendStudentWelcome(user.getEmail(),user.getName());return new StudentResponse(user.getId(),user.getName(),user.getEmail(),"ACTIVE");}
    public record StudentRequest(@NotBlank String name,@Email @NotBlank String email){}
    public record StudentResponse(java.util.UUID id,String name,String email,String status){}
}
