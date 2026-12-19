package learning.example.demo.security;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import javax.crypto.SecretKey;
import java.util.Date;
@Service public class JwtService {
    private final SecretKey key; private final long expirationMs; private final long refreshExpirationMs;
    public JwtService(@Value("${app.jwt.secret}") String secret,@Value("${app.jwt.expiration-ms}") long expirationMs,@Value("${app.jwt.refresh-expiration-ms}") long refreshExpirationMs){this.key=Keys.hmacShaKeyFor(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8));this.expirationMs=expirationMs;this.refreshExpirationMs=refreshExpirationMs;}
    public String generateToken(Authentication authentication){return build(authentication.getName(),authentication.getAuthorities().stream().map(a->a.getAuthority()).toList(),expirationMs,"access");}
    public String generateRefreshToken(Authentication authentication){return build(authentication.getName(),java.util.List.of(),refreshExpirationMs,"refresh");}
    private String build(String subject,java.util.List<String> roles,long expiration,String type){return Jwts.builder().subject(subject).claim("roles",roles).claim("type",type).issuedAt(new Date()).expiration(new Date(System.currentTimeMillis()+expiration)).signWith(key).compact();}
    public String subject(String token){return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().getSubject();}
    public boolean isRefreshToken(String token){return "refresh".equals(Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().get("type",String.class));}
}
