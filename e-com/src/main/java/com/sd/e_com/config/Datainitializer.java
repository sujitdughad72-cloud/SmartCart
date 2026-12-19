package com.sd.e_com.config;

import com.sd.e_com.model.Product;
import com.sd.e_com.reposatory.ProductRepo;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.ai.document.Document;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
@Component
public class Datainitializer
{
    @Autowired
    private VectorStore vectorStore;
    @Autowired
    private ProductRepo productRepo;
    public void initdata()
    {
        List<Product>products=productRepo.findAll();
        List<Document> documents = new ArrayList<>();
        for(Product p:products)
        {
            String text= p.getName() + " " +
                    p.getDescription() + " " +
                    p.getBrand() + " " +
                    p.getCategory();

            Document document = new Document(
                    text, Map.of("productId", p.getId()));

            documents.add(document);
        }

        if (!documents.isEmpty()) {
            vectorStore.add(documents);
        }

        System.out.println("Products loaded: " + documents.size());


    }
}






