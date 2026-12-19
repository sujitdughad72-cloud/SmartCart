package com.sd.e_com.controller;

import com.sd.e_com.model.Orders;
import com.sd.e_com.service.CheckoutService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/checkout")
public class CheckoutController {

    @Autowired
    private CheckoutService checkoutService;

    @PostMapping("/{addressId}")
    public Orders checkout(@PathVariable int addressId) {

        return checkoutService.checkout(addressId);
    }
}