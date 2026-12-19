package learning.example.demo.security;

import learning.example.demo.model.UserAccount;
import learning.example.demo.model.UserRole;
import learning.example.demo.repository.UserAccountRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class InitialAdminSeeder {
    @Bean
    CommandLineRunner createInitialAdmin(UserAccountRepository users, PasswordEncoder encoder,
                                         @Value("${initial.admin.email}") String email,
                                         @Value("${initial.admin.password}") String password) {
        return args -> {
            if (users.count() == 0) {
                if (email.isBlank() || password.isBlank()) throw new IllegalStateException("Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD before first startup");
                users.save(new UserAccount("Platform Administrator",email,encoder.encode(password),UserRole.ADMIN));
            }
        };
    }
}
