package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {
    List<PurchaseOrder> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);
    List<PurchaseOrder> findByProductFarmerIdOrderByCreatedAtDesc(Long farmerId);
    List<PurchaseOrder> findAllByOrderByCreatedAtDesc();
}
