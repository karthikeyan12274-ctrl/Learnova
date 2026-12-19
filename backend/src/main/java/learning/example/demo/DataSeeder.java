package learning.example.demo;

import learning.example.demo.model.Course;
import learning.example.demo.repository.CourseRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataSeeder {
    @Bean
    CommandLineRunner seedCourses(CourseRepository courses) {
        return args -> {
            if (courses.count() == 0) {
                courses.save(new Course(null,"Product Design Foundations","product-design-foundations","Design","Learn the fundamentals of user-centered product design.",true));
                courses.save(new Course(null,"Modern JavaScript","modern-javascript","Development","Build modern applications with practical JavaScript.",true));
                courses.save(new Course(null,"Data Storytelling","data-storytelling","Analytics","Turn complex data into clear, persuasive stories.",true));
            }
        };
    }
}
