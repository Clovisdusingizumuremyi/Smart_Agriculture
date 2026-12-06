package com.smartagri.service;

import com.smartagri.dto.Requests.*;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.*;
import com.smartagri.repository.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

/** Products, buyer purchase requests (orders) and sales. */
@Service
public class MarketService {
    private final ProductRepository products;
    private final PurchaseOrderRepository orders;
    private final SaleRepository sales;
    private final HarvestRecordRepository harvests;
    private final AccessService access;
    private final NotificationService notifications;
    private final AuditService audit;

    public MarketService(ProductRepository products, PurchaseOrderRepository orders, SaleRepository sales,
                         HarvestRecordRepository harvests, AccessService access, NotificationService notifications, AuditService audit) {
        this.products = products;
        this.orders = orders;
        this.sales = sales;
        this.harvests = harvests;
        this.access = access;
        this.notifications = notifications;
        this.audit = audit;
    }

    // ---------- Products ----------
    /** Public marketplace listing (any logged-in user). */
    public List<Product> marketplace() {
        return products.findByActiveTrueAndQuantityAvailableGreaterThanOrderByCreatedAtDesc(BigDecimal.ZERO);
    }

    public List<Product> myProducts() {
        User me = access.currentUser();
        return me.getRole() == Role.ADMIN ? products.findAllByOrderByCreatedAtDesc() : products.findByFarmerIdOrderByCreatedAtDesc(me.getId());
    }

    @Transactional
    public Product createProduct(ProductRequest req) {
        User me = access.currentUser();
        if (me.getRole() != Role.FARMER) throw ApiException.badRequest("Only farmers can list products");
        Product p = new Product();
        p.setFarmer(me);
        apply(p, req);
        return products.save(p);
    }

    @Transactional
    public Product updateProduct(Long id, ProductRequest req) {
        Product p = getOwnProduct(id);
        apply(p, req);
        return p;
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product p = getOwnProduct(id);
        try {
            products.delete(p);
            products.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("This product has orders or sales. Mark it inactive instead.");
        }
    }

    private Product getOwnProduct(Long id) {
        Product p = products.findById(id).orElseThrow(() -> ApiException.notFound("Product"));
        User me = access.currentUser();
        if (me.getRole() != Role.ADMIN && !Objects.equals(p.getFarmer().getId(), me.getId())) throw ApiException.forbidden();
        return p;
    }

    private void apply(Product p, ProductRequest req) {
        if (req.harvestId() != null) {
            HarvestRecord h = harvests.findById(req.harvestId()).orElseThrow(() -> ApiException.notFound("Harvest"));
            if (!Objects.equals(h.getPlanting().getField().getFarm().getOwner().getId(), p.getFarmer().getId())) {
                throw ApiException.badRequest("The harvest belongs to another farmer");
            }
            p.setHarvest(h);
        } else p.setHarvest(null);
        p.setName(req.name().trim());
        p.setCategory(req.category());
        p.setUnit(req.unit());
        p.setQuantityAvailable(req.quantityAvailable());
        p.setPricePerUnit(req.pricePerUnit());
        p.setLocation(req.location());
        p.setDescription(req.description());
        p.setActive(req.active() == null || req.active());
    }

    // ---------- Orders ----------
    public List<PurchaseOrder> orders() {
        User me = access.currentUser();
        return switch (me.getRole()) {
            case ADMIN -> orders.findAllByOrderByCreatedAtDesc();
            case BUYER -> orders.findByBuyerIdOrderByCreatedAtDesc(me.getId());
            case FARMER -> orders.findByProductFarmerIdOrderByCreatedAtDesc(me.getId());
            default -> List.of();
        };
    }

    @Transactional
    public PurchaseOrder placeOrder(OrderRequest req) {
        User me = access.currentUser();
        if (me.getRole() != Role.BUYER) throw ApiException.badRequest("Only buyers can submit purchase requests");
        Product p = products.findById(req.productId()).orElseThrow(() -> ApiException.notFound("Product"));
        if (!p.isActive()) throw ApiException.badRequest("This product is no longer available");
        if (req.quantity().compareTo(p.getQuantityAvailable()) > 0) {
            throw ApiException.badRequest("Only " + p.getQuantityAvailable().stripTrailingZeros().toPlainString() + " " + p.getUnit() + " available");
        }
        PurchaseOrder o = new PurchaseOrder();
        o.setBuyer(me);
        o.setProduct(p);
        o.setQuantity(req.quantity());
        o.setUnitPrice(p.getPricePerUnit());
        o.setTotalAmount(p.getPricePerUnit().multiply(req.quantity()));
        o.setBuyerMessage(req.message());
        o.setDeliveryAddress(req.deliveryAddress());
        orders.save(o);
        notifications.notify(p.getFarmer(), NotificationType.ORDER, "New purchase request",
                me.getFullName() + " requested " + req.quantity().stripTrailingZeros().toPlainString() + " " + p.getUnit() + " of " + p.getName() + ".", "/orders");
        return o;
    }

