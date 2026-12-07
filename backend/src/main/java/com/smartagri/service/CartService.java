package com.smartagri.service;

import com.smartagri.dto.Requests.CartItem;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.NotificationType;
import com.smartagri.model.Enums.Role;
import com.smartagri.repository.CartItemRepository;
import com.smartagri.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Server-side shopping cart. Buyers manage their cart; farmers see which buyers have their products
 * in a cart ("buyer interest") and are notified the first time a buyer adds one of their products.
 */
@Service
public class CartService {
    private final CartItemRepository cart;
    private final ProductRepository products;
    private final AccessService access;
    private final NotificationService notifications;

    public CartService(CartItemRepository cart, ProductRepository products, AccessService access, NotificationService notifications) {
        this.cart = cart;
        this.products = products;
        this.access = access;
        this.notifications = notifications;
    }

    /** Buyer: own cart. Items whose product is no longer available are removed automatically. */
    @Transactional
    public List<com.smartagri.model.CartItem> mine() {
        User me = buyer();
        List<com.smartagri.model.CartItem> items = cart.findByBuyerIdOrderByCreatedAtAsc(me.getId());
        List<com.smartagri.model.CartItem> gone = items.stream().filter(i -> !i.getProduct().isListed()).toList();
        cart.deleteAll(gone);
        return items.stream().filter(i -> i.getProduct().isListed()).toList();
    }

    /** Add or change the quantity of a product in the buyer's cart (quantity is the new total). */
    @Transactional
    public com.smartagri.model.CartItem put(CartItem req) {
        User me = buyer();
        Product p = products.findById(req.productId()).orElseThrow(() -> ApiException.notFound("Product"));
        if (!p.isListed()) throw ApiException.badRequest("\"" + p.getName() + "\" is not available");
        BigDecimal qty = req.quantity().min(p.getQuantityAvailable());
        Optional<com.smartagri.model.CartItem> existing = cart.findByBuyerIdAndProductId(me.getId(), p.getId());
        com.smartagri.model.CartItem item = existing.orElseGet(com.smartagri.model.CartItem::new);
        item.setBuyer(me);
        item.setProduct(p);
        item.setQuantity(qty);
        cart.save(item);
        if (existing.isEmpty()) {
            notifications.notify(p.getFarmer(), NotificationType.ORDER, "Product added to a cart",
                    me.getFullName() + " added " + qty.stripTrailingZeros().toPlainString() + " " + p.getUnit() + " of " + p.getName()
                            + " to their cart.", "/marketplace");
        }
        return item;
    }

    @Transactional
    public void remove(Long productId) {
        cart.findByBuyerIdAndProductId(buyer().getId(), productId).ifPresent(cart::delete);
    }

    @Transactional
    public void clear() { cart.deleteByBuyerId(buyer().getId()); }

    /** Called after checkout: ordered products leave the cart. */
    @Transactional
    public void removeOrdered(Long buyerId, Collection<Long> productIds) {
        if (!productIds.isEmpty()) cart.deleteByBuyerIdAndProductIdIn(buyerId, productIds);
    }

    /**
     * Farmer: products of theirs currently in buyers' carts, grouped per product, with each buyer's
     * name, phone, quantity and when it was added. Admin sees all.
     */
    public List<Map<String, Object>> interest() {
        User me = access.currentUser();
        List<com.smartagri.model.CartItem> items = me.getRole() == Role.ADMIN ? cart.findAll() : cart.findByProductFarmerIdOrderByUpdatedAtDesc(me.getId());
        Map<Long, Map<String, Object>> byProduct = new LinkedHashMap<>();
        for (com.smartagri.model.CartItem i : items) {
            Product p = i.getProduct();
            Map<String, Object> row = byProduct.computeIfAbsent(p.getId(), k -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("productId", p.getId());
                m.put("productName", p.getName());
                m.put("unit", p.getUnit());
                m.put("pricePerUnit", p.getPricePerUnit());
                m.put("buyerCount", 0);
                m.put("totalQuantity", BigDecimal.ZERO);
                m.put("potentialValue", BigDecimal.ZERO);
                m.put("buyers", new ArrayList<Map<String, Object>>());
                return m;
            });
            row.put("buyerCount", (int) row.get("buyerCount") + 1);
            row.put("totalQuantity", ((BigDecimal) row.get("totalQuantity")).add(i.getQuantity()));
            row.put("potentialValue", ((BigDecimal) row.get("potentialValue")).add(i.getQuantity().multiply(p.getPricePerUnit())));
            Map<String, Object> b = new LinkedHashMap<>();
            b.put("buyerName", i.getBuyer().getFullName());
            b.put("buyerPhone", i.getBuyer().getPhone());
            b.put("buyerLocation", i.getBuyer().getLocation());
            b.put("quantity", i.getQuantity());
            b.put("addedAt", i.getCreatedAt());
            b.put("updatedAt", i.getUpdatedAt() != null ? i.getUpdatedAt() : LocalDateTime.now());
            @SuppressWarnings("unchecked") List<Map<String, Object>> list = (List<Map<String, Object>>) row.get("buyers");
            list.add(b);
        }
        return new ArrayList<>(byProduct.values());
    }

    private User buyer() {
        User me = access.currentUser();
        if (me.getRole() != Role.BUYER) throw ApiException.badRequest("Only buyers have a shopping cart");
        return me;
    }
}
