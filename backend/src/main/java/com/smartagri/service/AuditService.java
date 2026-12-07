package com.smartagri.service;

import com.smartagri.model.AuditLog;
import com.smartagri.repository.AuditLogRepository;
import com.smartagri.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.List;

/** Records security-relevant and data-changing actions for administrators. */
@Service
public class AuditService {
    private final AuditLogRepository repo;

    public AuditService(AuditLogRepository repo) { this.repo = repo; }

    public void log(String action, String entityType, Long entityId, String details) {
        log(currentEmail(), action, entityType, entityId, details);
    }

    public void log(String email, String action, String entityType, Long entityId, String details) {
        AuditLog a = new AuditLog();
        a.setUserEmail(email);
        a.setAction(action);
        a.setEntityType(entityType);
        a.setEntityId(entityId);
        a.setDetails(details != null && details.length() > 1000 ? details.substring(0, 1000) : details);
        a.setIpAddress(clientIp());
        repo.save(a);
    }

    public List<AuditLog> recent() { return repo.findTop500ByOrderByCreatedAtDesc(); }

    private String currentEmail() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof UserPrincipal p) return p.getUsername();
        return "system";
    }

    private String clientIp() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
            HttpServletRequest req = attrs.getRequest();
            return req.getRemoteAddr();
        }
        return null;
    }
}
