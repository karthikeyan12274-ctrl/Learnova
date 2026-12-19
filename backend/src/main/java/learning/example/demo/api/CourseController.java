package learning.example.demo.api;

import learning.example.demo.model.Course;
import learning.example.demo.repository.CourseRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/api/courses")
public class CourseController {
    private final CourseRepository courses;
    public CourseController(CourseRepository courses){this.courses=courses;}
    @GetMapping public List<CourseResponse> all(@RequestParam(required=false) String search){var source=courses.findByPublishedTrueOrderByCreatedAtDesc();return source.stream().filter(c->search==null||search.isBlank()||c.getTitle().toLowerCase().contains(search.toLowerCase())).map(CourseResponse::from).toList();}
    @GetMapping("/{slug}") public CourseResponse bySlug(@PathVariable String slug){return courses.findBySlug(slug).map(CourseResponse::from).orElseThrow(()->new CourseNotFoundException(slug));}
    public record CourseResponse(String id,String slug,String title,String category,String description,boolean published){static CourseResponse from(Course c){return new CourseResponse(c.getId().toString(),c.getSlug(),c.getTitle(),c.getCategory(),c.getDescription(),c.isPublished());}}
    @ResponseStatus(HttpStatus.NOT_FOUND) public static class CourseNotFoundException extends RuntimeException{public CourseNotFoundException(String slug){super("Course not found: "+slug);}}
}
