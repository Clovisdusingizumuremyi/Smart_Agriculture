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
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

/**
 * Marketplace: product listings, cart checkout, order workflow, payments, commission and sales.
 *
 * Order workflow: PENDING -> ACCEPTED | REJECTED (farmer)  ;  ACCEPTED -> COMPLETED (farmer, after payment or
 * cash on delivery)  ;  PENDING | ACCEPTED -> CANCELLED (buyer). Stock is reserved when the farmer accepts.
 * Commission = total x commission rate (platform setting) and is recorded on the order and on the sale.
 */
@Service
public class MarketService {
    private final ProductRepository products;
    private final MarketOrderRepository orders;
    private final SaleRepository sales;
    private final HarvestRecordRepository harvests;
    private final AccessService access;
    private final NotificationService notifications;
    private final AuditService audit;
    private final SettingsService settings;
    private final PaymentService payments;
    private final SubscriptionService plans;
    private final FileStorageService files;
    private final CartItemRepository cartItems;
    private final PlantingRecordRepository plantings;
    public static final int MAX_IMAGES = 5;

    public MarketService(ProductRepository products, MarketOrderRepository orders, SaleRepository sales,
                         HarvestRecordRepository harvests, AccessService access, NotificationService notifications,
                         AuditService audit, SettingsService settings, PaymentService payments, SubscriptionService plans,
                         FileStorageService files, CartItemRepository cartItems, PlantingRecordRepository plantings) {
        this.plantings = plantings;
        this.files = files;
        this.cartItems = cartItems;
        this.products = products;
        this.orders = orders;
        this.sales = sales;
        this.harvests = harvests;
        this.access = access;
        this.notifications = notifications;
        this.audit = audit;
        this.settings = settings;
        this.payments = payments;
        this.plans = plans;
    }

    // ---------- Products ----------
    /** Public marketplace listing (any logged-in user). */
    public List<Product> marketplace() {
        return products.findByActiveTrueAndQuantityAvailableGreaterThanOrderByCreatedAtDesc(BigDecimal.ZERO).stream()
                .filter(Product::isListed)
                .filter(p -> p.getFarmer().isActive() && !p.getFarmer().isSuspended()).toList();
    }

    /** Product details. Unpublished products are visible only to their owner and admins. Buyer visits are counted. */
    @Transactional
    public Product product(Long id) {
        Product p = products.findById(id).orElseThrow(() -> ApiException.notFound("Product"));
        User me = access.currentUser();
        boolean owner = Objects.equals(p.getFarmer().getId(), me.getId());
        if (!p.isActive() && me.getRole() != Role.ADMIN && !owner) throw ApiException.notFound("Product");
        if (me.getRole() == Role.BUYER && p.isActive()) {
            products.incrementViews(id);
            p.setViewCount(p.getViewCount() + 1);
        }
        return p;
    }

    /** Publish / unpublish. Publishing validates that buyers have everything they need. */
    @Transactional
    public Product publish(Long id, boolean publish) {
        Product p = getOwnProduct(id);
        if (publish && !p.isActive()) {
            if (access.currentUser().getRole() == Role.FARMER) plans.checkListingLimit(p.getFarmer());
            validateForPublishing(p);
        }
        p.setActive(publish);
        audit.log(publish ? "PRODUCT_PUBLISHED" : "PRODUCT_UNPUBLISHED", "Product", id, p.getName());
        return p;
    }

    @Transactional
    public Product updateAvailability(Long id, AvailabilityRequest req) {
        Product p = getOwnProduct(id);
        if (req.quantityAvailable() != null) p.setQuantityAvailable(req.quantityAvailable());
        p.setAvailability(req.availability());
        if (p.getQuantityAvailable().signum() == 0) p.setAvailability(Availability.SOLD_OUT);
        return p;
    }

    @Transactional
    public Product addImage(Long id, org.springframework.web.multipart.MultipartFile file) {
        Product p = getOwnProduct(id);
        if (p.getImages().size() >= MAX_IMAGES) throw ApiException.badRequest("A product can have at most " + MAX_IMAGES + " photos");
        p.getImages().add(files.storeImage(file));
        return p;
    }

    @Transactional
    public Product removeImage(Long id, String fileName) {
        Product p = getOwnProduct(id);
        if (!p.getImages().remove(fileName)) throw ApiException.notFound("Photo");
        if (p.isActive() && p.getImages().isEmpty()) p.setActive(false); // a listing needs at least one photo
        return p;
    }

    /** Public product photo (product photos are marketing content; only files attached to a product are served). */
    public org.springframework.core.io.Resource image(String fileName) {
        if (!products.existsByImage(fileName)) throw ApiException.notFound("Photo");
        return files.load(fileName);
    }

