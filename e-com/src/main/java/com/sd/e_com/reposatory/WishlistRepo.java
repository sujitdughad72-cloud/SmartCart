package com.sd.e_com.reposatory;

import com.sd.e_com.model.Wishlist;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WishlistRepo extends JpaRepository<Wishlist, Integer> {

    List<Wishlist> findByUser_Id(int userId);

    Optional<Wishlist> findByIdAndUser_Id(int id, int userId);

    void deleteByUser_Id(int userId);
}