package learning.example.demo.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.*;
import java.io.IOException;
import java.util.UUID;

@Service
public class FileStorageService {
    private final S3Client s3;
    private final String bucket;
    public FileStorageService(S3Client s3, @Value("${minio.bucket}") String bucket) { this.s3=s3; this.bucket=bucket; }

    public String upload(String filename, String contentType, byte[] content) throws IOException {
        ensureBucket();
        String key=UUID.randomUUID()+"-"+filename;
        s3.putObject(PutObjectRequest.builder().bucket(bucket).key(key)
                .contentType(contentType==null?"application/octet-stream":contentType).build(), RequestBody.fromBytes(content));
        return key;
    }
    public StoredObject download(String key) {
        try {
            ResponseBytes<GetObjectResponse> result=s3.getObjectAsBytes(GetObjectRequest.builder().bucket(bucket).key(key).build());
            return new StoredObject(result.asByteArray(),result.response().contentType());
        } catch (S3Exception e) {
            if(e.statusCode()==404) throw new IllegalArgumentException("Stored file not found");
            throw e;
        }
    }
    private void ensureBucket() {
        try { s3.headBucket(HeadBucketRequest.builder().bucket(bucket).build()); }
        catch (S3Exception missing) { if(missing.statusCode()!=404) throw missing; s3.createBucket(CreateBucketRequest.builder().bucket(bucket).build()); }
    }
    public record StoredObject(byte[] content,String contentType){}
}
