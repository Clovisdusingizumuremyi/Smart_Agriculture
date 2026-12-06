package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface MarketOrderRepository extends JpaRepository<MarketOrder, Long> {
    List<MarketOrder> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);
    List<MarketOrder> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);
    List<MarketOrder> findAllByOrderByCreatedAtDesc();
    long countByStatus(Enums.OrderStatus status);
}
