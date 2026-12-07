package com.smartagri.security;

import com.smartagri.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class AppUserDetailsService implements UserDetailsService {
    private final UserRepository users;

    public AppUserDetailsService(UserRepository users) { this.users = users; }

    @Override
    public UserDetails loadUserByUsername(String email) {
        String id = email == null ? "" : email.trim();
        // Sign in with e-mail or with the registered phone number
        return users.findByEmailIgnoreCase(id)
                .or(() -> id.contains("@") ? java.util.Optional.empty() : users.findFirstByPhone(id))
                .map(UserPrincipal::new)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }
}
