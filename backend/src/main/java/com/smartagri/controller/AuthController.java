package com.smartagri.controller;

import com.smartagri.dto.Requests.*;
import com.smartagri.model.User;
import com.smartagri.service.AccessService;
import com.smartagri.service.AuthService;
import com.smartagri.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;
    private final AccessService access;
    private final UserService userService;

    public AuthController(AuthService auth, AccessService access, UserService userService) {
        this.auth = auth;
        this.access = access;
        this.userService = userService;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody LoginRequest req) { return auth.login(req); }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> register(@Valid @RequestBody RegisterRequest req) { return auth.register(req); }

    @PostMapping("/forgot-password")
    public Map<String, Object> forgot(@Valid @RequestBody ForgotPasswordRequest req) { return auth.forgotPassword(req); }

    @PostMapping("/reset-password")
    public Map<String, String> reset(@Valid @RequestBody ResetPasswordRequest req) {
        auth.resetPassword(req);
        return Map.of("message", "Password updated. You can now sign in.");
    }

    @GetMapping("/me")
    public User me() { return userService.get(access.currentUser().getId()); }

    @PutMapping("/profile")
    public User profile(@Valid @RequestBody ProfileRequest req) { return userService.updateProfile(req); }

    /** Saves the preferred interface language (en, rw, fr) on the account. */
    @PatchMapping("/language")
    public User language(@Valid @RequestBody LanguageRequest req) { return userService.updateLanguage(req.language()); }

    @PutMapping("/password")
    public Map<String, String> changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        auth.changePassword(access.currentUser(), req);
        return Map.of("message", "Password changed");
    }
}
