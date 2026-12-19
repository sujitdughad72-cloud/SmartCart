package com.sd.e_com.service;

import com.sd.e_com.model.Product;
import com.sd.e_com.reposatory.ProductRepo;
import com.sd.e_com.reposatory.OrderRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private OrderRepo orderRepo;

    public Map<String, Long> getDashboard() {

        List<Product> products = productRepo.findAll();

        return Map.of(

                "totalProducts", productRepo.count(),

                "totalOrders", orderRepo.count(),

                "availableProducts", products.stream()
                        .filter(p -> p.isProductAvailable())
                        .count(),

                "outOfStock", products.stream()
                        .filter(p -> p.getStockQuantity() == 0)
                        .count(),

                "lowStock", products.stream()
                        .filter(p -> p.getStockQuantity() > 0
                                && p.getStockQuantity() <= 5)
                        .count()
        );
    }
}