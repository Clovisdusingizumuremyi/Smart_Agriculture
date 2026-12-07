package com.smartagri.service;

import com.smartagri.dto.Requests.*;
import com.smartagri.exception.ApiException;
import com.smartagri.model.Enums.Role;
import com.smartagri.model.PasswordResetToken;
import com.smartagri.model.User;
import com.smartagri.repository.PasswordResetTokenRepository;
import com.smartagri.repository.UserRepository;
import com.smartagri.security.JwtService;
import com.smartagri.security.UserPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

@Service
public class AuthService {
    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    /** Roles a visitor may choose at self-registration. Staff roles are created by an administrator. */
    private static final Set<Role> SELF_REGISTER_ROLES = Set.of(Role.FARMER, Role.BUYER);

    private final UserRepository users;
    private final PasswordResetTokenRepository resetTokens;
    private final PasswordEncoder encoder;
    private final AuthenticationManager authManager;
    private final JwtService jwt;
    private final AuditService audit;
    private final boolean exposeResetToken;

    public AuthService(UserRepository users, PasswordResetTokenRepository resetTokens, PasswordEncoder encoder,
                       AuthenticationManager authManager, JwtService jwt, AuditService audit,
                       @Value("${app.seed-demo-data}") boolean exposeResetToken) {
        this.users = users;
        this.resetTokens = resetTokens;
        this.encoder = encoder;
        this.authManager = authManager;
        this.jwt = jwt;
        this.audit = audit;
        this.exposeResetToken = exposeResetToken;
    }

    @Transactional
    public Map<String, Object> login(LoginRequest req) {
        try {
            var auth = authManager.authenticate(new UsernamePasswordAuthenticationToken(req.email().trim(), req.password()));
            User user = ((UserPrincipal) auth.getPrincipal()).getUser();
            user.setLastLoginAt(LocalDateTime.now());
            users.save(user);
            audit.log(user.getEmail(), "LOGIN", "User", user.getId(), "Successful login");
            return tokenResponse(user, Boolean.TRUE.equals(req.rememberMe()));
        } catch (AuthenticationException e) {
            audit.log(req.email(), "LOGIN_FAILED", "User", null, e.getClass().getSimpleName());
            throw e;
        }
    }

    @Transactional
    public Map<String, Object> register(RegisterRequest req) {
        if (!SELF_REGISTER_ROLES.contains(req.role())) {
            throw ApiException.badRequest("You can only self-register as a Farmer or Buyer. Other accounts are created by the administrator.");
        }
        if (users.existsByEmailIgnoreCase(req.email())) throw ApiException.conflict("An account with this email already exists");
        if (users.existsByPhone(req.phone().trim())) throw ApiException.conflict("An account with this phone number already exists");
        User u = new User();
        u.setFullName(req.fullName().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setPasswordHash(encoder.encode(req.password()));
        u.setPhone(req.phone().trim());
        u.setLocation(req.location().trim());
        u.setRole(req.role());
        u.setLanguage(req.language() == null ? "en" : req.language());
        u.setActive(true);
        users.save(u);
        audit.log(u.getEmail(), "REGISTER", "User", u.getId(), "Self registration as " + u.getRole());
        return tokenResponse(u, false);
    }

    /**
     * Creates a one-hour reset token. In production the link would be emailed; in this version the
     * token is written to the server log and, when demo mode is on, returned in the response so the
     * flow can be demonstrated without an email server. The response never reveals whether the email exists.
     */
    @Transactional
    public Map<String, Object> forgotPassword(ForgotPasswordRequest req) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("message", "If the email is registered, password reset instructions have been sent.");
        users.findByEmailIgnoreCase(req.email()).ifPresent(u -> {
            byte[] b = new byte[24];
            new SecureRandom().nextBytes(b);
            PasswordResetToken t = new PasswordResetToken();
            t.setUser(u);
            t.setToken(HexFormat.of().formatHex(b));
            t.setExpiresAt(LocalDateTime.now().plusHours(1));
            resetTokens.save(t);
            log.info("Password reset token for {}: {}", u.getEmail(), t.getToken());
            audit.log(u.getEmail(), "PASSWORD_RESET_REQUESTED", "User", u.getId(), null);
            if (exposeResetToken) res.put("demoResetToken", t.getToken());
        });
        return res;
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        PasswordResetToken t = resetTokens.findByToken(req.token())
                .orElseThrow(() -> ApiException.badRequest("Invalid or expired reset token"));
        if (t.isUsed() || t.getExpiresAt().isBefore(LocalDateTime.now())) throw ApiException.badRequest("Invalid or expired reset token");
        User u = t.getUser();
        u.setPasswordHash(encoder.encode(req.newPassword()));
        users.save(u);
        t.setUsed(true);
        audit.log(u.getEmail(), "PASSWORD_RESET", "User", u.getId(), null);
    }

    @Transactional
    public void changePassword(User current, ChangePasswordRequest req) {
        User u = users.findById(current.getId()).orElseThrow(() -> ApiException.notFound("User"));
        if (!encoder.matches(req.currentPassword(), u.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        u.setPasswordHash(encoder.encode(req.newPassword()));
        audit.log("PASSWORD_CHANGED", "User", u.getId(), null);
    }

    private Map<String, Object> tokenResponse(User u, boolean rememberMe) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("token", jwt.generate(u, rememberMe));
        m.put("expiresInMs", rememberMe ? 30L * 24 * 60 * 60_000 : jwt.getExpirationMs());
        m.put("dashboard", "/" + u.getRole().name().toLowerCase() + "/dashboard");
        m.put("user", u);
        return m;
    }
}
