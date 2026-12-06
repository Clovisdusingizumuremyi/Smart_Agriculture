package com.smartagri.service;

import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.*;
import com.smartagri.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Freemium model: every farmer is on FREE by default; PREMIUM is a paid monthly subscription.
 * Free-plan limits (configurable in settings) are enforced here for farms, listings, AI scans and sensors.
 */
@Service
public class SubscriptionService {
    private final SubscriptionRepository subscriptions;
    private final PaymentService payments;
    private final SettingsService settings;
    private final AccessService access;
    private final FarmRepository farms;
    private final ProductRepository products;
    private final DiseasePredictionRepository predictions;
    private final SensorRepository sensors;
    private final NotificationService notifications;
    private final AuditService audit;

    public SubscriptionService(SubscriptionRepository subscriptions, PaymentService payments, SettingsService settings,
                               AccessService access, FarmRepository farms, ProductRepository products,
                               DiseasePredictionRepository predictions, SensorRepository sensors,
                               NotificationService notifications, AuditService audit) {
        this.subscriptions = subscriptions;
        this.payments = payments;
        this.settings = settings;
        this.access = access;
        this.farms = farms;
        this.products = products;
        this.predictions = predictions;
        this.sensors = sensors;
        this.notifications = notifications;
        this.audit = audit;
    }

    public Plan planOf(User u) {
        if (u.getRole() != Role.FARMER) return Plan.PREMIUM; // limits apply to farmers only
        return subscriptions.findActive(u.getId(), LocalDate.now()).isEmpty() ? Plan.FREE : Plan.PREMIUM;
    }

    /** Current plan, usage and limits for the logged-in farmer. */
    public Map<String, Object> mine() {
        User u = access.currentUser();
        Plan plan = planOf(u);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("plan", plan);
        m.put("active", subscriptions.findActive(u.getId(), LocalDate.now()).stream().findFirst().orElse(null));
        m.put("premiumMonthlyPrice", settings.decimal(SettingsService.PREMIUM_PRICE));
        m.put("limits", Map.of(
                "maxFarms", settings.integer(SettingsService.FREE_MAX_FARMS),
                "maxActiveListings", settings.integer(SettingsService.FREE_MAX_LISTINGS),
                "aiScansPerMonth", settings.integer(SettingsService.FREE_AI_PER_MONTH),
                "maxSensors", settings.integer(SettingsService.FREE_MAX_SENSORS)));
        m.put("usage", Map.of(
                "farms", farms.idsOwnedBy(u.getId()).size(),
                "activeListings", products.countByFarmerIdAndActiveTrue(u.getId()),
                "aiScansThisMonth", predictions.countByUserIdAndCreatedAtAfter(u.getId(), monthStart()),
                "sensors", sensors.countByFieldFarmOwnerId(u.getId())));
        m.put("history", subscriptions.findByFarmerIdOrderByCreatedAtDesc(u.getId()));
        m.put("payments", payments.forUser(u.getId()));
        return m;
    }

    /** Upgrade (or extend) Premium. Payment is SIMULATED until a real gateway is integrated. */
    @Transactional
    public Subscription upgrade(int months, PaymentMethod method, boolean simulateFailure) {
        User u = access.currentUser();
        if (u.getRole() != Role.FARMER) throw ApiException.badRequest("Only farmers can subscribe to Premium");
        if (method == PaymentMethod.CASH_ON_DELIVERY) throw ApiException.badRequest("Choose mobile money or card for subscriptions");
        if (months < 1 || months > 12) throw ApiException.badRequest("Choose between 1 and 12 months");
        BigDecimal amount = settings.decimal(SettingsService.PREMIUM_PRICE).multiply(BigDecimal.valueOf(months));
        Payment p = payments.simulate(u, PaymentType.SUBSCRIPTION, null, amount, method, simulateFailure,
                "Premium subscription, " + months + " month(s)");
        if (p.getStatus() != PaymentStatus.SUCCESSFUL) {
            throw new ApiException(HttpStatus.PAYMENT_REQUIRED, "Payment failed (simulated failure). No subscription was created.");
        }
        LocalDate start = subscriptions.findActive(u.getId(), LocalDate.now()).stream().findFirst()
                .map(s -> s.getEndDate().plusDays(1)).orElse(LocalDate.now()); // extend after current period
        Subscription s = new Subscription();
        s.setFarmer(u);
        s.setPlan(Plan.PREMIUM);
        s.setStartDate(start);
        s.setEndDate(start.plusMonths(months).minusDays(1));
        s.setAmount(amount);
        s.setPaymentId(p.getId());
        subscriptions.save(s);
        p.setReferenceId(s.getId());
        notifications.notify(u, NotificationType.SYSTEM, "Premium activated",
                "Your Premium plan is active until " + s.getEndDate() + ". (Test payment " + p.getTransactionRef() + ")", "/subscription");
        audit.log("SUBSCRIPTION_STARTED", "Subscription", s.getId(), months + " month(s), " + amount);
        return s;
    }

    @Transactional
    public void cancel() {
        User u = access.currentUser();
        List<Subscription> active = subscriptions.findActive(u.getId(), LocalDate.now());
        if (active.isEmpty()) throw ApiException.badRequest("You have no active Premium subscription");
        active.forEach(s -> s.setStatus(SubscriptionStatus.CANCELLED));
        audit.log("SUBSCRIPTION_CANCELLED", "Subscription", active.get(0).getId(), null);
    }

    public List<Subscription> all() { return subscriptions.findAllByOrderByCreatedAtDesc(); }

    @Transactional
    public int expireOld() {
        List<Subscription> old = subscriptions.findByStatusAndEndDateBefore(SubscriptionStatus.ACTIVE, LocalDate.now());
        old.forEach(s -> {
            s.setStatus(SubscriptionStatus.EXPIRED);
            notifications.notify(s.getFarmer(), NotificationType.SYSTEM, "Premium expired",
                    "Your Premium plan has ended. Renew it to keep unlimited features.", "/subscription");
        });
        return old.size();
    }

    // ---------- free-plan limit checks ----------
    public void checkFarmLimit(User u) {
        check(u, farms.idsOwnedBy(u.getId()).size(), SettingsService.FREE_MAX_FARMS, "farms");
    }

    public void checkListingLimit(User u) {
        check(u, products.countByFarmerIdAndActiveTrue(u.getId()), SettingsService.FREE_MAX_LISTINGS, "active marketplace listings");
    }

    public void checkAiLimit(User u) {
        check(u, predictions.countByUserIdAndCreatedAtAfter(u.getId(), monthStart()), SettingsService.FREE_AI_PER_MONTH, "AI scans this month");
    }

    public void checkSensorLimit(User u) {
        check(u, sensors.countByFieldFarmOwnerId(u.getId()), SettingsService.FREE_MAX_SENSORS, "IoT sensors");
    }

    private void check(User u, long used, String key, String what) {
        if (u.getRole() != Role.FARMER || planOf(u) == Plan.PREMIUM) return;
        int limit = settings.integer(key);
        if (used >= limit) {
            throw new ApiException(HttpStatus.PAYMENT_REQUIRED,
                    "The Free plan allows " + limit + " " + what + ". Upgrade to Premium for unlimited use.");
        }
    }

    private static LocalDateTime monthStart() { return LocalDate.now().withDayOfMonth(1).atStartOfDay(); }
}
