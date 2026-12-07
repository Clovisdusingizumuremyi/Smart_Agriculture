package com.smartagri.controller;

import com.smartagri.dto.Requests.*;
import com.smartagri.model.*;
import com.smartagri.service.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Business model: farmer subscriptions (freemium), payments, platform revenue and settings. */
@RestController
@RequestMapping("/api")
public class BusinessController {
    private final SubscriptionService subscriptions;
    private final PaymentService payments;
    private final SettingsService settings;
    private final DashboardService dashboard;
    private final AccessService access;

    public BusinessController(SubscriptionService subscriptions, PaymentService payments, SettingsService settings,
                              DashboardService dashboard, AccessService access) {
        this.subscriptions = subscriptions;
        this.payments = payments;
        this.settings = settings;
        this.dashboard = dashboard;
        this.access = access;
    }

    // ----- Farmer subscription -----
    @GetMapping("/subscriptions/me")
    @PreAuthorize("hasRole('FARMER')")
    public Map<String, Object> mySubscription() { return subscriptions.mine(); }

    /** Upgrade/extend Premium. Payment is SIMULATED (test mode) until a payment gateway is integrated. */
    @PostMapping("/subscriptions/upgrade")
    @PreAuthorize("hasRole('FARMER')")
    public Subscription upgrade(@Valid @RequestBody SubscribeRequest req) {
        return subscriptions.upgrade(req.months(), req.method(), Boolean.TRUE.equals(req.simulateFailure()));
    }

    @PostMapping("/subscriptions/cancel")
    @PreAuthorize("hasRole('FARMER')")
    public Map<String, String> cancel() {
        subscriptions.cancel();
        return Map.of("message", "Premium cancelled. You are now on the Free plan.");
    }

    // ----- Payments -----
    @GetMapping("/payments/me")
    public List<Payment> myPayments() { return payments.forUser(access.currentUser().getId()); }

    // ----- Admin -----
    @GetMapping("/admin/payments")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Payment> allPayments() { return payments.all(); }

    @GetMapping("/admin/subscriptions")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Subscription> allSubscriptions() { return subscriptions.all(); }

    @GetMapping("/admin/revenue")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> revenue() { return dashboard.revenue(); }

    @GetMapping("/admin/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public List<PlatformSetting> settings() { return settings.all(); }

    @PutMapping("/admin/settings/{key}")
    @PreAuthorize("hasRole('ADMIN')")
    public PlatformSetting updateSetting(@PathVariable("key") String key, @Valid @RequestBody SettingRequest req) {
        return settings.update(key, req.value(), access.currentUser().getEmail());
    }
}
