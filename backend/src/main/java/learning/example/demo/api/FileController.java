package learning.example.demo.api;
import learning.example.demo.model.StoredFile;
import learning.example.demo.repository.StoredFileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.*;
import org.springframework.http.*;

import org.springframework.web.bind.annotation.*;
import java.nio.file.*;
import java.util.UUID;
@RestController @RequestMapping("/api/files") public class FileController {
 private final StoredFileRepository files; private final Path root;
 public FileController(StoredFileRepository files,@Value("${file.storage.root:storage/files}") String root){this.files=files;this.root=Path.of(root).toAbsolutePath().normalize();}
 @GetMapping("/{id}") public ResponseEntity<Resource> download(@PathVariable UUID id)throws Exception{StoredFile file=files.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));Path path=root.resolve(file.getStorageName()).normalize();if(!path.startsWith(root)||!Files.exists(path))throw new ResponseStatusException(HttpStatus.NOT_FOUND);Resource resource=new FileSystemResource(path);MediaType type=MediaType.APPLICATION_OCTET_STREAM;try{type=MediaType.parseMediaType(file.getContentType()==null?MediaType.APPLICATION_OCTET_STREAM_VALUE:file.getContentType());}catch(InvalidMediaTypeException ignored){}return ResponseEntity.ok().contentType(type).header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\""+file.getOriginalName()+"\"").body(resource);}
}
