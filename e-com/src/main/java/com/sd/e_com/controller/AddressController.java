package com.sd.e_com.controller;

import com.sd.e_com.model.Address;
import com.sd.e_com.service.AddressService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/address")
public class AddressController {

    @Autowired
    private AddressService addressService;

    // ADD ADDRESS
    @PostMapping("/add")
    public Address add(@RequestBody Address address) {
        return addressService.addAddress(address);
    }

    // GET ALL ADDRESSES
    @GetMapping
    public List<Address> get() {
       return addressService.getAllAddresses();
    }

    // UPDATE ADDRESS
    @PutMapping("/update/{id}")
    public Address update(@PathVariable int id,
                          @RequestBody Address address) {
        return addressService.updateAddress(id, address);
    }

    // DELETE ADDRESS
    @DeleteMapping("/delete/{id}")
    public void delete(@PathVariable int id) {
        addressService.deleteAddress(id);
    }
}