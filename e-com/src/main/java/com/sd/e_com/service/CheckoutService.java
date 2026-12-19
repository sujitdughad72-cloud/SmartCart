package com.sd.e_com.service;

import com.sd.e_com.model.Address;
import com.sd.e_com.model.Orders;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CheckoutService {

    @Autowired
    private AddressService addressService;

    @Autowired
    private OrderServices orderServices;

    @Transactional
    public Orders checkout(int addressId) {

        // GET ADDRESS WITH OWNERSHIP VALIDATION
        Address address = addressService.getAddressById(addressId);


        // CREATE DELIVERY ADDRESS STRING
        String deliveryAddress =
                address.getFullName() + ", " +
                        address.getPhoneNumber() + ", " +
                        address.getHouseNumber() + ", " +
                        address.getStreet() + ", " +
                        address.getLandmark() + ", " +
                        address.getCity() + ", " +
                        address.getState() + ", " +
                        address.getPincode();

        // PLACE ORDER USING EXISTING SERVICE
        return orderServices.placeOrder(deliveryAddress);
    }
}