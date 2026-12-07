package com.smartagri.repository;

import com.smartagri.model.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    List<CartItem> findByBuyerIdOrderByCreatedAtAsc(Long buyerId);
    Optional<CartItem> findByBuyerIdAndProductId(Long buyerId, Long productId);
    List<CartItem> findByProductFarmerIdOrderByUpdatedAtDesc(Long farmerId);
    void deleteByBuyerIdAndProductIdIn(Long buyerId, Collection<Long> productIds);
    void deleteByBuyerId(Long buyerId);
    void deleteByProductId(Long productId);
}
