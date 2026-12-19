package com.sd.e_com.service;

import com.sd.e_com.model.Product;
import com.sd.e_com.reposatory.ProductRepo;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.google.genai.GoogleGenAiChatModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@Service
public class ProductService {

    private final ChatClient chatClient;

    public ProductService(GoogleGenAiChatModel chatModel) {
        this.chatClient = ChatClient.create(chatModel);
    }

    @Autowired
    private ProductRepo productRepo;

    // GET ALL PRODUCTS
    public List<Product> getAllProducts() {
        return productRepo.findAll();
    }

    // GET PRODUCT BY ID
    public Product getProductById(int id) {
        return productRepo.findById(id)
                .orElse(new Product(-1));
    }

    // ADD PRODUCT
    public Product addProduct(Product product, MultipartFile image)
            throws IOException {

        product.setImageName(image.getOriginalFilename());
        product.setImageType(image.getContentType());
        product.setImageData(image.getBytes());

        return productRepo.save(product);
    }

    // DELETE PRODUCT
    public void deleteservices(int id) {
        productRepo.deleteById(id);
    }

    // UPDATE PRODUCT
    public Product updateservices(int id, Product product,
                                  MultipartFile imageFile)
            throws IOException {

        Product p = productRepo.findById(id).orElseThrow();

        p.setName(product.getName());
        p.setDescription(product.getDescription());
        p.setBrand(product.getBrand());
        p.setPrice(product.getPrice());
        p.setCategory(product.getCategory());
        p.setReleaseDate(product.getReleaseDate());
        p.setProductAvailable(product.isProductAvailable());
        p.setStockQuantity(product.getStockQuantity());

        // UPDATE IMAGE
        if (imageFile != null && !imageFile.isEmpty()) {

            p.setImageName(imageFile.getOriginalFilename());
            p.setImageType(imageFile.getContentType());
            p.setImageData(imageFile.getBytes());
        }

        return productRepo.save(p);
    }

    // AI PRODUCT DESCRIPTION GENERATOR
    public String generatedesciption(String name, String category) {

        String message = """
                You are a professional e-commerce product description
                writer for the SmartCart shopping platform.

                Product Name: {name}
                Product Category: {category}

                Write a description specifically for the given product.

                Rules:
                - Use simple and attractive English.
                - Focus on product benefits and usage.
                - Do not invent specifications.
                - Maximum 250 characters.
                - Return only the product description.
                """;

        PromptTemplate template = new PromptTemplate(message);

        Prompt prompt = template.create(Map.of(
                "name", name,
                "category", category
        ));

        return chatClient
                .prompt(prompt)
                .call()
                .content();
    }
}