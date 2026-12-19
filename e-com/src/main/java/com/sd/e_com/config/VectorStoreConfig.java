package com.sd.e_com.config;

import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.pgvector.PgVectorStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

@Configuration
public class VectorStoreConfig {

    @Value("${vector.datasource.url}")
    private String url;

    @Value("${vector.datasource.username}")
    private String username;

    @Value("${vector.datasource.password}")
    private String password;

    @Bean
    public JdbcTemplate vectorJdbcTemplate()
    {
        DriverManagerDataSource ds =
                new DriverManagerDataSource();

        ds.setUrl(url);
        ds.setUsername(username);
        ds.setPassword(password);

        return new JdbcTemplate(ds);
    }

    @Bean
    public VectorStore vectorStore(
            @Qualifier("vectorJdbcTemplate") JdbcTemplate jdbcTemplate,
            EmbeddingModel embeddingModel)
    {
        return PgVectorStore.builder(jdbcTemplate, embeddingModel)
                .dimensions(3072)
                .indexType(PgVectorStore.PgIndexType.NONE)
                .vectorTableName("product_vectors")
                .initializeSchema(true)
                .build();
    }
}