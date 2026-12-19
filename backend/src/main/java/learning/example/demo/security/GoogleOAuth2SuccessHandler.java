package learning.example.demo.security;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.*;
import learning.example.demo.model.*;
import learning.example.demo.repository.UserAccountRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

@Component
public class GoogleOAuth2SuccessHandler implements AuthenticationSuccessHandler {
    private final UserAccountRepository users; private final PasswordEncoder encoder; private final JwtService jwt; private final String frontendUrl;
    public GoogleOAuth2SuccessHandler(UserAccountRepository users,PasswordEncoder encoder,JwtService jwt,@Value("${app.frontend-url}") String frontendUrl){this.users=users;this.encoder=encoder;this.jwt=jwt;this.frontendUrl=frontendUrl;}
    @Override public void onAuthenticationSuccess(HttpServletRequest request,HttpServletResponse response,Authentication authentication)throws IOException,ServletException{
        OAuth2User google=(OAuth2User)authentication.getPrincipal(); String email=google.getAttribute("email"); String name=google.getAttribute("name");
        if(email==null||email.isBlank()){response.sendError(400,"Google account did not provide an email");return;}
        UserAccount account=users.findByEmailIgnoreCase(email).orElseGet(()->users.save(new UserAccount(name==null?email:name,email,encoder.encode(UUID.randomUUID().toString()),UserRole.STUDENT)));
        var details=account.toUserDetails(); var localAuth=new UsernamePasswordAuthenticationToken(details,null,details.getAuthorities());
        String access=jwt.generateToken(localAuth); String refresh=jwt.generateRefreshToken(localAuth);
        String target=frontendUrl+"/auth/callback?token="+URLEncoder.encode(access,StandardCharsets.UTF_8)+"&refreshToken="+URLEncoder.encode(refresh,StandardCharsets.UTF_8);
        response.sendRedirect(target);
    }
}
