package com.sd.e_com.reposatory;

import com.sd.e_com.model.cartitem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface cartrepository extends JpaRepository<cartitem, Integer> {
    List<cartitem> findByUser_Id(int userId);

    Optional<cartitem> findByIdAndUser_Id(int id, int userId);

    Optional<cartitem> findByProductIdAndUser_Id(
            int productId, int userId);

    void deleteByUser_Id(int userId);
}