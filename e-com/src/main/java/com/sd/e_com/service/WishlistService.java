package com.sd.e_com.service;

import com.sd.e_com.model.Product;
import com.sd.e_com.model.Wishlist;
import com.sd.e_com.model.Users;
import com.sd.e_com.reposatory.WishlistRepo;
import com.sd.e_com.reposatory.ProductRepo;
import com.sd.e_com.reposatory.UserRepo;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class WishlistService {

    @Autowired
    private WishlistRepo wishlistRepo;

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private UserRepo userRepo;

    // GET CURRENT USER
    private Users getCurrentUser() {

        Authentication auth = SecurityContextHolder
                .getContext().getAuthentication();

        if (auth == null || !auth.isAuthenticated()
                || auth instanceof AnonymousAuthenticationToken) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Login required");
        }

        return userRepo.findByUsername(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "User not found"));
    }

    // GET WISHLIST
    public List<Wishlist> getWishlist() {

        Users user = getCurrentUser();

        return wishlistRepo.findByUser_Id(user.getId());
    }

    // ADD TO WISHLIST
    public Wishlist addToWishlist(int productId) {

        Users user = getCurrentUser();

        Product product = productRepo.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"));

        Wishlist item = new Wishlist();

        item.setProduct(product);
        item.setUser(user);

        return wishlistRepo.save(item);
    }

    // REMOVE FROM WISHLIST
    public void removeFromWishlist(int id) {

        Users user = getCurrentUser();

        Wishlist item = wishlistRepo
                .findByIdAndUser_Id(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Wishlist item not found"));

        wishlistRepo.delete(item);
    }

    // CLEAR WISHLIST
    public void clearWishlist() {

        Users user = getCurrentUser();

        wishlistRepo.deleteByUser_Id(user.getId());
    }
}