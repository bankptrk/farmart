# Farmart Grocery REST API Catalog (26 Paths / 30 Operations)

Canonical OpenAPI 3.0.3 spec: `src/lib/openapi.ts` (rendered at `/docs`, raw JSON at `/api/docs`).

## System & Docs
- `GET /api/hello` — Health check (`{ message: "Hello world" }`)
- `GET /api/docs` — Raw OpenAPI 3.0.3 JSON (`Cache-Control: no-store`)

## Storefront (`/`)
- `GET /api/storefront/banners` — Hero slides + weekend promo banner
- `GET /api/categories` — Ordered department categories
- `GET /api/brands` — Aggregated catalog product counts by brand
- `GET /api/brands/offers` — Featured brand offer cards
- `GET /api/deals/top-savers` — Countdown `expiresAt`, `featuredDeal`, and flash deals

## Search (`Header`, `/products`)
- `GET /api/search` — Relevance-ranked search with filters, sorting, pagination, and facets
- `GET /api/search/suggestions` — Debounced autocomplete suggestions (products, categories, brands)

## Products (`/`, `/products`, `/products/[id]`)
- `GET /api/products` — Paginated catalog search, filter (category, brand, price, rating, inStock, onSale), sort, and facets
- `GET /api/products/best-sellers` — Featured & regular best seller items
- `GET /api/products/just-landing` — Newly arrived products
- `GET /api/products/{id}` — Full `ProductDetail` (`galleryImages`, `highlights`, `nutritionPer100g`, `specifications`, `relatedProducts`, `bundleItem`)
- `GET /api/products/{id}/related` — Related products by category
- `GET /api/products/{id}/bundle` — Complementary bundle pairing & discount pricing

## Reviews (`/products/[id]`)
- `GET /api/products/{id}/reviews` — Paginated product reviews & summary stats
- `POST /api/products/{id}/reviews` — Submit verified customer review (updates product rating & review count)

## Cart (`/cart`, `CartContext`)
- `GET /api/cart` — Current owner's persistent cart snapshot (`ORDER BY rowid ASC`)
- `DELETE /api/cart` — Clear current owner's cart
- `POST /api/cart/items` — Add one or more items (supports bundle add & quantity increment)
- `PATCH /api/cart/items/{productId}` — Update item quantity
- `DELETE /api/cart/items/{productId}` — Remove item from cart

## Wishlist (`CartContext`)
- `GET /api/wishlist` — Current owner's saved wishlist items
- `POST /api/wishlist/{productId}/toggle` — Toggle wishlist membership

## Auth & Users
- `POST /api/auth/register` — Register member (salted `scrypt` password hash + `WELCOME15` voucher + HS256 JWT)
- `POST /api/auth/login` — Authenticate member & issue HS256 JWT bearer token
- `GET /api/auth/me` — Resolve authenticated member profile from bearer token
- `GET /api/users/me/recently-viewed` — List recently viewed products
- `POST /api/users/me/recently-viewed` — Record product view timestamp

## Newsletter
- `POST /api/newsletter/subscribe` — Subscribe email & return `NEWSLETTER10` coupon
