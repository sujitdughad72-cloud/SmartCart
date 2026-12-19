package com.sd.e_com.service;

import com.sd.e_com.model.Product;
import com.sd.e_com.reposatory.ProductRepo;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class RecommendationServices {

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private VectorStore vectorStore;

    public List<Product> recommendProducts(int id)
    {
        Product p = productRepo.findById(id).orElse(null);

        List<Product> products = new ArrayList<>();

        if (p == null)
            return products;

        String text = p.getName() + " " +
                p.getDescription() + " " +
                p.getBrand() + " " +
                p.getCategory();

        List<Document> documents =
                vectorStore.similaritySearch(text);

        for (Document d : documents)
        {
            int pid = Integer.parseInt(
                    d.getMetadata().get("productId").toString());

            if (pid != id)
            {
                Product item = productRepo.findById(pid).orElse(null);

                if (item != null)
                    products.add(item);
            }
        }

        return products;
    }
}