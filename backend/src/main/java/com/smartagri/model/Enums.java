package com.smartagri.model;

/** All enumerations used by the domain model, grouped for easy reference. */
public final class Enums {
    private Enums() {}

    /** Platform roles. Former roles FARM_MANAGER, FARM_WORKER and AGRI_OFFICER were retired (see LegacyRoleMigration). */
    public enum Role { ADMIN, FARMER, BUYER }
    public enum GrowthStage { GERMINATION, SEEDLING, VEGETATIVE, FLOWERING, FRUITING, MATURITY, HARVESTED }
    public enum CropCondition { EXCELLENT, GOOD, FAIR, POOR, CRITICAL }
    public enum PlantingStatus { ACTIVE, HARVESTED, FAILED }
    public enum ScheduleStatus { PENDING, DONE, MISSED, CANCELLED }
    public enum InputType { FERTILIZER, PESTICIDE }
    public enum InventoryTxnType { PURCHASE, USAGE, ADJUSTMENT }
    public enum ReportType { DISEASE, PEST }
    public enum Severity { LOW, MEDIUM, HIGH, CRITICAL }
    public enum ReportStatus { OPEN, UNDER_REVIEW, TREATING, RESOLVED }
    public enum OrderStatus { PENDING, ACCEPTED, REJECTED, COMPLETED, CANCELLED }
    public enum ExpenseCategory { SEEDS, FERTILIZER, PESTICIDE, LABOR, IRRIGATION, TRANSPORT, EQUIPMENT, OTHER }
    public enum TaskStatus { TODO, IN_PROGRESS, DONE, CANCELLED }
    public enum TaskPriority { LOW, MEDIUM, HIGH }
    public enum Plan { FREE, PREMIUM }
    public enum SubscriptionStatus { ACTIVE, CANCELLED, EXPIRED }
    public enum PaymentType { SUBSCRIPTION, ORDER }
    public enum PaymentMethod { MOBILE_MONEY, CARD, CASH_ON_DELIVERY }
    public enum PaymentStatus { PENDING, SUCCESSFUL, FAILED }
    public enum OrderPaymentStatus { UNPAID, PAID, REFUNDED }
    public enum Availability { AVAILABLE, LIMITED, SOLD_OUT }
    public enum AdvisoryCategory { CROP_MANAGEMENT, FERTILIZER, PEST_DISEASE, IRRIGATION, SEASONAL_TIPS, MARKET, GENERAL }
    public enum NotificationType { IRRIGATION, WEATHER, STOCK, DISEASE, HARVEST, TASK, ORDER, SENSOR, SYSTEM }
}
