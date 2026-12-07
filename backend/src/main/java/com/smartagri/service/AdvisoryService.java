package com.smartagri.service;

import com.smartagri.dto.Requests.AdvisoryRequest;
import com.smartagri.exception.ApiException;
import com.smartagri.model.AdvisoryArticle;
import com.smartagri.model.Enums.NotificationType;
import com.smartagri.model.Enums.Role;
import com.smartagri.model.User;
import com.smartagri.repository.AdvisoryArticleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Agricultural advisory content: published by admins, read by farmers (replaces the officer role). */
@Service
public class AdvisoryService {
    private final AdvisoryArticleRepository repo;
    private final AccessService access;
    private final NotificationService notifications;
    private final AuditService audit;

    public AdvisoryService(AdvisoryArticleRepository repo, AccessService access, NotificationService notifications, AuditService audit) {
        this.repo = repo;
        this.access = access;
        this.notifications = notifications;
        this.audit = audit;
    }

    public List<AdvisoryArticle> list() {
        User u = access.currentUser();
        return u.getRole() == Role.ADMIN ? repo.findAllByOrderByCreatedAtDesc() : repo.findByPublishedTrueOrderByCreatedAtDesc();
    }

    public AdvisoryArticle get(Long id) {
        AdvisoryArticle a = repo.findById(id).orElseThrow(() -> ApiException.notFound("Article"));
        if (!a.isPublished() && access.currentUser().getRole() != Role.ADMIN) throw ApiException.notFound("Article");
        return a;
    }

    @Transactional
    public AdvisoryArticle create(AdvisoryRequest req) {
        AdvisoryArticle a = new AdvisoryArticle();
        a.setAuthor(access.currentUser());
        apply(a, req);
        repo.save(a);
        if (a.isPublished()) announce(a);
        audit.log("ADVISORY_CREATED", "AdvisoryArticle", a.getId(), a.getTitle());
        return a;
    }

    @Transactional
    public AdvisoryArticle update(Long id, AdvisoryRequest req) {
        AdvisoryArticle a = repo.findById(id).orElseThrow(() -> ApiException.notFound("Article"));
        boolean wasPublished = a.isPublished();
        apply(a, req);
        if (!wasPublished && a.isPublished()) announce(a);
        return a;
    }

    @Transactional
    public void delete(Long id) {
        AdvisoryArticle a = repo.findById(id).orElseThrow(() -> ApiException.notFound("Article"));
        repo.delete(a);
        audit.log("ADVISORY_DELETED", "AdvisoryArticle", id, a.getTitle());
    }

    private void apply(AdvisoryArticle a, AdvisoryRequest req) {
        a.setTitle(req.title().trim());
        a.setCategory(req.category());
        a.setCropName(req.cropName());
        a.setSummary(req.summary().trim());
        a.setContent(req.content());
        a.setPublished(req.published() == null || req.published());
        a.setTitleRw(blank(req.titleRw()));
        a.setSummaryRw(blank(req.summaryRw()));
        a.setContentRw(blank(req.contentRw()));
        a.setTitleFr(blank(req.titleFr()));
        a.setSummaryFr(blank(req.summaryFr()));
        a.setContentFr(blank(req.contentFr()));
    }

    private static String blank(String s) { return s == null || s.isBlank() ? null : s.trim();
    }

    private void announce(AdvisoryArticle a) {
        notifications.notifyRole(Role.FARMER, NotificationType.SYSTEM, "New advisory: " + a.getTitle(), a.getSummary(), "/advisory");
    }
}
