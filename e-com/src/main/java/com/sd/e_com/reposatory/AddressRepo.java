package com.sd.e_com.reposatory;

import com.sd.e_com.model.Address;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AddressRepo extends JpaRepository<Address, Integer> {

    List<Address> findByUser_Id(int userId);

    Optional<Address> findByIdAndUser_Id(int id, int userId);
}