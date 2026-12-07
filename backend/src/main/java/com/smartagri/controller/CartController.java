package com.smartagri.controller;

import com.smartagri.dto.Requests.CartItem;
import com.smartagri.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CartController {
    private final CartService cart;

    public CartController(CartService cart) { this.cart = cart; }

    @GetMapping("/cart")
    @PreAuthorize("hasRole('BUYER')")
    public List<com.smartagri.model.CartItem> mine() { return cart.mine(); }

    /** Add a product or set its quantity: {productId, quantity}. */
    @PutMapping("/cart/items")
    @PreAuthorize("hasRole('BUYER')")
    public com.smartagri.model.CartItem put(@Valid @RequestBody CartItem req) { return cart.put(req); }

    @DeleteMapping("/cart/items/{productId}")
    @PreAuthorize("hasRole('BUYER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable("productId") Long productId) { cart.remove(productId); }

    @DeleteMapping("/cart")
    @PreAuthorize("hasRole('BUYER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clear() { cart.clear(); }

    /** Farmer: which buyers have the farmer's products in their cart. */
    @GetMapping("/products/cart-interest")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN')")
    public List<Map<String, Object>> interest() { return cart.interest(); }
}