    private void validateForPublishing(Product p) {
        List<String> missing = new ArrayList<>();
        if (p.getCategory() == null || p.getCategory().isBlank()) missing.add("category");
        if (p.getDescription() == null || p.getDescription().isBlank()) missing.add("description");
        if (p.getLocation() == null || p.getLocation().isBlank()) missing.add("location");
        if (p.getQuantityAvailable() == null || p.getQuantityAvailable().signum() <= 0) missing.add("available quantity");
        if (p.getImages().isEmpty()) missing.add("at least one photo");
        if (!missing.isEmpty()) throw ApiException.badRequest("Complete the product before publishing: " + String.join(", ", missing));
        Map<String, Object> contact = p.getFarmer().isShowWhatsapp() || p.getFarmer().isShowEmail() ? contactPreview(p) : Map.of();
        if (!contact.containsKey("whatsapp") && !contact.containsKey("email")) {
            throw ApiException.badRequest("Buyers cannot contact you: make your WhatsApp number or e-mail visible in Profile > Contact settings");
        }
    }

    private Map<String, Object> contactPreview(Product p) {
        boolean was = p.isActive();
        p.setActive(true);
        Map<String, Object> c = p.getContact();
        p.setActive(was);
        return c == null ? Map.of() : c;
    }

    public List<Product> myProducts() {
        User me = access.currentUser();
        return me.getRole() == Role.ADMIN ? products.findAllByOrderByCreatedAtDesc() : products.findByFarmerIdOrderByCreatedAtDesc(me.getId());
    }

    @Transactional
    public Product createProduct(ProductRequest req) {
        User me = access.currentUser();
        if (me.getRole() != Role.FARMER) throw ApiException.badRequest("Only farmers can list products");
        if (req.active() == null || req.active()) plans.checkListingLimit(me);
        Product p = new Product();
        p.setFarmer(me);
        apply(p, req);
        // New products start as drafts: photos are added after saving, then the farmer publishes.
        boolean publish = Boolean.TRUE.equals(req.active());
        p.setActive(false);
        products.save(p);
        if (publish) publish(p.getId(), true);
        return p;
    }

    @Transactional
    public Product updateProduct(Long id, ProductRequest req) {
        Product p = getOwnProduct(id);
        boolean wasActive = p.isActive();
        boolean wantActive = req.active() == null ? wasActive : req.active();
        apply(p, req);
        p.setActive(wasActive);
        if (wantActive != wasActive) publish(id, wantActive);
        else if (wasActive) validateForPublishing(p); // keep published listings complete
        return p;
    }

