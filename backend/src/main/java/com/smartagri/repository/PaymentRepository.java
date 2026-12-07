package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByPayerIdOrderByCreatedAtDesc(Long payerId);
    List<Payment> findAllByOrderByCreatedAtDesc();
    List<Payment> findByTypeAndReferenceIdOrderByCreatedAtDesc(Enums.PaymentType type, Long referenceId);
}
