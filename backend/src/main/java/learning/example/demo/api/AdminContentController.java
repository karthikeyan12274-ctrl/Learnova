package learning.example.demo.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import learning.example.demo.model.*;
import learning.example.demo.repository.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/admin")
public class AdminContentController {
    private final CourseRepository courses; private final CertificateDesignRepository designs; private final SurveyRepository surveys;
    public AdminContentController(CourseRepository courses,CertificateDesignRepository designs,SurveyRepository surveys){this.courses=courses;this.designs=designs;this.surveys=surveys;}
    @GetMapping("/courses") public List<CourseController.CourseResponse> courses(){return courses.findAll().stream().map(CourseController.CourseResponse::from).toList();}
    @PostMapping("/courses") public CourseController.CourseResponse create(@Valid @RequestBody CourseRequest request){String slug=request.title().toLowerCase().replaceAll("[^a-z0-9]+","-").replaceAll("^-|-$","");return CourseController.CourseResponse.from(courses.save(new Course(null,request.title(),slug,request.category(),request.description(),request.published())));}
    @PutMapping("/courses/{id}") public CourseController.CourseResponse update(@PathVariable UUID id,@Valid @RequestBody CourseRequest request){Course course=courses.findById(id).orElseThrow();course.update(request.title(),request.category(),request.description(),request.published());return CourseController.CourseResponse.from(courses.save(course));}
    @GetMapping("/certificate-designs") public List<CertificateDesign> certificateDesigns(){return designs.findAll();}
    @PostMapping("/certificate-designs") public CertificateDesign certificateDesign(@Valid @RequestBody DesignRequest request){return designs.save(new CertificateDesign(request.name(),request.templateColor()));}
    @GetMapping("/surveys") public List<Survey> surveys(){return surveys.findAll();}
    @PostMapping("/surveys") public Survey survey(@Valid @RequestBody SurveyRequest request){return surveys.save(new Survey(request.title(),request.description()));}
    public record CourseRequest(@NotBlank String title,@NotBlank String category,@NotBlank String description,boolean published){}
    public record DesignRequest(@NotBlank String name,@NotBlank String templateColor){}
    public record SurveyRequest(@NotBlank String title,@NotBlank String description){}
}
