# SmartCart — Shop Smarter with AI

SmartCart is a React + Vite e-commerce storefront with AI-powered product discovery and shopping assistance.

React + Vite + React Router + Axios + Lucide icons, for the existing Spring Boot backend at `http://localhost:8081`.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build
```

The backend URL defaults to `http://localhost:8081`. Override it with `VITE_API_BASE_URL` in `.env.local`.

### Backend requirements
- Start the Spring Boot backend on port `8081`. CORS allows only the configured `FRONTEND_URL` (defaults to `http://localhost:5173`).
- Configure `DB_PASSWORD`, `VECTOR_DB_PASSWORD`, `GEMINI_API_KEY`, and `GOOGLE_CLIENT_SECRET` in the backend process environment. `CLOUDFLARE_API_TOKEN` is only needed if the existing Cloudflare integration is enabled.
- Set the Google OAuth authorized redirect URI to `http://localhost:8081/login/oauth2/code/google`. Never place the client secret in frontend configuration.
- Product image uploads are limited to **5 MB** (configured in `application.properties`).

## Features
Home with hero, normal and AI-powered natural-language search, category chips, price sort, and in-stock filter; product details with AI recommendations; a floating, authenticated SmartCart AI Assistant with per-user conversations; add-product form with validation and image preview; light/dark mode (saved in `localStorage`); loading skeletons, empty states and fallback images; customer-specific cart and wishlist; address management; checkout with Cash on Delivery, order history and status timeline; admin product, inventory, and order management.

## Authentication

The login and registration pages use `POST /api/auth/login` and `POST /api/auth/register`. Login returns a plain-text JWT; the app keeps it in memory only, fetches the trusted role from `GET /api/auth/me`, and asks the customer to sign in again after a full reload. HTTP 401 responses clear the current session.

Google sign-in starts at `/oauth2/authorization/google`. A verified login is staged in a short-lived backend session and exchanged once at `POST /oauth2/exchange` after fetching a CSRF token from `GET /oauth2/csrf`. The browser sends credentials only for these OAuth session requests.

## Product API (used as provided)

| Purpose | Method | URL |
|---|---|---|
| All products | GET | `/api/products` |
| Product details | GET | `/api/product/{id}` |
| Product image | GET | `/api/product/{productId}/image` |
| Add product | POST | `/api/product` (multipart) |
| AI search | GET | `/api/ai/search?query={query}` |
| AI recommendations | GET | `/api/ai/recommend/{id}` |
| Shopping assistant (authenticated) | GET | `/api/ai/chat?message={message}&conversationId={conversationId}` |

Add product sends `multipart/form-data` with part `product` (JSON Blob, `application/json`) and part `imageFile`. `releaseDate` is converted to `dd-MM-yyyy`.

## Cart API

| Operation | Endpoint |
|---|---|
| Get items | `GET /api/cart` |
| Add | `POST /api/cart/add/{productId}?quantity=n` |
| Update quantity | `PUT /api/cart/{id}?quantity=n` |
| Remove | `DELETE /api/cart/remove/{id}` |
| Clear | `DELETE /api/cart/delete` |

The backend fills cart item name and price from the selected product. The authenticated customer’s cart is reloaded after each change and persists server-side.

## Checkout

The cart's **Proceed to checkout** action opens `/checkout`. The checkout page reloads the cart from the backend, supports selecting, adding, and editing delivery addresses, and places orders using Cash on Delivery. The backend clears the cart as part of checkout; the frontend refreshes global cart state after a successful order and shows the returned order ID and total on the confirmation page.

| Operation | Endpoint |
|---|---|
| Place order for an address | `POST /api/checkout/{addressId}` |

## Delivery addresses

Manage saved delivery addresses at `/addresses`. The page supports Home and Work addresses, editing, confirmed deletion, and selecting a default delivery address. The cart summary lets you choose from saved addresses; the choice is stored in the browser for the current device.

| Operation | Endpoint |
|---|---|
| Get addresses | `GET /api/address` |
| Add | `POST /api/address/add` |
| Update | `PUT /api/address/update/{id}` |
| Delete | `DELETE /api/address/delete/{id}` |

Mobile numbers are validated as Indian 10-digit numbers (optionally with a +91 prefix), and PIN codes must contain six digits.

## Structure
```
src/
  components/  Navbar, Hero, FilterBar, ProductCard, ProductImage, AIProductSearch, ProductRecommendations, ShoppingAssistant, ...
  pages/       Home, ProductDetails, Login, Register, OAuth2Callback, AddProduct, Cart, Checkout, OrderConfirmation, ManageAddresses, Orders, NotFound
  services/    api.js, productService.js, aiService.js, cartService.js, addressService.js, checkoutService.js
  context/     AuthContext, ThemeContext, CartContext, WishlistContext, ToastContext
  assets/      logo.svg, placeholder.svg
  utils/       format.js
  config.js  App.jsx  main.jsx  index.css
```