    /**
     * Order workflow: PENDING -> ACCEPTED|REJECTED (farmer) ; ACCEPTED -> COMPLETED (farmer, creates a sale);
     * PENDING|ACCEPTED -> CANCELLED (buyer). Stock is reserved on acceptance.
     */
    @Transactional
    public PurchaseOrder changeStatus(Long id, OrderStatusRequest req) {
        PurchaseOrder o = orders.findById(id).orElseThrow(() -> ApiException.notFound("Order"));
        User me = access.currentUser();
        boolean isFarmer = Objects.equals(o.getProduct().getFarmer().getId(), me.getId()) || me.getRole() == Role.ADMIN;
        boolean isBuyer = Objects.equals(o.getBuyer().getId(), me.getId());
        OrderStatus from = o.getStatus(), to = req.status();
        Product p = o.getProduct();

        if (to == OrderStatus.ACCEPTED && from == OrderStatus.PENDING && isFarmer) {
            if (o.getQuantity().compareTo(p.getQuantityAvailable()) > 0) throw ApiException.badRequest("Not enough stock to accept this order");
            p.setQuantityAvailable(p.getQuantityAvailable().subtract(o.getQuantity()));
        } else if (to == OrderStatus.REJECTED && from == OrderStatus.PENDING && isFarmer) {
            // nothing reserved yet
        } else if (to == OrderStatus.COMPLETED && from == OrderStatus.ACCEPTED && isFarmer) {
            Sale s = new Sale();
            s.setFarmer(p.getFarmer());
            s.setProduct(p);
            s.setOrderId(o.getId());
            s.setBuyerName(o.getBuyer().getFullName());
            s.setProductName(p.getName());
            s.setQuantity(o.getQuantity());
            s.setUnitPrice(o.getUnitPrice());
            s.setTotalAmount(o.getTotalAmount());
            s.setSaleDate(LocalDate.now());
            s.setNotes("Marketplace order #" + o.getId());
            sales.save(s);
        } else if (to == OrderStatus.CANCELLED && (from == OrderStatus.PENDING || from == OrderStatus.ACCEPTED) && isBuyer) {
            if (from == OrderStatus.ACCEPTED) p.setQuantityAvailable(p.getQuantityAvailable().add(o.getQuantity()));
        } else {
            throw ApiException.badRequest("Cannot change order from " + from + " to " + to);
        }
        o.setStatus(to);
        if (req.response() != null && isFarmer) o.setFarmerResponse(req.response());
        User other = isBuyer ? p.getFarmer() : o.getBuyer();
        notifications.notify(other, NotificationType.ORDER, "Order #" + o.getId() + " " + to.name().toLowerCase(),
                "Order for " + p.getName() + " is now " + to + (req.response() != null && !req.response().isBlank() ? ": " + req.response() : "."), "/orders");
        audit.log("ORDER_" + to, "PurchaseOrder", o.getId(), null);
        return o;
    }

    // ---------- Sales ----------
    public List<Sale> sales() {
        User me = access.currentUser();
        return me.getRole() == Role.ADMIN ? sales.findAllByOrderBySaleDateDesc() : sales.findByFarmerIdOrderBySaleDateDesc(me.getId());
    }

    /** Direct (off-platform) sale recorded by the farmer; reduces product stock if linked. */
    @Transactional
    public Sale recordSale(SaleRequest req) {
        User me = access.currentUser();
        if (me.getRole() != Role.FARMER) throw ApiException.badRequest("Only farmers record sales");
        Sale s = new Sale();
        s.setFarmer(me);
        if (req.productId() != null) {
            Product p = getOwnProduct(req.productId());
            if (req.quantity().compareTo(p.getQuantityAvailable()) > 0) throw ApiException.badRequest("Sale quantity exceeds product stock");
            p.setQuantityAvailable(p.getQuantityAvailable().subtract(req.quantity()));
            s.setProduct(p);
            s.setProductName(p.getName());
        } else {
            if (req.productName() == null || req.productName().isBlank()) throw ApiException.badRequest("Product name is required");
            s.setProductName(req.productName().trim());
        }
        s.setBuyerName(req.buyerName().trim());
        s.setQuantity(req.quantity());
        s.setUnitPrice(req.unitPrice());
        s.setTotalAmount(req.quantity().multiply(req.unitPrice()));
        s.setSaleDate(req.saleDate());
        s.setNotes(req.notes());
        return sales.save(s);
    }

    @Transactional
    public void deleteSale(Long id) {
        Sale s = sales.findById(id).orElseThrow(() -> ApiException.notFound("Sale"));
        User me = access.currentUser();
        if (me.getRole() != Role.ADMIN && !Objects.equals(s.getFarmer().getId(), me.getId())) throw ApiException.forbidden();
        if (s.getOrderId() != null) throw ApiException.badRequest("Sales generated from marketplace orders cannot be deleted");
        if (s.getProduct() != null) s.getProduct().setQuantityAvailable(s.getProduct().getQuantityAvailable().add(s.getQuantity()));
        sales.delete(s);
    }
}
