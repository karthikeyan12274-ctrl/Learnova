package learning.example.demo.ai;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import learning.example.demo.repository.LessonRepository;
import org.springframework.web.client.RestClient;
import java.util.List;
import java.util.Map;

@Service
public class AiService {
    private final RestClient client;
    private final String apiKey;
    private final String model;
    private final LessonRepository lessons;
    public AiService(RestClient.Builder builder, @Value("${model.api.url}") String apiUrl, @Value("${model.api.key}") String apiKey, @Value("${model.api.model}") String model, LessonRepository lessons) { this.client=builder.baseUrl(apiUrl).build(); this.apiKey=apiKey; this.model=model; this.lessons=lessons; }
    @SuppressWarnings("unchecked")
    public String ask(String prompt,String lessonId) {
        if (apiKey == null || apiKey.isBlank()) throw new IllegalStateException("MODEL_API_KEY is not configured");
        String context=lessonId==null||lessonId.isBlank()?"No lesson context was supplied.":lessons.findById(java.util.UUID.fromString(lessonId)).map(l->l.getNotes()).orElse("No lesson notes were found.");
        Map<String,Object> body=Map.of("model",model,"messages",List.of(Map.of("role","system","content","Answer only from these lesson notes:\n"+context),Map.of("role","user","content",prompt)),"temperature",0.4);
        Map<String,Object> response=client.post().contentType(MediaType.APPLICATION_JSON).header("Authorization","Bearer "+apiKey).body(body).retrieve().body(Map.class);
        if(response==null||!(response.get("choices") instanceof List<?> choices)||choices.isEmpty()) throw new IllegalStateException("Model API returned no answer");
        Object message=((Map<?,?>)choices.getFirst()).get("message"); return String.valueOf(((Map<?,?>)message).get("content"));
    }
}
