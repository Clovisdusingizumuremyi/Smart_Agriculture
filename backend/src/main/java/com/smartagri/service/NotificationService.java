package com.smartagri.service;

import com.smartagri.exception.ApiException;
import com.smartagri.model.Enums.NotificationType;
import com.smartagri.model.Enums.Role;
import com.smartagri.model.Notification;
import com.smartagri.model.User;
import com.smartagri.repository.NotificationRepository;
import com.smartagri.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

/** In-app notifications (email/SMS can later be added here as additional channels). */
@Service
public class NotificationService {
    private final NotificationRepository repo;
    private final UserRepository users;
    private final AccessService access;

    public NotificationService(NotificationRepository repo, UserRepository users, AccessService access) {
        this.repo = repo;
        this.users = users;
        this.access = access;
    }

    public void notify(User user, NotificationType type, String title, String message, String link) {
        if (user == null) return;
        Notification n = new Notification();
        n.setUser(user);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        n.setLink(link);
        repo.save(n);
    }

    public void notifyRole(Role role, NotificationType type, String title, String message, String link) {
        users.findByRoleAndActiveTrueOrderByFullName(role).forEach(u -> notify(u, type, title, message, link));
    }

    public List<Notification> mine() { return repo.findTop100ByUserIdOrderByCreatedAtDesc(access.currentUser().getId()); }

    public long unreadCount() { return repo.countByUserIdAndReadFalse(access.currentUser().getId()); }

    @Transactional
    public void markRead(Long id) {
        Notification n = repo.findById(id).orElseThrow(() -> ApiException.notFound("Notification"));
        if (!Objects.equals(n.getUser().getId(), access.currentUser().getId())) throw ApiException.forbidden();
        n.setRead(true);
    }

    @Transactional
    public int markAllRead() { return repo.markAllRead(access.currentUser().getId()); }

    @Transactional
    public void delete(Long id) {
        Notification n = repo.findById(id).orElseThrow(() -> ApiException.notFound("Notification"));
        if (!Objects.equals(n.getUser().getId(), access.currentUser().getId())) throw ApiException.forbidden();
        repo.delete(n);
    }
}