    /** Admin moderation: hide or re-list any product. */
    @Transactional
    public Product setActive(Long id, boolean active) {
        Product p = products.findById(id).orElseThrow(() -> ApiException.notFound("Product"));
        p.setActive(active);
        audit.log(active ? "PRODUCT_LISTED" : "PRODUCT_HIDDEN", "Product", id, p.getName());
        if (!active) notifications.notify(p.getFarmer(), NotificationType.ORDER, "Listing hidden",
                "\"" + p.getName() + "\" was hidden from the marketplace by the administrator.", "/marketplace");
        return p;
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product p = getOwnProduct(id);
        try {
            cartItems.deleteByProductId(id); // a deleted product leaves every cart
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
        if (req.availability() != null) p.setAvailability(req.availability());
        if (p.getQuantityAvailable().signum() == 0) p.setAvailability(Availability.SOLD_OUT);
        else if (p.getAvailability() == Availability.SOLD_OUT && req.availability() == null) p.setAvailability(Availability.AVAILABLE);
    }

    // ---------- Orders ----------
    public List<MarketOrder> orders() {
        User me = access.currentUser();
        return switch (me.getRole()) {
            case ADMIN -> orders.findAllByOrderByCreatedAtDesc();
            case BUYER -> orders.findByBuyerIdOrderByCreatedAtDesc(me.getId());
            case FARMER -> orders.findByFarmerIdOrderByCreatedAtDesc(me.getId());
        };
    }

    public MarketOrder order(Long id) {
        MarketOrder o = orders.findById(id).orElseThrow(() -> ApiException.notFound("Order"));
        User me = access.currentUser();
        if (me.getRole() != Role.ADMIN && !Objects.equals(o.getBuyer().getId(), me.getId())
                && !Objects.equals(o.getFarmer().getId(), me.getId())) throw ApiException.forbidden();
        return o;
    }

    /** Checkout of the buyer's cart. Items are grouped into one order per farmer. */
    @Transactional
    public List<MarketOrder> checkout(CheckoutRequest req) {
        User me = access.currentUser();
        if (me.getRole() != Role.BUYER) throw ApiException.badRequest("Only buyers can place orders");
        Map<Long, BigDecimal> qtyByProduct = new LinkedHashMap<>();
        req.items().forEach(i -> qtyByProduct.merge(i.productId(), i.quantity(), BigDecimal::add));

        BigDecimal rate = settings.decimal(SettingsService.COMMISSION_RATE);
        Map<Long, MarketOrder> byFarmer = new LinkedHashMap<>();
        for (var e : qtyByProduct.entrySet()) {
            Product p = products.findById(e.getKey()).orElseThrow(() -> ApiException.notFound("Product"));
            if (!p.isListed()) throw ApiException.badRequest("\"" + p.getName() + "\" is no longer available");
            if (e.getValue().compareTo(p.getQuantityAvailable()) > 0) {
                throw ApiException.badRequest("Only " + p.getQuantityAvailable().stripTrailingZeros().toPlainString() + " " + p.getUnit()
                        + " of \"" + p.getName() + "\" available");
            }
            MarketOrder o = byFarmer.computeIfAbsent(p.getFarmer().getId(), k -> {
                MarketOrder n = new MarketOrder();
                n.setBuyer(me);
                n.setFarmer(p.getFarmer());
                n.setPaymentMethod(req.paymentMethod());
                n.setDeliveryAddress(req.deliveryAddress());
                n.setBuyerPhone(req.buyerPhone() != null ? req.buyerPhone() : me.getPhone());
                n.setBuyerMessage(req.message());
                n.setCommissionRate(rate);
                return n;
            });
            OrderItem item = new OrderItem();
            item.setOrder(o);
            item.setProduct(p);
            item.setProductName(p.getName());
            item.setUnit(p.getUnit());
            item.setQuantity(e.getValue());
            item.setUnitPrice(p.getPricePerUnit());
            item.setSubtotal(p.getPricePerUnit().multiply(e.getValue()).setScale(2, RoundingMode.HALF_UP));
            o.getItems().add(item);
        }
        List<MarketOrder> created = new ArrayList<>();
        for (MarketOrder o : byFarmer.values()) {
            BigDecimal total = o.getItems().stream().map(OrderItem::getSubtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal commission = total.multiply(rate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            o.setTotalAmount(total);
            o.setCommissionAmount(commission);
            o.setFarmerPayout(total.subtract(commission));
            orders.save(o);
            created.add(o);
            cartItems.deleteByBuyerIdAndProductIdIn(me.getId(), o.getItems().stream().map(OrderItem::getProductId).toList());
            notifications.notify(o.getFarmer(), NotificationType.ORDER, "New order #" + o.getId(),
                    me.getFullName() + " ordered " + o.getItems().size() + " item(s) worth RWF " + total.stripTrailingZeros().toPlainString() + ".", "/orders");
        }
        audit.log("ORDER_PLACED", "MarketOrder", created.get(0).getId(), created.size() + " order(s)");
        return created;
    }

    @Transactional
    public MarketOrder changeStatus(Long id, OrderStatusRequest req) {
        MarketOrder o = orders.findById(id).orElseThrow(() -> ApiException.notFound("Order"));
        User me = access.currentUser();
        boolean isFarmer = Objects.equals(o.getFarmer().getId(), me.getId()) || me.getRole() == Role.ADMIN;
        boolean isBuyer = Objects.equals(o.getBuyer().getId(), me.getId());
        OrderStatus from = o.getStatus(), to = req.status();

        if (to == OrderStatus.ACCEPTED && from == OrderStatus.PENDING && isFarmer) {
            for (OrderItem i : o.getItems()) {
                if (i.getQuantity().compareTo(i.getProduct().getQuantityAvailable()) > 0) {
                    throw ApiException.badRequest("Not enough stock of \"" + i.getProductName() + "\" to accept this order");
                }
            }
            o.getItems().forEach(i -> i.getProduct().setQuantityAvailable(i.getProduct().getQuantityAvailable().subtract(i.getQuantity())));
        } else if (to == OrderStatus.REJECTED && from == OrderStatus.PENDING && isFarmer) {
            refundIfPaid(o);
        } else if (to == OrderStatus.COMPLETED && from == OrderStatus.ACCEPTED && isFarmer) {
            if (o.getPaymentStatus() != OrderPaymentStatus.PAID) {
                if (o.getPaymentMethod() != PaymentMethod.CASH_ON_DELIVERY) throw ApiException.badRequest("The buyer has not paid this order yet");
                payments.recordCash(o.getBuyer(), o.getId(), o.getTotalAmount(), "Cash on delivery, order #" + o.getId());
                o.setPaymentStatus(OrderPaymentStatus.PAID);
            }
            recordSales(o);
        } else if (to == OrderStatus.CANCELLED && (from == OrderStatus.PENDING || from == OrderStatus.ACCEPTED) && isBuyer) {
            if (from == OrderStatus.ACCEPTED) {
                o.getItems().forEach(i -> i.getProduct().setQuantityAvailable(i.getProduct().getQuantityAvailable().add(i.getQuantity())));
            }
            refundIfPaid(o);
        } else {
            throw ApiException.badRequest("Cannot change order from " + from + " to " + to);
        }
        o.setStatus(to);
        if (req.response() != null && isFarmer) o.setFarmerResponse(req.response());
        User other = isBuyer ? o.getFarmer() : o.getBuyer();
        notifications.notify(other, NotificationType.ORDER, "Order #" + o.getId() + " " + to.name().toLowerCase(),
                "Order #" + o.getId() + " is now " + to + (req.response() != null && !req.response().isBlank() ? ": " + req.response() : "."), "/orders");
        audit.log("ORDER_" + to, "MarketOrder", o.getId(), null);
        return o;
    }

    /** Buyer pays an accepted order online. SIMULATED provider until a real gateway is integrated. */
    @Transactional
    public Map<String, Object> pay(Long id, PayRequest req) {
        MarketOrder o = orders.findById(id).orElseThrow(() -> ApiException.notFound("Order"));
        User me = access.currentUser();
        if (!Objects.equals(o.getBuyer().getId(), me.getId())) throw ApiException.forbidden();
        if (o.getStatus() != OrderStatus.ACCEPTED) throw ApiException.badRequest("You can pay once the farmer has accepted the order");
        if (o.getPaymentStatus() == OrderPaymentStatus.PAID) throw ApiException.badRequest("This order is already paid");
        if (req.method() == PaymentMethod.CASH_ON_DELIVERY) throw ApiException.badRequest("Choose mobile money or card to pay online");
        Payment p = payments.simulate(me, PaymentType.ORDER, o.getId(), o.getTotalAmount(), req.method(),
                Boolean.TRUE.equals(req.simulateFailure()), "Order #" + o.getId());
        if (p.getStatus() == PaymentStatus.SUCCESSFUL) {
            o.setPaymentStatus(OrderPaymentStatus.PAID);
            o.setPaymentMethod(req.method());
            notifications.notify(o.getFarmer(), NotificationType.ORDER, "Order #" + o.getId() + " paid",
                    "The buyer paid RWF " + o.getTotalAmount().stripTrailingZeros().toPlainString() + " (test payment). You can deliver the order.", "/orders");
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("order", o);
        m.put("payment", p);
        return m;
    }

    public List<Payment> orderPayments(Long id) {
        order(id); // access check
        return paymentsFor(id);
    }

    private List<Payment> paymentsFor(Long orderId) {
        return payments.all().stream().filter(p -> p.getType() == PaymentType.ORDER && Objects.equals(p.getReferenceId(), orderId)).toList();
    }

    private void refundIfPaid(MarketOrder o) {
        if (o.getPaymentStatus() == OrderPaymentStatus.PAID) {
            o.setPaymentStatus(OrderPaymentStatus.REFUNDED); // a real gateway refund call would go here
        }
    }

    private void recordSales(MarketOrder o) {
        for (OrderItem i : o.getItems()) {
            BigDecimal share = o.getTotalAmount().signum() == 0 ? BigDecimal.ZERO
                    : o.getCommissionAmount().multiply(i.getSubtotal()).divide(o.getTotalAmount(), 2, RoundingMode.HALF_UP);
            Sale s = new Sale();
            s.setFarmer(o.getFarmer());
            s.setProduct(i.getProduct());
            s.setOrderId(o.getId());
            s.setBuyerName(o.getBuyer().getFullName());
            s.setProductName(i.getProductName());
            s.setQuantity(i.getQuantity());
            s.setUnitPrice(i.getUnitPrice());
            s.setTotalAmount(i.getSubtotal());
            s.setCommissionAmount(share);
            s.setSaleDate(LocalDate.now());
            s.setNotes("Marketplace order #" + o.getId());
            sales.save(s);
        }
    }

    // ---------- Sales ----------
    public List<Sale> sales() {
        User me = access.currentUser();
        return me.getRole() == Role.ADMIN ? sales.findAllByOrderBySaleDateDesc() : sales.findByFarmerIdOrderBySaleDateDesc(me.getId());
    }

    /** Direct (off-platform) sale recorded by the farmer; reduces product stock if linked. No commission. */
    @Transactional
    public Sale recordSale(SaleRequest req) {
        User me = access.currentUser();
        if (me.getRole() != Role.FARMER) throw ApiException.badRequest("Only farmers record sales");
        Sale s = new Sale();
        s.setFarmer(me);
        if (req.plantingId() != null) {
            PlantingRecord pl = plantings.findById(req.plantingId()).orElseThrow(() -> ApiException.notFound("Planting"));
            if (!Objects.equals(pl.getField().getFarm().getOwner().getId(), me.getId())) throw ApiException.badRequest("This crop belongs to another farmer");
            s.setPlanting(pl);
        }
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
        s.setCommissionAmount(BigDecimal.ZERO);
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
