package learning.example.demo.api;
import org.springframework.http.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import java.time.Instant; import java.util.*;
@RestControllerAdvice public class ApiExceptionHandler {
 private ResponseEntity<ApiError> error(HttpStatus status,String message){return ResponseEntity.status(status).body(new ApiError(status.value(),message,Instant.now()));}
 @ExceptionHandler(CourseController.CourseNotFoundException.class) ResponseEntity<ApiError> notFound(RuntimeException ex){return error(HttpStatus.NOT_FOUND,ex.getMessage());}
 @ExceptionHandler(MethodArgumentNotValidException.class) ResponseEntity<ApiError> validation(MethodArgumentNotValidException ex){String message=ex.getBindingResult().getFieldErrors().stream().findFirst().map(e->e.getField()+": "+e.getDefaultMessage()).orElse("Invalid request");return error(HttpStatus.BAD_REQUEST,message);}
 @ExceptionHandler({IllegalArgumentException.class}) ResponseEntity<ApiError> badRequest(RuntimeException ex){return error(HttpStatus.BAD_REQUEST,ex.getMessage());}
 @ExceptionHandler({BadCredentialsException.class}) ResponseEntity<ApiError> unauthorized(RuntimeException ex){return error(HttpStatus.UNAUTHORIZED,"Authentication failed");}
 @ExceptionHandler(AccessDeniedException.class) ResponseEntity<ApiError> forbidden(){return error(HttpStatus.FORBIDDEN,"You do not have permission for this resource");}
 @ExceptionHandler(Exception.class) ResponseEntity<ApiError> server(){return error(HttpStatus.INTERNAL_SERVER_ERROR,"An unexpected server error occurred");}
 public record ApiError(int status,String message,Instant timestamp){}
}
