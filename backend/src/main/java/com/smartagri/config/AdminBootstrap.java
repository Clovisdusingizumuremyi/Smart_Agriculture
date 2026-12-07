package com.smartagri.config;

import com.smartagri.model.Enums.Role;
import com.smartagri.model.User;
import com.smartagri.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Secure initial administrator setup. Public registration can never create an ADMIN.
 * When no administrator exists, one is created from the environment variables
 * ADMIN_EMAIL / ADMIN_PASSWORD (min. 12 characters) / ADMIN_NAME. Further admins are created
 * by an existing admin in the Users page. Nothing happens if the variables are not set.
 */
@Component
@Order(1)
public class AdminBootstrap implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final String email;
    private final String password;
    private final String name;

    public AdminBootstrap(UserRepository users, PasswordEncoder encoder,
                          @Value("${app.bootstrap-admin.email:}") String email,
                          @Value("${app.bootstrap-admin.password:}") String password,
                          @Value("${app.bootstrap-admin.name:Platform Administrator}") String name) {
        this.users = users;
        this.encoder = encoder;
        this.email = email;
        this.password = password;
        this.name = name;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() || password.isBlank() || users.countByRole(Role.ADMIN) > 0) return;
        if (password.length() < 12) {
            log.error("ADMIN_PASSWORD must be at least 12 characters - initial administrator NOT created");
            return;
        }
        if (users.existsByEmailIgnoreCase(email)) {
            log.error("ADMIN_EMAIL {} already belongs to a non-admin account - initial administrator NOT created", email);
            return;
        }
        User u = new User();
        u.setFullName(name);
        u.setEmail(email.trim().toLowerCase());
        u.setPasswordHash(encoder.encode(password));
        u.setRole(Role.ADMIN);
        users.save(u);
        log.info("Initial administrator account created for {}", u.getEmail());
    }
}
