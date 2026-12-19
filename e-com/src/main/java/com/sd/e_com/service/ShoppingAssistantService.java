package com.sd.e_com.service;
import com.sd.e_com.model.Product;
import com.sd.e_com.reposatory.ProductRepo;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.document.Document;
import org.springframework.ai.google.genai.GoogleGenAiChatModel;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class ShoppingAssistantService {
    @Autowired
    private VectorStore vectorStore;

    @Autowired
    private ProductRepo productRepo;
    private final ChatClient chatClient;


    public ShoppingAssistantService(ChatClient.Builder builder)
    {
        ChatMemory memory = MessageWindowChatMemory.builder().build();

        chatClient = builder
                .defaultAdvisors(
                        MessageChatMemoryAdvisor.builder(memory).build())
                .build();
    }

    public String aiservices(String message, String conversationId)
    {
        String productData = getProductData(message);

        String template = """
            You are an AI Shopping Assistant.

            Product Information: {products}

            Customer Question: {question}

            Answer using only the provided products.
            """;

        PromptTemplate pt = new PromptTemplate(template);

        Prompt prompt = pt.create(Map.of(
                "products", productData,
                "question", message));

        return chatClient.prompt(prompt)
                .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                .call()
                .content();
    }
    public String getProductData(String message)
    {
        List<Document> documents =
                vectorStore.similaritySearch(message);

        String productData = "";

        for (Document d : documents)
        {
            int id = Integer.parseInt(
                    d.getMetadata().get("productId").toString());

            Product p = productRepo.findById(id).orElse(null);

            if (p != null)
            {
                productData += "Name: " + p.getName() +
                        ", Brand: " + p.getBrand() +
                        ", Price: " + p.getPrice() +
                        ", Description: " + p.getDescription() +
                        ", Available: " + p.isProductAvailable() +
                        ", Stock: " + p.getStockQuantity() + "\n";
            }
        }

        return productData;
    }

}
