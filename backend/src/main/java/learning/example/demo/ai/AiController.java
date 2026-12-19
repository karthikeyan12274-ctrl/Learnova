package learning.example.demo.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;

import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/ai")
public class AiController {
    private final AiService aiService;
    public AiController(AiService aiService){this.aiService=aiService;}
    @PostMapping("/ask") public Answer ask(@Valid @RequestBody Prompt prompt){return new Answer(aiService.ask("You are a helpful course tutor. Answer clearly and briefly.\n\n"+prompt.prompt(),prompt.lessonId()));}
    public record Prompt(@NotBlank String prompt,String lessonId){}
    public record Answer(String answer){}
    @ExceptionHandler(IllegalStateException.class) @ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE) public ErrorResponse unavailable(IllegalStateException ex){return new ErrorResponse(ex.getMessage());}
    public record ErrorResponse(String error){}
}
