package learning.example.demo.api;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestController @RequestMapping("/api/student")
public class StudentController {
    @GetMapping("/dashboard") public Map<String,Object> dashboard(){return Map.of("student","college-demo-student","coursesInProgress",4,"learningHours",12.5,"completedCourses",7,"dayStreak",12,"completionRate",68);}
}
