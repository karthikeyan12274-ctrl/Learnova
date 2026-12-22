package learning.example.demo.api;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid; import jakarta.validation.constraints.*;
import learning.example.demo.model.*; import learning.example.demo.repository.*;
import org.springframework.web.bind.annotation.*;
import java.time.Instant; import java.util.*;
@RestController @RequestMapping("/api") public class ExaminationController {
 private final ExaminationRepository exams; private final ExamQuestionRepository questions; private final ExamSubmissionRepository submissions; private final ObjectMapper mapper;
 public ExaminationController(ExaminationRepository exams,ExamQuestionRepository questions,ExamSubmissionRepository submissions,ObjectMapper mapper){this.exams=exams;this.questions=questions;this.submissions=submissions;this.mapper=mapper;}
 @PostMapping("/admin/examinations") public ExamResponse create(@Valid @RequestBody CreateExamRequest request){Examination exam=exams.save(new Examination(request.title(),request.durationMinutes()));request.questions().forEach(q->questions.save(new ExamQuestion(exam.getId(),q.prompt(),write(q.options()),q.correctOption())));return new ExamResponse(exam.getId(),exam.getTitle(),exam.getDurationMinutes());}
 @PostMapping("/student/examinations/{id}/submit") public SubmissionResponse submit(@PathVariable UUID id,@Valid @RequestBody SubmitRequest request){Examination exam=exams.findById(id).orElseThrow();long elapsed=Instant.now().getEpochSecond()-request.startedAtEpochSeconds();if(elapsed>exam.getDurationMinutes()*60L)throw new IllegalArgumentException("Examination time limit exceeded");List<ExamQuestion> qs=questions.findByExaminationId(id);long correct=qs.stream().filter(q->q.getCorrectOption().equals(request.answers().get(q.getId().toString()))).count();double score=qs.isEmpty()?0:(correct*100.0/qs.size());submissions.save(new ExamSubmission(id,"college-demo",write(request.answers()),score));return new SubmissionResponse(score,correct,qs.size());}
 private String write(Object value){try{return mapper.writeValueAsString(value);}catch(JsonProcessingException e){throw new IllegalArgumentException("Invalid JSON");}}
 public record CreateExamRequest(@NotBlank String title,@Min(1) int durationMinutes,@NotEmpty @Size(max=20,message="Maximum 20 questions allowed per course") List<QuestionRequest> questions){} public record QuestionRequest(@NotBlank String prompt,@NotEmpty List<String> options,@NotBlank String correctOption){} public record SubmitRequest(@NotNull Map<String,String> answers,@Min(0) long startedAtEpochSeconds){} public record ExamResponse(UUID id,String title,int durationMinutes){} public record SubmissionResponse(double score,long correctAnswers,long totalQuestions){}
}
