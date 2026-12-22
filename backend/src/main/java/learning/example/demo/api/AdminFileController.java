package learning.example.demo.api;
import learning.example.demo.model.StoredFile;
import learning.example.demo.repository.StoredFileRepository;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.UUID;
import learning.example.demo.service.FileStorageService;
@RestController @RequestMapping("/api/admin") public class AdminFileController {
 private final StoredFileRepository files; private final FileStorageService storage;
 public AdminFileController(StoredFileRepository files,FileStorageService storage){this.files=files;this.storage=storage;}
 @PostMapping(value="/files",consumes=MediaType.MULTIPART_FORM_DATA_VALUE) public FileResponse upload(@RequestPart("file") MultipartFile file,@RequestParam("kind") String kind)throws IOException{if(file.isEmpty())throw new IllegalArgumentException("File is empty");String original=file.getOriginalFilename()==null?"file":file.getOriginalFilename();String safe=original.replaceAll("[^a-zA-Z0-9._-]","_");String stored=storage.upload(safe,file.getContentType(),file.getBytes());StoredFile saved=files.save(new StoredFile(safe,stored,kind,file.getContentType(),file.getSize(),"college-demo"));return new FileResponse(saved.getId(),saved.getOriginalName(),saved.getKind(),saved.getContentType(),"/api/files/"+saved.getId(),saved.getSizeBytes());}
 public record FileResponse(UUID id,String fileName,String kind,String contentType,String url,long size){}
}
