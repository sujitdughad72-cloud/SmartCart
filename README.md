SmartCart — AI-Powered E-Commerce Platform
SmartCart is a full-stack e-commerce learning project that combines an online shopping experience with AI-powered search, product recommendations and conversational assistance. It is built using Java, Spring Boot, Spring AI, React and PostgreSQL with pgvector.
Features
Shopping and product management
- Product catalog with category filtering, product details and images
- Shopping cart with quantity management
- User-specific wishlist and saved delivery addresses
- Checkout with Cash on Delivery (COD)
- Order history, status tracking and cancellation
- Admin dashboard for product management, inventory and orders
AI-powered features
- Semantic product search: Finds relevant products based on meaning rather than exact keyword matches.
- Product recommendations: Uses vector similarity to suggest related products.
- AI shopping assistant: Answers shopping questions using retrieved product information.
- AI description generator: Generates product descriptions from product names and categories using Google Gemini.
Authentication and authorization
- User registration and username/password login
- BCrypt password hashing
- JWT-based API authentication
- Google OAuth 2.0 / OpenID Connect login
- Role-based authorization for customers and administrators
- User-specific cart, wishlist, addresses and orders
Technology Stack
Layer	Technologies
Frontend	React, JavaScript, Vite
Backend	Java, Spring Boot, Spring MVC, REST APIs
Persistence	Spring Data JPA, Hibernate, PostgreSQL
Artificial intelligence	Spring AI, Google Gemini, text embeddings, retrieval-augmented generation (RAG)
Vector storage	pgvector
Security	Spring Security, JWT, BCrypt, Google OAuth2
Development tools	Docker, Maven, Git, IntelliJ IDEA, VS Code
Architecture
```mermaid
flowchart TD
    U[Customer or Administrator] --> R[React frontend :5173]
    R --> S[Spring Boot REST API :8081]
    S --> A[Spring Security and JWT]
    A --> B[Business services]
    S <-->|OAuth2 login| G[Google Identity]
    B --> P[(PostgreSQL ecom :5432)]
    B --> AI[Spring AI]
    AI <-->|Chat and embeddings| M[Google Gemini]
    AI --> V[(pgvector ecom_vectors :5435)]
```
How AI search works
1. Product information is converted into text.
2. The embedding model converts product text into numerical vectors.
3. The vectors are stored in pgvector along with product IDs.
4. A search query is embedded and compared with stored vectors.
5. Relevant product IDs are used to retrieve current product details from PostgreSQL.
For the shopping assistant, retrieved product information is supplied to the chat model as context.
Project Structure

SmartCart/
├── e-com/                  # Spring Boot backend
│   ├── src/main/
│   │   ├── java/com/sd/e_com/
│   │   │   ├── controller/
│   │   │   ├── service/
│   │   │   ├── reposatory/
│   │   │   ├── model/
│   │   │   ├── config/
│   │   │   └── securityconfig/
│   │   └── resources/
│   ├── pom.xml
│   └── mvnw.cmd
├── ecommerce-frontend/     # React application
├── .gitignore
└── README.md
Local Setup
Prerequisites
- JDK compatible with the backend Maven configuration
- Maven or the Maven Wrapper
- Node.js and npm
- PostgreSQL
- Docker Desktop (for pgvector)
- A Gemini API key
- Google OAuth2 web application credentials (for Google login)
1. Clone the repository
git clone https://github.com/sujitdughad72-cloud/SmartCart.git
cd SmartCart
2. Configure the databases
Create the main PostgreSQL database:
CREATE DATABASE ecom;
The development configuration uses two PostgreSQL instances:
Database	Host port	Purpose
ecom	5432	Products, users, shopping carts and orders
ecom_vectors	5435	Product embeddings
If using an existing pgvector container, reuse its database and volume. For a fresh installation, use a pgvector-enabled PostgreSQL Docker image and publish port 5435. Set a unique database password and create the database named ecom_vectors. Connect to that database and enable the extension:
CREATE EXTENSION IF NOT EXISTS vector;
The application uses product_vectors as its vector table. The table and embeddings depend on the configured vector store initialization and embedding model. Re-index products if using a new empty database; do not delete existing data unnecessarily.
3. Configure the backend
Keep real credentials in environment variables or a private local configuration file. Example database and AI configuration for application.properties:
server.port=8081

