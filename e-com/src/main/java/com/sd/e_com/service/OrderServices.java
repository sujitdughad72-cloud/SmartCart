package com.sd.e_com.service;

import com.sd.e_com.model.*;
import com.sd.e_com.reposatory.*;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class OrderServices {

    @Autowired
    private OrderRepo orderRepo;

    @Autowired
    private OrderItemRepo orderItemRepo;

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private cartservice cartService;

    @Autowired
    private UserRepo userRepo;

    // GET AUTHENTICATION
    private Authentication getAuthentication() {

        Authentication auth = SecurityContextHolder
                .getContext().getAuthentication();

        if (auth == null || !auth.isAuthenticated()
                || auth instanceof AnonymousAuthenticationToken) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Login required");
        }

        return auth;
    }

    // GET CURRENT USER
    private Users getCurrentUser() {

        String username = getAuthentication().getName();

        return userRepo.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "User not found"));
    }

    // CHECK ADMIN ROLE
    private boolean isAdmin() {

        return getAuthentication().getAuthorities()
                .stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }

    // CHECK CUSTOMER ROLE
    private void requireCustomer() {

        boolean customer = getAuthentication().getAuthorities()
                .stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_CUSTOMER"));

        if (!customer) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Customer access required");
        }
    }

    // PLACE ORDER
    public Orders placeOrder(String deliveryAddress) {

        requireCustomer();

        Users user = getCurrentUser();

        List<cartitem> cartItems = cartService.getCart();

        if (cartItems.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Cart is empty");
        }

        if (deliveryAddress == null || deliveryAddress.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Address is required");
        }

        Orders order = new Orders();

        order.setUser(user);
        order.setDeliveryAddress(deliveryAddress);
        order.setOrderDate(LocalDateTime.now());
        order.setPaymentMethod("COD");
        order.setOrderStatus("PLACED");
        order.setTotalAmount(BigDecimal.ZERO);

        orderRepo.save(order);

        BigDecimal total = BigDecimal.ZERO;

        for (cartitem item : cartItems) {

            Product product = productRepo
                    .findById(item.getProductId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Product not found"));

            int quantity = item.getQuantity();

            if (quantity <= 0
                    || !product.isProductAvailable()
                    || product.getStockQuantity() < quantity
                    || product.getPrice() == null) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Product unavailable or insufficient stock");
            }

            OrderItem orderItem = new OrderItem();

            orderItem.setOrder(order);
            orderItem.setProductId(product.getId());
            orderItem.setProductName(product.getName());
            orderItem.setPrice(product.getPrice());
            orderItem.setQuantity(quantity);

            orderItemRepo.save(orderItem);

            total = total.add(
                    product.getPrice()
                            .multiply(BigDecimal.valueOf(quantity))
            );

            product.setStockQuantity(
                    product.getStockQuantity() - quantity
            );

            productRepo.save(product);
        }

        order.setTotalAmount(total);

        cartService.clearCart();

        return orderRepo.save(order);
    }

    // GET ALL ORDERS
    public List<Orders> getAllOrders() {

        if (isAdmin()) {
            return orderRepo.findAll();
        }

        requireCustomer();

        Users user = getCurrentUser();

        return orderRepo.findByUser_Id(user.getId());
    }

    // GET ORDER BY ID
    public Orders getOrderById(int id) {

        if (isAdmin()) {
            return orderRepo.findById(id)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Order not found"));
        }

        requireCustomer();

        Users user = getCurrentUser();

        return orderRepo.findByIdAndUser_Id(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));
    }

    // GET ORDER ITEMS
    public List<OrderItem> getOrderItems(int id) {

        // Check owner or admin access
        getOrderById(id);

        return orderItemRepo.findByOrder_Id(id);
    }

    // CANCEL ORDER
    public Orders cancelOrder(int id) {

        requireCustomer();

        Users user = getCurrentUser();

        Orders order = orderRepo
                .findByIdAndUser_Id(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        if (!"PLACED".equals(order.getOrderStatus())
                && !"CONFIRMED".equals(order.getOrderStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Order cannot be cancelled");
        }

        List<OrderItem> items = orderItemRepo.findByOrder_Id(id);

        for (OrderItem item : items) {

            Product product = productRepo
                    .findById(item.getProductId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Product not found"));

            product.setStockQuantity(
                    product.getStockQuantity() + item.getQuantity()
            );

            productRepo.save(product);
        }

        order.setOrderStatus("CANCELLED");

        return orderRepo.save(order);
    }

    // DELETE ORDER - ADMIN ONLY
    public void deleteOrder(int id) {

        if (!isAdmin()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Admin access required");
        }

        Orders order = orderRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        if (!"CANCELLED".equals(order.getOrderStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only cancelled orders can be deleted");
        }

        orderItemRepo.deleteAll(
                orderItemRepo.findByOrder_Id(id)
        );

        orderRepo.delete(order);
    }
}