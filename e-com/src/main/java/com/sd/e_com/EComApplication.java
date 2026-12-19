package com.sd.e_com;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
public class EComApplication {

	public static void main(String[] args) {

		TimeZone.setDefault(
				TimeZone.getTimeZone("Asia/Kolkata"));

		SpringApplication.run(EComApplication.class, args);
		System.out.print("sujit");
	}

}
