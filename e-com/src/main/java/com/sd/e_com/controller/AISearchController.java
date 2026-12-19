package com.sd.e_com.controller;

import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import java.util.List;
import com.sd.e_com.config.Datainitializer;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api/ai")
public class AISearchController {
    @Autowired
    private VectorStore vectorStore;

    @Autowired
    private Datainitializer datainitializer;

    @PostMapping("/index")
    public String indexProducts()
    {
        datainitializer.initdata();

        return "Products loaded successfully";
    }
    @GetMapping("/search")
    public List<Document> search (@RequestParam String  query)
    {    return vectorStore.similaritySearch(
            SearchRequest.builder()
                    .query(query)
                    .topK(5)
                    .similarityThreshold(0.58)
                    .build()
    );

    }

}