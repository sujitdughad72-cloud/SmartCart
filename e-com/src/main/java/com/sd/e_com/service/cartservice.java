package com.sd.e_com.service;

import com.sd.e_com.model.cartitem;
import com.sd.e_com.model.Product;
import com.sd.e_com.model.Users;
import com.sd.e_com.reposatory.ProductRepo;
import com.sd.e_com.reposatory.cartrepository;
import com.sd.e_com.reposatory.UserRepo;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class cartservice {

    @Autowired
    private cartrepository cartrepository;

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private UserRepo userRepo;

    // GET LOGGED-IN USER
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

    // GET CART
    public List<cartitem> getCart() {

        Users user = getCurrentUser();

        return cartrepository.findByUser_Id(user.getId());
    }

    // ADD TO CART
    public cartitem addToCart(int productId, int quantity) {

        validateQuantity(quantity);

        Users user = getCurrentUser();

        Product product = productRepo.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"));

        if (product.getPrice() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Price unavailable");
        }

        cartitem item = new cartitem();

        item.setProductId(productId);
        item.setProductName(product.getName());
        item.setPrice(product.getPrice().doubleValue());
        item.setQuantity(quantity);

        item.setUser(user);

        return cartrepository.save(item);
    }

    // REMOVE FROM CART
    public void removeFromCart(int id) {

        Users user = getCurrentUser();

        cartitem item = cartrepository
                .findByIdAndUser_Id(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart item not found"));

        cartrepository.delete(item);
    }

    // UPDATE QUANTITY
    public cartitem updateQuantity(int id, int quantity) {

        validateQuantity(quantity);

        Users user = getCurrentUser();

        cartitem item = cartrepository
                .findByIdAndUser_Id(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart item not found"));

        item.setQuantity(quantity);

        return cartrepository.save(item);
    }

    // CLEAR CART
    public void clearCart() {

        Users user = getCurrentUser();

        cartrepository.deleteByUser_Id(user.getId());
    }

    // VALIDATE QUANTITY
    private void validateQuantity(int quantity) {

        if (quantity < 1) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quantity must be at least 1");
        }
    }
}