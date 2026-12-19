package com.sd.e_com.controller;

import com.sd.e_com.model.Product;
import com.sd.e_com.service.RecommendationServices;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ai")
public class RecommendationController {
    @Autowired
    private RecommendationServices recommendationServices;
    @GetMapping("/recommend/{id}")
    public List<Product>getrecommentation(@PathVariable int id)
    {
        return recommendationServices.recommendProducts(id);

    }

}
