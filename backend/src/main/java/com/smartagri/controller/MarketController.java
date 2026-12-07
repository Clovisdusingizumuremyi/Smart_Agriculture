package com.smartagri.controller;

import com.smartagri.dto.Requests.*;
import com.smartagri.model.*;
import com.smartagri.service.HarvestService;
import com.smartagri.service.MarketService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class MarketController {
    private final MarketService market;
    private final HarvestService harvests;

    public MarketController(MarketService market, HarvestService harvests) {
        this.market = market;
        this.harvests = harvests;
    }

    // ----- Harvests -----
    @GetMapping("/harvests")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<HarvestRecord> harvests() { return harvests.list(); }

    @PostMapping("/harvests")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public HarvestRecord createHarvest(@Valid @RequestBody HarvestRequest req) { return harvests.create(req); }

    @PutMapping("/harvests/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public HarvestRecord updateHarvest(@PathVariable("id") Long id, @Valid @RequestBody HarvestRequest req) { return harvests.update(id, req); }

    @DeleteMapping("/harvests/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteHarvest(@PathVariable("id") Long id) { harvests.delete(id); }

    @GetMapping("/harvests/report")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Map<String, Object> harvestReport() { return harvests.report(); }

    // ----- Products -----
    @GetMapping("/products/market")
    public List<Product> marketplace() { return market.marketplace(); }

    @GetMapping("/products")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<Product> myProducts() { return market.myProducts(); }

    @PostMapping("/products")
    @PreAuthorize("hasRole('FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public Product createProduct(@Valid @RequestBody ProductRequest req) { return market.createProduct(req); }

    @PutMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Product updateProduct(@PathVariable("id") Long id, @Valid @RequestBody ProductRequest req) { return market.updateProduct(id, req); }

    @DeleteMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable("id") Long id) { market.deleteProduct(id); }

    @GetMapping("/products/{id}")
    public Product product(@PathVariable("id") Long id) { return market.product(id); }

    @PatchMapping("/products/{id}/publish")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Product publish(@PathVariable("id") Long id, @RequestParam("value") boolean value) { return market.publish(id, value); }

    @PatchMapping("/products/{id}/availability")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Product availability(@PathVariable("id") Long id, @Valid @RequestBody AvailabilityRequest req) { return market.updateAvailability(id, req); }

    @PostMapping(value = "/products/{id}/images", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Product addImage(@PathVariable("id") Long id, @RequestParam("file") org.springframework.web.multipart.MultipartFile file) { return market.addImage(id, file); }

    @DeleteMapping("/products/{id}/images/{name:[a-f0-9-]+\\.(?:jpg|png|webp)}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Product removeImage(@PathVariable("id") Long id, @PathVariable("name") String name) { return market.removeImage(id, name); }

    /** Public product photo (used directly in <img> tags, no token needed). */
    @GetMapping("/products/images/{name:[a-f0-9-]+\\.(?:jpg|png|webp)}")
    public org.springframework.http.ResponseEntity<org.springframework.core.io.Resource> image(@PathVariable("name") String name) {
        var type = name.endsWith(".png") ? org.springframework.http.MediaType.IMAGE_PNG
                : name.endsWith(".webp") ? org.springframework.http.MediaType.parseMediaType("image/webp") : org.springframework.http.MediaType.IMAGE_JPEG;
        return org.springframework.http.ResponseEntity.ok().contentType(type)
                .header(org.springframework.http.HttpHeaders.CACHE_CONTROL, "public, max-age=86400").body(market.image(name));
    }

    /** Admin moderation of listings. */
    @PatchMapping("/products/{id}/active")
    @PreAuthorize("hasRole('ADMIN')")
    public Product setActive(@PathVariable("id") Long id, @RequestParam("value") boolean value) { return market.setActive(id, value); }

    // ----- Orders (cart checkout, workflow, payments) -----
    @GetMapping("/orders")
    public List<MarketOrder> orders() { return market.orders(); }

    @GetMapping("/orders/{id}")
    public MarketOrder order(@PathVariable("id") Long id) { return market.order(id); }

    @PostMapping("/orders/checkout")
    @PreAuthorize("hasRole('BUYER')")
    @ResponseStatus(HttpStatus.CREATED)
    public List<MarketOrder> checkout(@Valid @RequestBody CheckoutRequest req) { return market.checkout(req); }

    @PatchMapping("/orders/{id}/status")
    public MarketOrder status(@PathVariable("id") Long id, @Valid @RequestBody OrderStatusRequest req) { return market.changeStatus(id, req); }

    /** SIMULATED online payment of an accepted order (no real gateway yet). */
    @PostMapping("/orders/{id}/pay")
    @PreAuthorize("hasRole('BUYER')")
    public Map<String, Object> pay(@PathVariable("id") Long id, @Valid @RequestBody PayRequest req) { return market.pay(id, req); }

    @GetMapping("/orders/{id}/payments")
    public List<Payment> orderPayments(@PathVariable("id") Long id) { return market.orderPayments(id); }

    // ----- Sales -----
    @GetMapping("/sales")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<Sale> sales() { return market.sales(); }

    @PostMapping("/sales")
    @PreAuthorize("hasRole('FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public Sale recordSale(@Valid @RequestBody SaleRequest req) { return market.recordSale(req); }

    @DeleteMapping("/sales/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSale(@PathVariable("id") Long id) { market.deleteSale(id); }
}
