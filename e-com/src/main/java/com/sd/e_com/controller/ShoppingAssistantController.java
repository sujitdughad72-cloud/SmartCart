package com.sd.e_com.controller;

import com.sd.e_com.service.ShoppingAssistantService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.Authentication;

@RestController
@RequestMapping("/api/ai")
public class ShoppingAssistantController {
    @Autowired
    ShoppingAssistantService shoppingAssistantService;

    @GetMapping("/chat")
    public String chat(@RequestParam String message,
                       @RequestParam String conversationId,
                       Authentication authentication)
    {
        return shoppingAssistantService.aiservices(
                message, authentication.getName() + ":" + conversationId);
    }

}
