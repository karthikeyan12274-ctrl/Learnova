package learning.example.demo.api;

import learning.example.demo.model.StoredFile;
import learning.example.demo.repository.StoredFileRepository;
import learning.example.demo.service.FileStorageService;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/files")
public class FileController {
    private final StoredFileRepository files;
    private final FileStorageService storage;

    public FileController(StoredFileRepository files, FileStorageService storage) {
        this.files = files;
        this.storage = storage;
    }

    @GetMapping
    public List<FileItemResponse> list(@RequestParam(required = false) String kind) {
        List<StoredFile> rows = (kind == null || kind.isBlank())
                ? files.findAllByOrderByCreatedAtDesc()
                : files.findByKindOrderByCreatedAtDesc(kind.trim().toUpperCase());
        return rows.stream().map(FileItemResponse::from).toList();
    }

    @GetMapping("/{id}")
    public ResponseEntity<byte[]> download(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "false") boolean inline) {
        StoredFile file = files.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var stored = storage.download(file.getStorageName());
        MediaType type = MediaType.APPLICATION_OCTET_STREAM;
        try {
            String candidate = stored.contentType() != null ? stored.contentType() : file.getContentType();
            if (candidate != null && !candidate.isBlank()) {
                type = MediaType.parseMediaType(candidate);
            }
        } catch (InvalidMediaTypeException ignored) {}
        String disposition = (inline ? "inline" : "attachment") + "; filename=\"" + file.getOriginalName() + "\"";
        return ResponseEntity.ok()
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                .body(stored.content());
    }

    public record FileItemResponse(
            UUID id, String fileName, String kind, String contentType, long size, String url, Instant createdAt) {
        static FileItemResponse from(StoredFile f) {
            return new FileItemResponse(
                    f.getId(), f.getOriginalName(), f.getKind(), f.getContentType(),
                    f.getSizeBytes(), "/api/files/" + f.getId(), f.getCreatedAt());
        }
    }
}
