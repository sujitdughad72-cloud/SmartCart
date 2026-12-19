package com.sd.e_com.controller;

import com.sd.e_com.model.Wishlist;
import com.sd.e_com.service.WishlistService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    @Autowired
    private WishlistService wishlistService;

    @PostMapping("/add/{productId}")
    public Wishlist add(@PathVariable int productId) {
       return wishlistService.addToWishlist(productId);
    }

    @GetMapping
    public List<Wishlist> get() {
        return wishlistService.getWishlist();
    }

    @DeleteMapping("/remove/{id}")
    public void remove(@PathVariable int id) {
        wishlistService.removeFromWishlist(id);;
    }

    @DeleteMapping("/delete")
    public void clear() {
        wishlistService.clearWishlist();
    }
}