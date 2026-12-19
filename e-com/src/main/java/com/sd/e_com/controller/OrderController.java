package com.sd.e_com.controller;

import com.sd.e_com.model.OrderItem;
import com.sd.e_com.model.Orders;
import com.sd.e_com.service.OrderServices;
import com.sd.e_com.service.OrderServices;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderServices orderServices;

    @PostMapping("/place")
    public ResponseEntity<Orders> placeOrder(
            @RequestParam String deliveryAddress) {

        Orders order = orderServices.placeOrder(deliveryAddress);

        return ResponseEntity.ok(order);
    }
    @GetMapping
    public ResponseEntity<List<Orders>> getAllOrders() {

        return ResponseEntity.ok(orderServices.getAllOrders());
    }
    @GetMapping("/{id}")
    public ResponseEntity<Orders> getOrderById(@PathVariable int id) {

        return ResponseEntity.ok(orderServices.getOrderById(id));
    }
    @GetMapping("/{id}/items")
    public List<OrderItem> getOrderItems(@PathVariable int id) {
        return orderServices.getOrderItems(id);
    }
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrder(@PathVariable int id) {

        orderServices.deleteOrder(id);

        return ResponseEntity.noContent().build();
    }
    @PutMapping("/{id}/cancel")
    public ResponseEntity<Orders> cancelOrder(@PathVariable int id) {

        return ResponseEntity.ok(orderServices.cancelOrder(id));
    }
}