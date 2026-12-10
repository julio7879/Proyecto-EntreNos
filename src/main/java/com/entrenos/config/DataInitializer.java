package com.entrenos.config;

import com.entrenos.model.*;
import com.entrenos.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DataInitializer implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final PsychologistProfileRepository psychologistRepo;
    private final ForumRepository forumRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(CategoryRepository categoryRepository,
                           UserRepository userRepository,
                           PsychologistProfileRepository psychologistRepo,
                           ForumRepository forumRepository,
                           PasswordEncoder passwordEncoder) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.psychologistRepo = psychologistRepo;
        this.forumRepository = forumRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (categoryRepository.count() > 0) {
            System.out.println(">>> EntreNos: datos ya existen, se omite seed.");
            return;
        }

        // 5 categorías
        Category cat1 = categoryRepository.save(new Category("prevencion-suicidio", "Prevención del suicidio",
                "Espacio seguro para hablar de ideación suicida y buscar apoyo.", "#5B7C8D", true));
        Category cat2 = categoryRepository.save(new Category("depresion", "Depresión",
                "Comparte y encuentra comprensión sobre la depresión.", "#6B8E9F", false));
        Category cat3 = categoryRepository.save(new Category("adicciones", "Adicciones",
                "Apoyo mutuo en procesos de recuperación.", "#7A9E8E", false));
        Category cat4 = categoryRepository.save(new Category("historias-anonimas", "Historias anónimas",
                "Cuenta tu historia sin miedo a ser juzgado.", "#8B7B9E", false));
        Category cat5 = categoryRepository.save(new Category("motivacion", "Motivación",
                "Mensajes de esperanza y motivación diaria.", "#9E8B7A", false));

        // Admin
        User admin = new User("admin", passwordEncoder.encode("admin123"), Role.ADMIN);
        userRepository.save(admin);

        // Usuario anónimo de prueba
        User anon = new User("BrisaSerena42", passwordEncoder.encode("password123"), Role.ANONYMOUS);
        userRepository.save(anon);

        // Psicólogo verificado de prueba
        User psychUser = new User("DrLuna", passwordEncoder.encode("password123"), Role.PSYCHOLOGIST);
        psychUser = userRepository.save(psychUser);

        PsychologistProfile profile = new PsychologistProfile();
        profile.setUserId(psychUser.getId());          // solo el ID
        profile.setFullName("Dra. Camila Luna");
        profile.setLicenseNumber("PSI-2024-8841");
        profile.setCity("Cúcuta");
        profile.setSpecialty("Psicología Clínica");
        profile.setContactInfo("consultas@ejemplo.com");
        profile.setPhotoUrl("https://via.placeholder.com/150");
        profile.setVerificationStatus(VerificationStatus.VERIFIED);
        psychologistRepo.save(profile);

        // Foros de ejemplo
        Forum f1 = new Forum();
        f1.setCategory(cat2);
        f1.setCreator(psychUser);
        f1.setTitle("Acompañamiento en episodios depresivos");
        f1.setDescription("Foro verificado para compartir herramientas y apoyo.");
        f1.setVerifiedForum(true);
        forumRepository.save(f1);

        Forum f2 = new Forum();
        f2.setCategory(cat4);
        f2.setCreator(anon);
        f2.setTitle("Mi historia de hoy");
        f2.setDescription("Espacio libre para contar lo que sientes.");
        f2.setVerifiedForum(false);
        forumRepository.save(f2);

        System.out.println(">>> EntreNos: datos semilla cargados correctamente.");
        System.out.println("    Usuarios: admin/admin123 | BrisaSerena42/password123 | DrLuna/password123");
    }
}
