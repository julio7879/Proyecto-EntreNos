package com.entrenos;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class EntreNosApplication {

    public static void main(String[] args) {
        SpringApplication.run(EntreNosApplication.class, args);
        System.out.println("\n========================================");
        System.out.println("  EntreNos MVP corriendo en puerto 8081");
        System.out.println("  http://localhost:8081");
        System.out.println("  H2 Console: http://localhost:8081/h2-console");
        System.out.println("========================================\n");
    }
}
