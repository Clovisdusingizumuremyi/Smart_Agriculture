package com.smartagri.dto;

import com.smartagri.model.Enums.*;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import jakarta.validation.Valid;

/**
 * Validated request bodies for every module. Clients send IDs of related records,
 * never whole entities, so a client can never overwrite fields it should not control.
 */
public final class Requests {
    private Requests() {}

    // ---------- Authentication & users ----------
    /** "email" accepts an e-mail address or a registered phone number. */
    public record LoginRequest(@NotBlank @Size(max = 150) String email, @NotBlank String password, Boolean rememberMe) {}

    public record RegisterRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(min = 8, max = 100, message = "must be at least 8 characters") String password,
            @NotBlank @Pattern(regexp = "\\+?[0-9 ]{9,15}", message = "enter a valid phone number") String phone,
            @NotBlank @Size(max = 150) String location,
            @NotNull Role role,
            @Pattern(regexp = "en|rw|fr", message = "must be en, rw or fr") String language) {}

    public record LanguageRequest(@NotBlank @Pattern(regexp = "en|rw|fr", message = "must be en, rw or fr") String language) {}

    public record ForgotPasswordRequest(@NotBlank @Email String email) {}

    public record ResetPasswordRequest(@NotBlank String token,
                                       @NotBlank @Size(min = 8, max = 100, message = "must be at least 8 characters") String newPassword) {}

    public record ChangePasswordRequest(@NotBlank String currentPassword,
                                        @NotBlank @Size(min = 8, max = 100, message = "must be at least 8 characters") String newPassword) {}

    public record ProfileRequest(@NotBlank @Size(max = 120) String fullName,
                                 @Size(max = 30) String phone,
                                 @Size(max = 150) String location,
                                 // marketplace contact settings (farmers)
                                 @Pattern(regexp = "^$|\\+?[0-9 ]{9,18}", message = "enter a valid phone number, e.g. 0788123456 or +250788123456") String whatsappNumber,
                                 @Email(message = "enter a valid e-mail address") @Size(max = 150) String contactEmail,
                                 Boolean showWhatsapp,
                                 Boolean showEmail) {}

    /** Admin create/update. Password optional on update. */
    public record UserAdminRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @Size(min = 8, max = 100, message = "must be at least 8 characters") String password,
            @Size(max = 30) String phone,
            @Size(max = 150) String location,
            @NotNull Role role,
            Boolean active) {}

    // ---------- Farms & fields ----------
    public record FarmRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 150) String location,
            @Size(max = 80) String district,
            @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @DecimalMin("-180") @DecimalMax("180") Double longitude,
            @NotNull @DecimalMin(value = "0.01", message = "must be greater than 0") BigDecimal sizeHectares,
            @Size(max = 1000) String description,
            @Size(max = 120) String managerName,
            @Size(max = 30) String managerPhone,
            Long ownerId) {}

    public record FieldRequest(
            @NotNull Long farmId,
            @NotBlank @Size(max = 100) String name,
            @NotNull @DecimalMin(value = "0.01", message = "must be greater than 0") BigDecimal areaHectares,
            @Size(max = 50) String soilType,
            @Size(max = 50) String irrigationMethod,
            @DecimalMin("0") @DecimalMax("100") Double moistureThreshold,
            @Size(max = 1000) String notes) {}

    public record FarmWorkerRequest(@NotBlank @Size(max = 120) String fullName, @Size(max = 30) String phone,
                                    @Size(max = 80) String position, @DecimalMin("0") BigDecimal dailyWage,
                                    LocalDate startDate, Boolean active) {}

    // ---------- Crops ----------
    public record CropRequest(@NotBlank @Size(max = 80) String name, @Size(max = 50) String category,
                              @Min(1) Integer typicalSeasonDays, @Size(max = 1000) String description) {}

    public record VarietyRequest(@NotNull Long cropId, @NotBlank @Size(max = 80) String name,
                                 @Min(1) Integer maturityDays, @Size(max = 500) String description) {}

    public record PlantingRequest(
            @NotNull Long fieldId,
            @NotNull Long cropId,
            Long varietyId,
            @Size(max = 30) String season,
            @NotNull @PastOrPresent LocalDate plantingDate,
            LocalDate expectedHarvestDate,
            @DecimalMin("0") BigDecimal areaHectares,
            @DecimalMin("0") BigDecimal seedQuantityKg,
            @DecimalMin("0") BigDecimal expectedYieldKg,
            GrowthStage growthStage,
            CropCondition condition,
            PlantingStatus status,
            @Size(max = 1000) String notes) {}

    public record GrowthRecordRequest(@NotNull @PastOrPresent LocalDate recordDate, @NotNull GrowthStage stage,
                                      @NotNull CropCondition condition, @DecimalMin("0") BigDecimal heightCm,
                                      @Size(max = 1000) String notes) {}

    // ---------- Irrigation & IoT ----------
    public record IrrigationScheduleRequest(@NotNull Long fieldId, @NotNull LocalDateTime scheduledAt,
                                            @NotNull @Min(1) @Max(1440) Integer durationMinutes,
                                            @DecimalMin("0") BigDecimal plannedWaterLiters,
                                            ScheduleStatus status, @Size(max = 500) String notes) {}

    public record IrrigationRecordRequest(@NotNull Long fieldId, Long scheduleId, @NotNull @PastOrPresent LocalDateTime irrigatedAt,
                                          @NotNull @Min(1) @Max(1440) Integer durationMinutes,
                                          @NotNull @DecimalMin("0") BigDecimal waterUsedLiters,
                                          @Size(max = 50) String method, @DecimalMin("0") BigDecimal cost,
                                          @Size(max = 500) String notes) {}

    public record SensorRequest(@NotNull Long fieldId, @NotBlank @Size(max = 80) String name,
                                @NotBlank @Size(max = 60) @Pattern(regexp = "[A-Za-z0-9_-]+", message = "letters, digits, - and _ only") String deviceId,
                                Boolean active) {}

    /** Payload sent by the ESP32 (or the simulator). */
    public record SensorReadingRequest(@NotBlank String deviceId,
                                       @NotNull @DecimalMin("0") @DecimalMax("100") Double moisture,
                                       Double temperature, Double humidity) {}

    // ---------- Inputs ----------
    public record AgroInputRequest(@NotNull InputType type, @NotBlank @Size(max = 100) String name,
                                   @Size(max = 80) String brand, @NotBlank @Size(max = 20) String unit,
                                   @DecimalMin("0") BigDecimal stockQuantity, @NotNull @DecimalMin("0") BigDecimal reorderLevel,
                                   @DecimalMin("0") BigDecimal unitCost, @Size(max = 500) String description) {}

    public record StockPurchaseRequest(@NotNull @DecimalMin(value = "0.01", message = "must be greater than 0") BigDecimal quantity,
                                       @NotNull @DecimalMin("0") BigDecimal unitCost,
                                       @NotNull @PastOrPresent LocalDate date,
                                       Long farmId,
                                       @Size(max = 300) String notes,
                                       Boolean recordExpense) {}

    public record ApplicationRequest(@NotNull Long inputId, @NotNull Long fieldId, Long plantingId,
                                     @NotNull @PastOrPresent LocalDate applicationDate,
                                     @NotNull @DecimalMin(value = "0.01", message = "must be greater than 0") BigDecimal quantity,
                                     @Size(max = 60) String method, @Size(max = 500) String notes) {}

    // ---------- Disease ----------
    public record DiseaseReportRequest(@NotNull Long fieldId, Long plantingId, @NotNull ReportType type,
                                       @NotBlank @Size(max = 150) String title, @NotBlank @Size(max = 2000) String symptoms,
                                       @NotNull Severity severity, @DecimalMin("0") @DecimalMax("100") Double affectedAreaPercent,
                                       @NotNull @PastOrPresent LocalDate observedDate) {}

    public record ReviewRequest(@NotBlank @Size(max = 2000) String guidance, @NotNull ReportStatus status) {}

    public record StatusRequest(@NotNull ReportStatus status) {}

    public record TreatmentRequest(@NotNull @PastOrPresent LocalDate treatmentDate, @NotBlank @Size(max = 1000) String description,
                                   @Size(max = 120) String productUsed, @Min(0) @Max(100) Integer recoveryPercent) {}

    // ---------- Harvest & market ----------
    public record HarvestRequest(@NotNull Long plantingId, @NotNull @PastOrPresent LocalDate harvestDate,
                                 @NotNull @DecimalMin(value = "0.01", message = "must be greater than 0") BigDecimal quantityKg,
                                 @NotBlank @Pattern(regexp = "A|B|C|REJECTED", message = "must be A, B, C or REJECTED") String qualityGrade,
                                 @Size(max = 500) String notes, Boolean markPlantingHarvested) {}

    public record ProductRequest(Long harvestId, @NotBlank @Size(max = 120) String name, @Size(max = 50) String category,
                                 @NotBlank @Size(max = 20) String unit,
                                 @NotNull @DecimalMin("0") BigDecimal quantityAvailable,
                                 @NotNull @DecimalMin(value = "0.01", message = "must be greater than 0") BigDecimal pricePerUnit,
                                 @Size(max = 150) String location, @Size(max = 1000) String description, Boolean active,
                                 Availability availability) {}

    public record AvailabilityRequest(@NotNull Availability availability,
                                      @DecimalMin(value = "0", message = "must not be negative") BigDecimal quantityAvailable) {}

    public record CartItem(@NotNull Long productId,
                           @NotNull @DecimalMin(value = "0.01", message = "must be greater than 0") BigDecimal quantity) {}

    public record CheckoutRequest(@NotEmpty(message = "cart is empty") @Size(max = 50) List<@Valid CartItem> items,
                                  @NotNull PaymentMethod paymentMethod,
                                  @NotBlank @Size(max = 200) String deliveryAddress,
                                  @Size(max = 30) String buyerPhone,
                                  @Size(max = 500) String message) {}

    /** simulateFailure lets testers try the failed-payment path of the SIMULATED payment provider. */
    public record PayRequest(@NotNull PaymentMethod method, Boolean simulateFailure) {}

    public record SubscribeRequest(@NotNull @Min(1) @Max(12) Integer months, @NotNull PaymentMethod method, Boolean simulateFailure) {}

    public record OrderStatusRequest(@NotNull OrderStatus status, @Size(max = 500) String response) {}

    public record SaleRequest(Long productId, Long plantingId, @NotBlank @Size(max = 120) String buyerName,
                              @Size(max = 120) String productName,
                              @NotNull @DecimalMin(value = "0.01", message = "must be greater than 0") BigDecimal quantity,
                              @NotNull @DecimalMin(value = "0.01", message = "must be greater than 0") BigDecimal unitPrice,
                              @NotNull @PastOrPresent LocalDate saleDate, @Size(max = 500) String notes) {}

    // ---------- Finance ----------
    public record ExpenseRequest(Long farmId, Long plantingId, @NotNull ExpenseCategory category,
                                 @NotNull @DecimalMin(value = "0.01", message = "must be greater than 0") BigDecimal amount,
                                 @NotNull @PastOrPresent LocalDate expenseDate, @Size(max = 300) String description,
                                 @Size(max = 30) String season) {}

    // ---------- Tasks ----------
    public record TaskRequest(@NotNull Long farmId, Long fieldId, Long workerId,
                              @Size(max = 120) String assigneeName, @Size(max = 30) String assigneePhone,
                              @NotBlank @Size(max = 150) String title, @Size(max = 1000) String description,
                              LocalDate dueDate, TaskPriority priority) {}

    public record TaskStatusRequest(@NotNull TaskStatus status, @Size(max = 1000) String notes) {}

    // ---------- Admin ----------
    public record SuspendRequest(@NotBlank @Size(max = 300) String reason) {}

    public record SettingRequest(@NotBlank @Size(max = 50) String value) {}

    public record AdvisoryRequest(@NotBlank @Size(max = 150) String title, @NotNull AdvisoryCategory category,
                                  @Size(max = 80) String cropName, @NotBlank @Size(max = 300) String summary,
                                  @NotBlank @Size(max = 8000) String content, Boolean published,
                                  @Size(max = 150) String titleRw, @Size(max = 300) String summaryRw, @Size(max = 8000) String contentRw,
                                  @Size(max = 150) String titleFr, @Size(max = 300) String summaryFr, @Size(max = 8000) String contentFr) {}
}
