package com.sd.e_com.controller;

import com.sd.e_com.model.cartitem;

import com.sd.e_com.service.cartservice;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cart")
public class cartcontroller {

    @Autowired
    private cartservice cartservice;


    // ADD TO CART
    @PostMapping("/add/{productId}")
    public ResponseEntity<cartitem> addToCart(
            @PathVariable int productId,
            @RequestParam int quantity) {

        return ResponseEntity.status(HttpStatus.CREATED).body(cartservice.addToCart(productId, quantity));
    }


    // GET CART
    @GetMapping
    public List<cartitem> getCart() {
        return cartservice.getCart();
    }


    // REMOVE FROM CART
    @DeleteMapping("/remove/{id}")
    public ResponseEntity<Void> removeFromCart(@PathVariable int id) {
        cartservice.removeFromCart(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}")
    public cartitem updateQuantity(@PathVariable int id, @RequestParam int quantity) {
        return cartservice.updateQuantity(id, quantity);
    }

    @DeleteMapping("/delete")
    public ResponseEntity<Void> clearCart() {
        cartservice.clearCart();
        return ResponseEntity.noContent().build();
    }

}