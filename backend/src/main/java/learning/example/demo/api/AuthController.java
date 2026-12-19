package learning.example.demo.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import learning.example.demo.model.*;
import learning.example.demo.repository.UserAccountRepository;
import learning.example.demo.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager; private final JwtService jwtService; private final UserAccountRepository users; private final PasswordEncoder encoder;
    public AuthController(AuthenticationManager authenticationManager,JwtService jwtService,UserAccountRepository users,PasswordEncoder encoder){this.authenticationManager=authenticationManager;this.jwtService=jwtService;this.users=users;this.encoder=encoder;}
    @PostMapping("/login") public TokenResponse login(@Valid @RequestBody LoginRequest request){Authentication auth=authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(request.email(),request.password()));return tokens(auth);}
    @PostMapping("/refresh") public TokenResponse refresh(@Valid @RequestBody RefreshRequest request){if(!jwtService.isRefreshToken(request.refreshToken()))throw new BadCredentialsException("Invalid refresh token");String email=jwtService.subject(request.refreshToken());var user=users.findByEmailIgnoreCase(email).orElseThrow(()->new BadCredentialsException("User not found")).toUserDetails();Authentication auth=new UsernamePasswordAuthenticationToken(user,null,user.getAuthorities());return tokens(auth);}
    private TokenResponse tokens(Authentication auth){return new TokenResponse(jwtService.generateToken(auth),jwtService.generateRefreshToken(auth),auth.getName(),auth.getAuthorities().iterator().next().getAuthority());}
    @PostMapping("/register") @ResponseStatus(HttpStatus.CREATED) public MessageResponse register(@Valid @RequestBody RegisterRequest request){if(users.findByEmailIgnoreCase(request.email()).isPresent())throw new IllegalArgumentException("Email already registered");users.save(new UserAccount(request.name(),request.email(),encoder.encode(request.password()),UserRole.STUDENT));return new MessageResponse("Student account created");}
    public record LoginRequest(@Email @NotBlank String email,@NotBlank String password){}
    public record RegisterRequest(@NotBlank String name,@Email @NotBlank String email,@NotBlank String password){}
    public record RefreshRequest(@NotBlank String refreshToken){}
    public record TokenResponse(String token,String refreshToken,String email,String role){}
    public record MessageResponse(String message){}
}
