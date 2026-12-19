package com.sd.e_com.service;

import com.sd.e_com.model.Address;
import com.sd.e_com.model.Users;
import com.sd.e_com.reposatory.AddressRepo;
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
public class AddressService {

    @Autowired
    private AddressRepo addressRepo;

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

    // ADD ADDRESS
    public Address addAddress(Address address) {

        Users user = getCurrentUser();

        Address newAddress = new Address();

        copyAddressFields(address, newAddress);

        newAddress.setUser(user);

        return addressRepo.save(newAddress);
    }

    // GET ALL OWN ADDRESSES
    public List<Address> getAllAddresses() {

        Users user = getCurrentUser();

        return addressRepo.findByUser_Id(user.getId());
    }

    // GET ADDRESS BY ID
    public Address getAddressById(int id) {

        Users user = getCurrentUser();

        return addressRepo
                .findByIdAndUser_Id(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Address not found"));
    }

    // UPDATE ADDRESS
    public Address updateAddress(int id, Address address) {

        Address existing = getAddressById(id);

        copyAddressFields(address, existing);

        return addressRepo.save(existing);
    }

    // DELETE ADDRESS
    public void deleteAddress(int id) {

        Address address = getAddressById(id);

        addressRepo.delete(address);
    }

    // COPY ALLOWED ADDRESS FIELDS
    private void copyAddressFields(Address source, Address target) {

        target.setFullName(source.getFullName());
        target.setPhoneNumber(source.getPhoneNumber());
        target.setHouseNumber(source.getHouseNumber());
        target.setStreet(source.getStreet());
        target.setLandmark(source.getLandmark());
        target.setCity(source.getCity());
        target.setState(source.getState());
        target.setPincode(source.getPincode());
        target.setAddressType(source.getAddressType());
    }
}