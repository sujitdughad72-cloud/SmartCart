package com.sd.e_com.reposatory;

import com.sd.e_com.model.Orders;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrderRepo extends JpaRepository<Orders, Integer> {

    List<Orders> findByUser_Id(int userId);

    Optional<Orders> findByIdAndUser_Id(int id, int userId);
}