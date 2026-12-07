package com.smartagri.service;

import com.smartagri.dto.Requests.ProfileRequest;
import com.smartagri.dto.Requests.UserAdminRequest;
import com.smartagri.exception.ApiException;
import com.smartagri.model.Enums.Role;
import com.smartagri.model.PhoneNumbers;
import com.smartagri.model.User;
import com.smartagri.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
public class UserService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AuditService audit;
    private final AccessService access;

    public UserService(UserRepository users, PasswordEncoder encoder, AuditService audit, AccessService access) {
        this.users = users;
        this.encoder = encoder;
        this.audit = audit;
        this.access = access;
    }

    public List<User> all() { return users.findAll(org.springframework.data.domain.Sort.by("fullName")); }

    public User get(Long id) { return users.findById(id).orElseThrow(() -> ApiException.notFound("User")); }

    /** Lightweight directory used when assigning managers/workers/buyers. */
    public List<User> byRole(Role role) { return users.findByRoleAndActiveTrueOrderByFullName(role); }

    @Transactional
    public User create(UserAdminRequest req) {
        if (req.password() == null || req.password().isBlank()) throw ApiException.badRequest("Password is required");
        if (users.existsByEmailIgnoreCase(req.email())) throw ApiException.conflict("An account with this email already exists");
        User u = new User();
        apply(u, req);
        u.setPasswordHash(encoder.encode(req.password()));
        users.save(u);
        audit.log("USER_CREATED", "User", u.getId(), u.getEmail() + " as " + u.getRole());
        return u;
    }

    @Transactional
    public User update(Long id, UserAdminRequest req) {
        User u = get(id);
        users.findByEmailIgnoreCase(req.email()).filter(o -> !o.getId().equals(id))
                .ifPresent(o -> { throw ApiException.conflict("An account with this email already exists"); });
        if (Objects.equals(id, access.currentUser().getId()) && (req.role() != Role.ADMIN || Boolean.FALSE.equals(req.active()))) {
            throw ApiException.badRequest("You cannot remove your own administrator rights or deactivate yourself");
        }
        apply(u, req);
        if (req.password() != null && !req.password().isBlank()) u.setPasswordHash(encoder.encode(req.password()));
        audit.log("USER_UPDATED", "User", u.getId(), u.getEmail());
        return u;
    }

    @Transactional
    public User setActive(Long id, boolean active) {
        if (Objects.equals(id, access.currentUser().getId())) throw ApiException.badRequest("You cannot deactivate your own account");
        User u = get(id);
        u.setActive(active);
        audit.log(active ? "USER_ACTIVATED" : "USER_DEACTIVATED", "User", id, u.getEmail());
        return u;
    }

    @Transactional
    public User suspend(Long id, String reason) {
        if (Objects.equals(id, access.currentUser().getId())) throw ApiException.badRequest("You cannot suspend your own account");
        User u = get(id);
        if (u.getRole() == Role.ADMIN) throw ApiException.badRequest("Administrator accounts cannot be suspended");
        u.setSuspended(true);
        u.setSuspensionReason(reason);
        audit.log("USER_SUSPENDED", "User", id, u.getEmail() + ": " + reason);
        return u;
    }

    @Transactional
    public User reinstate(Long id) {
        User u = get(id);
        u.setSuspended(false);
        u.setSuspensionReason(null);
        audit.log("USER_REINSTATED", "User", id, u.getEmail());
        return u;
    }

    @Transactional
    public void delete(Long id) {
        if (Objects.equals(id, access.currentUser().getId())) throw ApiException.badRequest("You cannot delete your own account");
        User u = get(id);
        try {
            users.delete(u);
            users.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("This user owns records. Deactivate the account instead of deleting it.");
        }
        audit.log("USER_DELETED", "User", id, u.getEmail());
    }

    @Transactional
    public User updateLanguage(String language) {
        User u = get(access.currentUser().getId());
        u.setLanguage(language);
        return u;
    }

    @Transactional
    public User updateProfile(ProfileRequest req) {
        User u = get(access.currentUser().getId());
        u.setFullName(req.fullName().trim());
        u.setPhone(req.phone());
        u.setLocation(req.location());
        if (req.whatsappNumber() != null) {
            String wa = req.whatsappNumber().isBlank() ? null : req.whatsappNumber().trim();
            if (wa != null && PhoneNumbers.international(wa) == null) throw ApiException.badRequest("WhatsApp number is not valid");
            u.setWhatsappNumber(wa);
        }
        if (req.contactEmail() != null) u.setContactEmail(req.contactEmail().isBlank() ? null : req.contactEmail().trim().toLowerCase());
        if (req.showWhatsapp() != null) u.setShowWhatsapp(req.showWhatsapp());
        if (req.showEmail() != null) u.setShowEmail(req.showEmail());
        return u;
    }

    private void apply(User u, UserAdminRequest req) {
        u.setFullName(req.fullName().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setPhone(req.phone());
        u.setLocation(req.location());
        u.setRole(req.role());
        u.setActive(req.active() == null || req.active());
    }
}
