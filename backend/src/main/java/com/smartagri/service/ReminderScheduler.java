package com.smartagri.service;

import com.smartagri.model.*;
import com.smartagri.model.Enums.*;
import com.smartagri.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

/** Automated agricultural activity reminders (runs in the background, no user session). */
@Component
@ConditionalOnProperty(name = "app.scheduler.enabled", havingValue = "true", matchIfMissing = true)
public class ReminderScheduler {
    private static final Logger log = LoggerFactory.getLogger(ReminderScheduler.class);
    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd MMM HH:mm");

    private final IrrigationScheduleRepository schedules;
    private final PlantingRecordRepository plantings;
    private final FarmRepository farms;
    private final WeatherService weather;
    private final NotificationService notifications;
    private final SubscriptionService subscriptions;

    public ReminderScheduler(IrrigationScheduleRepository schedules, PlantingRecordRepository plantings, FarmRepository farms,
                             WeatherService weather, NotificationService notifications, SubscriptionService subscriptions) {
        this.subscriptions = subscriptions;
        this.schedules = schedules;
        this.plantings = plantings;
        this.farms = farms;
        this.weather = weather;
        this.notifications = notifications;
    }

    /** Every 15 minutes: irrigation reminders for the next 24 h and marking missed schedules. */
    @Scheduled(initialDelay = 30_000, fixedDelay = 900_000)
    @Transactional
    public void irrigationReminders() {
        LocalDateTime now = LocalDateTime.now();
        for (IrrigationSchedule s : schedules.findByStatusAndReminderSentFalseAndScheduledAtBetween(ScheduleStatus.PENDING, now, now.plusHours(24))) {
            Field f = s.getField();
            String msg = "Irrigation of " + f.getFarm().getName() + " / " + f.getName() + " is scheduled for "
                    + s.getScheduledAt().format(FMT) + " (" + s.getDurationMinutes() + " min).";
            notifications.notify(f.getFarm().getOwner(), NotificationType.IRRIGATION, "Upcoming irrigation", msg, "/irrigation");
            s.setReminderSent(true);
        }
        for (IrrigationSchedule s : schedules.findByStatusAndScheduledAtBefore(ScheduleStatus.PENDING, now.minusHours(24))) {
            s.setStatus(ScheduleStatus.MISSED);
        }
    }

    /** Every 6 hours: harvests expected within 7 days. */
    @Scheduled(initialDelay = 45_000, fixedDelay = 21_600_000)
    @Transactional
    public void harvestReminders() {
        LocalDate today = LocalDate.now();
        for (PlantingRecord p : plantings.findByStatusAndHarvestReminderSentFalseAndExpectedHarvestDateBetween(PlantingStatus.ACTIVE, today, today.plusDays(7))) {
            Farm farm = p.getField().getFarm();
            String msg = p.getCrop().getName() + " on " + farm.getName() + " / " + p.getField().getName()
                    + " is expected to be ready for harvest on " + p.getExpectedHarvestDate() + ".";
            notifications.notify(farm.getOwner(), NotificationType.HARVEST, "Harvest approaching", msg, "/harvests");
            p.setHarvestReminderSent(true);
        }
    }

    /** Every 6 hours: expire ended Premium subscriptions (farmer falls back to the Free plan). */
    @Scheduled(initialDelay = 20_000, fixedDelay = 21_600_000)
    public void expireSubscriptions() {
        int n = subscriptions.expireOld();
        if (n > 0) log.info("Expired {} subscription(s)", n);
    }

    /** Every 12 hours: weather snapshot + alerts for farms with coordinates. */
    @Scheduled(initialDelay = 60_000, fixedDelay = 43_200_000)
    @Transactional
    public void weatherAlerts() {
        for (Farm farm : farms.findByLatitudeIsNotNullAndLongitudeIsNotNull()) {
            try {
                Map<String, Object> data = weather.fetch(farm);
                weather.saveSnapshot(farm, data);
                @SuppressWarnings("unchecked")
                List<String> advice = (List<String>) data.get("advice");
                List<String> alerts = advice.stream().filter(a -> !a.startsWith("No adverse")).toList();
                if (!alerts.isEmpty()) {
                    notifications.notify(farm.getOwner(), NotificationType.WEATHER, "Weather alert: " + farm.getName(), String.join(" ", alerts), "/weather");
                }
            } catch (Exception e) {
                log.debug("Weather check skipped for farm {}: {}", farm.getId(), e.getMessage());
            }
        }
    }
}
