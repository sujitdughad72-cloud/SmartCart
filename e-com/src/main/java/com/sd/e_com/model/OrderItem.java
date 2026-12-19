package com.sd.e_com.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

@Entity
@Data
public class OrderItem {
    @ManyToOne
@JoinColumn(name = "user_id")
@JsonIgnore
private Users user;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne
    private Orders order;

    private int productId;
    private String productName;
    private BigDecimal price;
    private int quantity;
}