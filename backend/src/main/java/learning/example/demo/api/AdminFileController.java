package learning.example.demo.api;
import learning.example.demo.model.StoredFile;
import learning.example.demo.repository.StoredFileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;
@RestController @RequestMapping("/api/admin") public class AdminFileController {
 private final StoredFileRepository files; private final Path root;
 public AdminFileController(StoredFileRepository files,@Value("${file.storage.root:storage/files}") String root){this.files=files;this.root=Path.of(root).toAbsolutePath().normalize();}
 @PostMapping(value="/files",consumes=MediaType.MULTIPART_FORM_DATA_VALUE) public FileResponse upload(@RequestPart("file") MultipartFile file,@RequestParam("kind") String kind)throws IOException{if(file.isEmpty())throw new IllegalArgumentException("File is empty");Files.createDirectories(root);String original=file.getOriginalFilename()==null?"file":file.getOriginalFilename();String safe=original.replaceAll("[^a-zA-Z0-9._-]","_");String stored=UUID.randomUUID()+"-"+safe;Files.copy(file.getInputStream(),root.resolve(stored),StandardCopyOption.REPLACE_EXISTING);StoredFile saved=files.save(new StoredFile(safe,stored,kind,file.getContentType(),file.getSize(),"college-demo"));return new FileResponse(saved.getId(),saved.getOriginalName(),saved.getKind(),"/api/files/"+saved.getId(),saved.getSizeBytes());}
 public record FileResponse(UUID id,String fileName,String kind,String url,long size){}
}
