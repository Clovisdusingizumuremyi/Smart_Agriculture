package com.smartagri.service;

import com.smartagri.model.Enums.*;
import com.smartagri.model.Payment;
import com.smartagri.model.User;
import com.smartagri.repository.PaymentRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Payment recording. NO real payment gateway (MTN MoMo, Airtel Money, card processor) is integrated yet.
 * Online payments are SIMULATED: provider = "SIMULATED", simulated = true, transaction refs start with "SIM-".
 * The UI labels them "Test payment". Replacing {@link #simulate} with a gateway call is the integration point.
 */
@Service
public class PaymentService {
    public static final String SIMULATED_PROVIDER = "SIMULATED";
    private final PaymentRepository payments;

    public PaymentService(PaymentRepository payments) { this.payments = payments; }

    public Payment simulate(User payer, PaymentType type, Long referenceId, BigDecimal amount, PaymentMethod method,
                            boolean simulateFailure, String description) {
        Payment p = base(payer, type, referenceId, amount, method, description);
        p.setProvider(SIMULATED_PROVIDER);
        p.setSimulated(true);
        p.setTransactionRef("SIM-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase());
        p.setStatus(simulateFailure ? PaymentStatus.FAILED : PaymentStatus.SUCCESSFUL);
        if (!simulateFailure) p.setPaidAt(LocalDateTime.now());
        return payments.save(p);
    }

    /** Cash received on delivery, confirmed by the farmer (not an online payment, not simulated). */
    public Payment recordCash(User payer, Long orderId, BigDecimal amount, String description) {
        Payment p = base(payer, PaymentType.ORDER, orderId, amount, PaymentMethod.CASH_ON_DELIVERY, description);
        p.setProvider("CASH");
        p.setSimulated(false);
        p.setTransactionRef("CASH-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase());
        p.setStatus(PaymentStatus.SUCCESSFUL);
        p.setPaidAt(LocalDateTime.now());
        return payments.save(p);
    }

    public List<Payment> forUser(Long userId) { return payments.findByPayerIdOrderByCreatedAtDesc(userId); }
    public List<Payment> all() { return payments.findAllByOrderByCreatedAtDesc(); }

    private Payment base(User payer, PaymentType type, Long ref, BigDecimal amount, PaymentMethod method, String description) {
        Payment p = new Payment();
        p.setPayer(payer);
        p.setType(type);
        p.setReferenceId(ref);
        p.setAmount(amount);
        p.setMethod(method);
        p.setDescription(description);
        return p;
    }
}