spring.datasource.url=jdbc:postgresql://localhost:5432/ecom
spring.datasource.username=postgres
spring.datasource.password=${DB_PASSWORD}

vector.datasource.url=jdbc:postgresql://localhost:5435/ecom_vectors
vector.datasource.username=postgres
vector.datasource.password=${VECTOR_DB_PASSWORD}

spring.ai.google.genai.api-key=${GEMINI_API_KEY}

spring.security.oauth2.client.registration.google.client-id=${GOOGLE_CLIENT_ID}
spring.security.oauth2.client.registration.google.client-secret=${GOOGLE_CLIENT_SECRET}
spring.security.oauth2.client.registration.google.scope=openid,profile,email
spring.security.oauth2.client.registration.google.redirect-uri=http://localhost:8081/login/oauth2/code/google
Keep the project's existing compatible model, embedding dimensions, schema and JWT configuration. This example supplements the existing properties rather than replacing them.

Set the required variables in your IDE run configuration or shell before starting the backend:
Variable	Purpose
DB_PASSWORD	Main PostgreSQL database password
VECTOR_DB_PASSWORD	pgvector database password
GEMINI_API_KEY	Gemini API access
GOOGLE_CLIENT_ID	Google OAuth2 client identifier
GOOGLE_CLIENT_SECRET	Google OAuth2 client secret
Register http://localhost:8081/login/oauth2/code/google as an authorized redirect URI in Google Cloud Console. Keep frontend and backend origins consistent with the Spring Security CORS configuration.
4. Start the backend
From the repository root, in Windows PowerShell:
cd e-com
.\mvnw.cmd spring-boot:run
Alternatively, open the backend in IntelliJ IDEA and run EComApplication.

Backend: http://localhost:8081
5. Start the frontend
Open a separate terminal from the repository root:
cd ecommerce-frontend
npm install
npm run dev
Set the frontend API base URL if the frontend configuration uses this variable:
VITE_API_BASE_URL=http://localhost:8081
Frontend: http://localhost:5173
Security and Development Notes
- Never commit API keys, passwords, OAuth client secrets, JWT signing keys or private environment files.
- Register new customers with the customer role; administrator privileges must be assigned by an authorized administrator.
- Keep the API authorization rules and ownership checks on the server. Frontend route guards alone do not provide security.
- Google Login and local username/password accounts have separate identities unless explicitly and securely linked.
- Keep JWTs out of redirect URLs, logs and screenshots.
- This is a learning project intended for local development. Before a production release, complete end-to-end security testing, use HTTPS and persistent secret management, and review stock concurrency, order idempotency and embedding synchronization.
API Overview
Example routes from the project:
Method	Endpoint	Description
GET	/api/products	Browse products
GET	/api/product/{id}	View a product
GET	/api/product/{id}/image	View product image
POST	/api/auth/register	Register a customer
POST	/api/auth/login	Authenticate and obtain JWT
GET	/oauth2/authorization/google	Start Google login
GET	/api/cart	View personal cart
POST	/api/cart/add/{productId}?quantity=1	Add product to cart
PUT	/api/cart/{id}?quantity=2	Update cart quantity
DELETE	/api/cart/remove/{id}	Remove cart item
DELETE	/api/cart/delete	Clear personal cart
POST	/api/description	Generate product description
Refer to the current controller mappings for the complete API, including admin, wishlist, address, orders and AI endpoints. Protected endpoints require appropriate authentication and authorization.
Learning Outcomes
Through this project, I gained hands-on experience with:
- Building REST APIs and integrating a React frontend
- Relational data modeling, database queries and transactions
- Spring Security, JWT and OAuth2 authentication
- Semantic search, embeddings, vector databases and RAG
- Integrating Generative AI with an existing business application
- Docker-based local database development
Author
Sujit Dughad

GitHub: sujitdughad72-cloud
Built as a hands-on Java full-stack and Generative AI learning project.
