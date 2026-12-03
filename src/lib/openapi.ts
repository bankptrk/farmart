export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Farmart Grocery API",
    version: "1.0.0",
    description:
      "REST API specification designed from all Next.js pages and components in the Farmart Grocery web application (`/` Storefront, `/products` Catalog, `/products/[id]` Product Detail, Cart, Wishlist, Reviews, Auth, and Newsletter).",
    contact: {
      name: "Farmart Engineering",
      email: "support@farmart.local",
    },
  },
  servers: [
    {
      url: "http://localhost:3000",
      description: "Local Next.js Development Server",
    },
  ],
  tags: [
    {
      name: "System",
      description: "Health check and utility endpoints",
    },
    {
      name: "Storefront",
      description: "Homepage banners, categories, featured brands, and daily deals (`/`)",
    },
    {
      name: "Search",
      description: "Dedicated product search with relevance ranking and autocomplete suggestions (`Header` search bar and `/products`)",
    },
    {
      name: "Products",
      description: "Product catalog browsing, filtering, sorting, details, bundles, and related items (`/products`, `/products/[id]`)",
    },
    {
      name: "Reviews",
      description: "Customer ratings and reviews on product detail pages (`/products/[id]`)",
    },
    {
      name: "Cart",
      description: "Shopping cart management used across Header, Product Cards, Quick View, and Bundles",
    },
    {
      name: "Wishlist",
      description: "Saved wishlist items synchronized with the global CartContext",
    },
    {
      name: "Auth & Users",
      description: "Member registration (15% OFF promo card), authentication, and recently viewed items",
    },
    {
      name: "Newsletter",
      description: "Footer newsletter subscription (£10 off voucher)",
    },
  ],
  paths: {
    "/api/hello": {
      get: {
        tags: ["System"],
        summary: "Hello World health check",
        description: "Returns a simple JSON greeting to verify the API is up.",
        operationId: "getHello",
        responses: {
          "200": {
            description: "Successful greeting response",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["message"],
                  properties: {
                    message: {
                      type: "string",
                      example: "Hello world",
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/docs": {
      get: {
        tags: ["System"],
        summary: "Get OpenAPI 3.0.3 JSON specification",
        description: "Returns the complete Swagger/OpenAPI JSON document consumed by `/docs`.",
        operationId: "getOpenApiSpec",
        responses: {
          "200": {
            description: "OpenAPI 3.0.3 JSON document",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                },
              },
            },
          },
        },
      },
    },

    // --- Storefront (/) ---
    "/api/storefront/banners": {
      get: {
        tags: ["Storefront"],
        summary: "Get homepage hero carousel slides and weekend promo banner",
        description: "Powers the `HeroBanners` section on `/`.",
        operationId: "getStorefrontBanners",
        responses: {
          "200": {
            description: "Hero slides and right-hand promo banner",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["heroSlides", "promoBanner"],
                  properties: {
                    heroSlides: {
                      type: "array",
                      items: { $ref: "#/components/schemas/HeroSlide" },
                    },
                    promoBanner: { $ref: "#/components/schemas/PromoBanner" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/categories": {
      get: {
        tags: ["Storefront"],
        summary: "List grocery departments / categories",
        description: "Powers `CategorySlider`, `Header` category dropdown, and `/products` department switcher & sidebar counts.",
        operationId: "listCategories",
        responses: {
          "200": {
            description: "List of categories with item counts and theme metadata",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["categories"],
                  properties: {
                    categories: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Category" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/brands": {
      get: {
        tags: ["Storefront"],
        summary: "List brands with product counts",
        description: "Powers the brand filter list on `/products`.",
        operationId: "listBrands",
        responses: {
          "200": {
            description: "List of brands and matching product counts",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["brands"],
                  properties: {
                    brands: {
                      type: "array",
                      items: { $ref: "#/components/schemas/BrandCount" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/brands/offers": {
      get: {
        tags: ["Storefront"],
        summary: "Get featured brand promotional cards",
        description: "Powers the `FeaturedBrands` section on `/`.",
        operationId: "listFeaturedBrandOffers",
        responses: {
          "200": {
            description: "Featured brand offer cards",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["offers"],
                  properties: {
                    offers: {
                      type: "array",
                      items: { $ref: "#/components/schemas/BrandOffer" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/deals/top-savers": {
      get: {
        tags: ["Storefront"],
        summary: "Get Top Saver Today flash deals",
        description: "Powers the `TopSaverToday` section on `/` including countdown expiry, featured deal, and stock progress.",
        operationId: "getTopSaverDeals",
        responses: {
          "200": {
            description: "Active flash deals and expiry timestamp",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["expiresAt", "featuredDeal", "deals"],
                  properties: {
                    expiresAt: {
                      type: "string",
                      format: "date-time",
                      example: "2026-11-30T23:59:59Z",
                    },
                    featuredDeal: { $ref: "#/components/schemas/Product" },
                    deals: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Product" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },

    // --- Search (Header Search Bar & /products) ---
    "/api/search": {
      get: {
        tags: ["Search"],
        summary: "Search products with relevance ranking, filters, sorting, and facets",
        description:
          "Dedicated search endpoint querying SQLite across product `name`, `brand`, `category`, and `description`. Supports relevance ranking (name > brand > category > description) plus all catalog filters and pagination.",
        operationId: "searchProducts",
        parameters: [
          {
            name: "q",
            in: "query",
            description: "Search keyword matching product name, brand, category, or description",
            schema: { type: "string" },
            example: "salmon",
          },
          {
            name: "category",
            in: "query",
            description: "Optional department category filter (e.g. `Frozen Seafoods`, `Pet Foods`; omit or `All` for all categories)",
            schema: { type: "string" },
          },
          {
            name: "brands",
            in: "query",
            description: "Optional comma-separated brand names to filter by (e.g. `Ocean Delight,MartFury`)",
            schema: { type: "string" },
          },
          {
            name: "minPrice",
            in: "query",
            description: "Minimum unit price (inclusive)",
            schema: { type: "number", minimum: 0 },
          },
          {
            name: "maxPrice",
            in: "query",
            description: "Maximum unit price (inclusive)",
            schema: { type: "number", minimum: 0 },
          },
          {
            name: "minRating",
            in: "query",
            description: "Minimum star rating (1–5)",
            schema: { type: "number", minimum: 1, maximum: 5 },
          },
          {
            name: "inStockOnly",
            in: "query",
            description: "When true, return only in-stock products",
            schema: { type: "boolean", default: false },
          },
          {
            name: "onSaleOnly",
            in: "query",
            description: "When true, return only discounted products",
            schema: { type: "boolean", default: false },
          },
          {
            name: "sort",
            in: "query",
            description: "Sort order (defaults to `relevance`)",
            schema: {
              type: "string",
              enum: [
                "relevance",
                "featured",
                "price-low",
                "price-high",
                "rating",
                "discount",
                "newest",
              ],
              default: "relevance",
            },
          },
          {
            name: "page",
            in: "query",
            description: "1-based page number",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            description: "Items per page",
            schema: { type: "integer", minimum: 1, maximum: 60, default: 12 },
          },
        ],
        responses: {
          "200": {
            description: "Search results with applied filters, pagination, and facets",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SearchResponse" },
              },
            },
          },
        },
      },
    },
    "/api/search/suggestions": {
      get: {
        tags: ["Search"],
        summary: "Get instant autocomplete search suggestions",
        description:
          "Returns lightweight matching products, categories, and brands for live typeahead in the `Header` search bar.",
        operationId: "getSearchSuggestions",
        parameters: [
          {
            name: "q",
            in: "query",
            required: true,
            description: "Partial search query typed by the user",
            schema: { type: "string" },
            example: "org",
          },
          {
            name: "category",
            in: "query",
            description: "Optional category selected in the `Header` dropdown (e.g. `Fruits & Vegetables`)",
            schema: { type: "string" },
          },
          {
            name: "limit",
            in: "query",
            description: "Maximum number of product suggestions (1–20)",
            schema: { type: "integer", minimum: 1, maximum: 20, default: 6 },
          },
        ],
        responses: {
          "200": {
            description: "Matching product, category, and brand suggestions",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SearchSuggestionsResponse" },
              },
            },
          },
        },
      },
    },

    // --- Products (/products & /products/[id]) ---
    "/api/products": {
      get: {
        tags: ["Products"],
        summary: "Search, filter, sort, and paginate products",
        description:
          "Powers the `/products` catalog page and `Header` search bar with category, brand, price range, rating, stock, sale filters, sorting, pagination, and facet counts.",
        operationId: "listProducts",
        parameters: [
          {
            name: "q",
            in: "query",
            description: "Search keyword matching product name, brand, category, or description",
            schema: { type: "string" },
            example: "salmon",
          },
          {
            name: "category",
            in: "query",
            description: "Department category name (e.g. `Fruits & Vegetables`; omit or `All` for all categories)",
            schema: { type: "string" },
          },
          {
            name: "brands",
            in: "query",
            description: "Optional comma-separated brand names to filter by (e.g. `Farmart,Green Harvest`)",
            schema: { type: "string" },
          },
          {
            name: "minPrice",
            in: "query",
            description: "Minimum unit price (inclusive)",
            schema: { type: "number", minimum: 0, default: 0 },
          },
          {
            name: "maxPrice",
            in: "query",
            description: "Maximum unit price (inclusive)",
            schema: { type: "number", minimum: 0, default: 100 },
          },
          {
            name: "minRating",
            in: "query",
            description: "Minimum star rating (1–5)",
            schema: { type: "number", minimum: 1, maximum: 5 },
          },
          {
            name: "inStockOnly",
            in: "query",
            description: "When true, return only in-stock products",
            schema: { type: "boolean", default: false },
          },
          {
            name: "onSaleOnly",
            in: "query",
            description: "When true, return only discounted products",
            schema: { type: "boolean", default: false },
          },
          {
            name: "sort",
            in: "query",
            description: "Sort order matching `ProductSortOption`",
            schema: {
              type: "string",
              enum: ["featured", "price-low", "price-high", "rating", "discount", "newest"],
              default: "featured",
            },
          },
          {
            name: "page",
            in: "query",
            description: "1-based page number",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            description: "Items per page",
            schema: { type: "integer", minimum: 1, maximum: 60, default: 12 },
          },
        ],
        responses: {
          "200": {
            description: "Paginated product list with filter facets",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PaginatedProductsResponse" },
              },
            },
          },
        },
      },
    },
    "/api/products/best-sellers": {
      get: {
        tags: ["Products"],
        summary: "Get Best Seller products",
        description: "Powers the `BestSeller` section on `/` with optional category tab filtering.",
        operationId: "listBestSellers",
        parameters: [
          {
            name: "category",
            in: "query",
            description: "Optional category tab filter (`All` for unfiltered)",
            schema: { type: "string", default: "All" },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 20, default: 5 },
          },
        ],
        responses: {
          "200": {
            description: "Featured best seller and best seller list",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["featured", "items"],
                  properties: {
                    featured: { $ref: "#/components/schemas/Product" },
                    items: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Product" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/products/just-landing": {
      get: {
        tags: ["Products"],
        summary: "Get Just Landing (new arrival) products",
        description: "Powers the `JustLanding` section on `/` with optional category tab filtering.",
        operationId: "listJustLanding",
        parameters: [
          {
            name: "category",
            in: "query",
            description: "Optional category tab filter (`All` for unfiltered)",
            schema: { type: "string", default: "All" },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 20, default: 7 },
          },
        ],
        responses: {
          "200": {
            description: "List of newly landed products",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["items"],
                  properties: {
                    items: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Product" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/products/{id}": {
      get: {
        tags: ["Products"],
        summary: "Get full product details",
        description:
          "Powers `/products/[id]` including image gallery, highlights, nutritional facts, specifications, and cold-chain shipping info.",
        operationId: "getProductById",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Unique product identifier",
            schema: { type: "string" },
            example: "prod-1",
          },
        ],
        responses: {
          "200": {
            description: "Detailed product payload",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ProductDetail" },
              },
            },
          },
          "404": {
            description: "Product not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/products/{id}/related": {
      get: {
        tags: ["Products"],
        summary: "Get related products",
        description: "Returns products from the same category or brand for the 'You Might Also Like' section on `/products/[id]`.",
        operationId: "getRelatedProducts",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "prod-1",
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 12, default: 4 },
          },
        ],
        responses: {
          "200": {
            description: "Related products list",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["items"],
                  properties: {
                    items: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Product" },
                    },
                  },
                },
              },
            },
          },
          "404": {
            description: "Product not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/products/{id}/bundle": {
      get: {
        tags: ["Products"],
        summary: "Get Frequently Bought Together bundle",
        description: "Returns the companion product and combined price for the bundle widget on `/products/[id]`.",
        operationId: "getProductBundle",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "prod-1",
          },
        ],
        responses: {
          "200": {
            description: "Recommended bundle pair",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ProductBundle" },
              },
            },
          },
          "404": {
            description: "Product not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    // --- Reviews (/products/[id]) ---
    "/api/products/{id}/reviews": {
      get: {
        tags: ["Reviews"],
        summary: "List customer reviews for a product",
        description: "Powers the Customer Reviews tab on `/products/[id]` with aggregate rating breakdown and verified buyer comments.",
        operationId: "listProductReviews",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "prod-1",
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 50, default: 10 },
          },
        ],
        responses: {
          "200": {
            description: "Review summary and list of reviews",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ProductReviewsResponse" },
              },
            },
          },
          "404": {
            description: "Product not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
      post: {
        tags: ["Reviews"],
        summary: "Submit a new product review",
        description: "Powers the 'Write a Review' modal dialog on `/products/[id]`.",
        operationId: "createProductReview",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "prod-1",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateReviewRequest" },
            },
          },
        },
        responses: {
          "201": {
            description: "Review submitted successfully",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Review" },
              },
            },
          },
          "400": {
            description: "Invalid rating or review payload",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Product not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    // --- Cart ---
    "/api/cart": {
      get: {
        tags: ["Cart"],
        summary: "Get current shopping cart",
        description: "Returns cart items, total item count, and cart subtotal displayed in `Header` and `CartContext`.",
        operationId: "getCart",
        responses: {
          "200": {
            description: "Current shopping cart state",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Cart" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Cart"],
        summary: "Clear all items from the cart",
        operationId: "clearCart",
        responses: {
          "200": {
            description: "Empty cart returned",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Cart" },
              },
            },
          },
        },
      },
    },
    "/api/cart/items": {
      post: {
        tags: ["Cart"],
        summary: "Add one or more products to the cart",
        description: "Supports single Add to Cart actions as well as 'Add Bundle to Cart' on `/products/[id]`.",
        operationId: "addCartItems",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AddCartItemsRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Updated cart state",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Cart" },
              },
            },
          },
          "400": {
            description: "Invalid product ID or quantity",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/cart/items/{productId}": {
      patch: {
        tags: ["Cart"],
        summary: "Update quantity of a cart item",
        operationId: "updateCartItem",
        parameters: [
          {
            name: "productId",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "prod-1",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["quantity"],
                properties: {
                  quantity: { type: "integer", minimum: 1, example: 3 },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Updated cart state",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Cart" },
              },
            },
          },
          "400": {
            description: "Invalid quantity or JSON payload",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Item not found in cart",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Cart"],
        summary: "Remove an item from the cart",
        operationId: "removeCartItem",
        parameters: [
          {
            name: "productId",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "prod-1",
          },
        ],
        responses: {
          "200": {
            description: "Updated cart state",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Cart" },
              },
            },
          },
        },
      },
    },

    // --- Wishlist ---
    "/api/wishlist": {
      get: {
        tags: ["Wishlist"],
        summary: "Get wishlisted products",
        description: "Returns saved product IDs, product summaries, and `wishlistCount` shown in `Header`.",
        operationId: "getWishlist",
        responses: {
          "200": {
            description: "User wishlist",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["wishlistIds", "wishlistCount", "items"],
                  properties: {
                    wishlistIds: {
                      type: "array",
                      items: { type: "string" },
                      example: ["prod-1", "prod-3"],
                    },
                    wishlistCount: { type: "integer", example: 2 },
                    items: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Product" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/wishlist/{productId}/toggle": {
      post: {
        tags: ["Wishlist"],
        summary: "Toggle a product in the wishlist",
        description: "Adds the product if absent or removes it if already wishlisted.",
        operationId: "toggleWishlist",
        parameters: [
          {
            name: "productId",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "prod-1",
          },
        ],
        responses: {
          "200": {
            description: "Updated wishlist toggle status",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["productId", "wishlisted", "wishlistCount"],
                  properties: {
                    productId: { type: "string", example: "prod-1" },
                    wishlisted: { type: "boolean", example: true },
                    wishlistCount: { type: "integer", example: 1 },
                  },
                },
              },
            },
          },
          "404": {
            description: "Product not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    // --- Auth & Users ---
    "/api/auth/register": {
      post: {
        tags: ["Auth & Users"],
        summary: "Register a new member account (15% OFF promo)",
        description: "Powers the Member Sign Up card in `TopSaverToday` on `/` and issues a first-time 15% discount voucher.",
        operationId: "registerMember",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password", "confirmPassword"],
                properties: {
                  email: { type: "string", format: "email", example: "member@example.com" },
                  password: { type: "string", format: "password", minLength: 6, example: "StrongPass123!" },
                  confirmPassword: { type: "string", format: "password", minLength: 6, example: "StrongPass123!" },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Member registered and welcome voucher generated",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["user", "voucherCode"],
                  properties: {
                    user: { $ref: "#/components/schemas/UserProfile" },
                    voucherCode: { type: "string", example: "WELCOME15" },
                    message: { type: "string", example: "15% discount voucher sent to member@example.com." },
                  },
                },
              },
            },
          },
          "400": {
            description: "Validation error or password mismatch",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "409": {
            description: "Email already registered",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth & Users"],
        summary: "Sign in to a member account",
        operationId: "loginMember",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email", example: "member@example.com" },
                  password: { type: "string", format: "password", example: "StrongPass123!" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Authenticated user profile and bearer token",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["accessToken", "user"],
                  properties: {
                    accessToken: { type: "string", example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
                    user: { $ref: "#/components/schemas/UserProfile" },
                  },
                },
              },
            },
          },
          "401": {
            description: "Invalid credentials",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Auth & Users"],
        summary: "Get current authenticated member profile",
        description: "Powers the 'My Account' menu in `Header`.",
        operationId: "getCurrentMember",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Authenticated member profile",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UserProfile" },
              },
            },
          },
          "401": {
            description: "Missing or invalid bearer token",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/users/me/recently-viewed": {
      get: {
        tags: ["Auth & Users"],
        summary: "Get recently viewed products",
        description: "Powers the 'Recently Viewed' control in `Header`.",
        operationId: "getRecentlyViewed",
        responses: {
          "200": {
            description: "List of recently viewed products ordered by most recent first",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["items"],
                  properties: {
                    items: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Product" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["Auth & Users"],
        summary: "Record a product view",
        operationId: "recordRecentlyViewed",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["productId"],
                properties: {
                  productId: { type: "string", example: "prod-1" },
                },
              },
            },
          },
        },
        responses: {
          "204": {
            description: "View recorded",
          },
          "400": {
            description: "Invalid productId or JSON payload",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Product not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    // --- Newsletter (Footer) ---
    "/api/newsletter/subscribe": {
      post: {
        tags: ["Newsletter"],
        summary: "Subscribe email to Farmart newsletter (£10 off)",
        description: "Powers the newsletter subscription bar in `Footer`.",
        operationId: "subscribeNewsletter",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email"],
                properties: {
                  email: { type: "string", format: "email", example: "shopper@example.com" },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Subscribed successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["subscribed", "email", "couponCode"],
                  properties: {
                    subscribed: { type: "boolean", example: true },
                    email: { type: "string", format: "email", example: "shopper@example.com" },
                    couponCode: { type: "string", example: "NEWSLETTER10" },
                  },
                },
              },
            },
          },
          "400": {
            description: "Invalid email address",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      Product: {
        type: "object",
        required: ["id", "name", "brand", "price", "image", "rating", "reviews", "category"],
        properties: {
          id: { type: "string", example: "prod-1" },
          name: { type: "string", example: "Organic Farm Fresh Strawberries (500g)" },
          brand: { type: "string", example: "Green Harvest" },
          price: { type: "number", format: "float", example: 8.5 },
          oldPrice: { type: "number", format: "float", example: 11.0 },
          discount: { type: "string", example: "-23%" },
          image: {
            type: "string",
            format: "uri",
            example: "https://images.unsplash.com/photo-1543528176-61b239494933?auto=format&fit=crop&w=600&q=80",
          },
          rating: { type: "number", minimum: 0, maximum: 5, example: 5 },
          reviews: { type: "integer", minimum: 0, example: 48 },
          category: { type: "string", example: "Fruits & Vegetables" },
          inStock: { type: "boolean", default: true, example: true },
          unit: { type: "string", example: "500g pack" },
          description: {
            type: "string",
            example: "Sweet, juicy handpicked strawberries cultivated organically without synthetic fertilizers or pesticides.",
          },
          soldCount: { type: "integer", minimum: 0, example: 84 },
          totalStock: { type: "integer", minimum: 0, example: 120 },
          badge: { type: "string", example: "FRESH" },
        },
      },
      ProductDetail: {
        allOf: [
          { $ref: "#/components/schemas/Product" },
          {
            type: "object",
            properties: {
              galleryImages: {
                type: "array",
                items: { type: "string", format: "uri" },
              },
              highlights: {
                type: "array",
                items: { type: "string" },
                example: [
                  "100% Certified Organic & Non-GMO verified",
                  "Farm-to-door transit under 24 hours from harvest",
                ],
              },
              nutritionPer100g: {
                type: "object",
                properties: {
                  energy: { type: "string", example: "32 kcal / 134 kJ" },
                  totalFat: { type: "string", example: "0.3g" },
                  carbohydrate: { type: "string", example: "7.7g" },
                  dietaryFiber: { type: "string", example: "2.0g" },
                  sugars: { type: "string", example: "4.9g" },
                  protein: { type: "string", example: "0.7g" },
                  vitaminC: { type: "string", example: "58.8mg (98% DV)" },
                },
              },
              specifications: {
                type: "object",
                properties: {
                  storageTemp: { type: "string", example: "2°C – 4°C (Chilled)" },
                  shelfLife: { type: "string", example: "5 – 7 days refrigerated" },
                  deliveryWindow: { type: "string", example: "Same-Day 2hr Delivery" },
                },
              },
              relatedProducts: {
                type: "array",
                items: { $ref: "#/components/schemas/Product" },
              },
              bundleItem: {
                nullable: true,
                allOf: [{ $ref: "#/components/schemas/Product" }],
              },
            },
          },
        ],
      },
      ProductBundle: {
        type: "object",
        required: ["primaryProduct", "companionProduct", "comboPrice"],
        properties: {
          primaryProduct: { $ref: "#/components/schemas/Product" },
          companionProduct: { $ref: "#/components/schemas/Product" },
          comboPrice: { type: "number", format: "float", example: 18.49 },
        },
      },
      PaginatedProductsResponse: {
        type: "object",
        required: ["items", "pagination", "facets"],
        properties: {
          items: {
            type: "array",
            items: { $ref: "#/components/schemas/Product" },
          },
          pagination: {
            type: "object",
            required: ["page", "limit", "totalItems", "totalPages"],
            properties: {
              page: { type: "integer", example: 1 },
              limit: { type: "integer", example: 12 },
              totalItems: { type: "integer", example: 24 },
              totalPages: { type: "integer", example: 2 },
            },
          },
          facets: {
            type: "object",
            required: ["categories", "brands"],
            properties: {
              categories: {
                type: "array",
                items: { $ref: "#/components/schemas/CategoryCount" },
              },
              brands: {
                type: "array",
                items: { $ref: "#/components/schemas/BrandCount" },
              },
            },
          },
        },
      },
      SearchResponse: {
        allOf: [
          { $ref: "#/components/schemas/PaginatedProductsResponse" },
          {
            type: "object",
            required: ["query", "appliedFilters"],
            properties: {
              query: { type: "string", example: "salmon" },
              appliedFilters: {
                type: "object",
                properties: {
                  category: { type: "string", example: "All" },
                  brands: {
                    type: "array",
                    items: { type: "string" },
                    example: [],
                  },
                  minPrice: { type: "number", nullable: true, example: null },
                  maxPrice: { type: "number", nullable: true, example: null },
                  minRating: { type: "number", nullable: true, example: null },
                  inStockOnly: { type: "boolean", example: false },
                  onSaleOnly: { type: "boolean", example: false },
                  sort: { type: "string", example: "relevance" },
                },
              },
            },
          },
        ],
      },
      SearchSuggestionProduct: {
        type: "object",
        required: ["id", "name", "brand", "category", "price", "image"],
        properties: {
          id: { type: "string", example: "prod-3" },
          name: { type: "string", example: "Wild Caught Alaskan Salmon Fillets" },
          brand: { type: "string", example: "Ocean Delight" },
          category: { type: "string", example: "Frozen Seafoods" },
          price: { type: "number", format: "float", example: 15.8 },
          image: { type: "string", format: "uri" },
        },
      },
      SearchSuggestionsResponse: {
        type: "object",
        required: ["query", "products", "categories", "brands"],
        properties: {
          query: { type: "string", example: "sal" },
          products: {
            type: "array",
            items: { $ref: "#/components/schemas/SearchSuggestionProduct" },
          },
          categories: {
            type: "array",
            items: { type: "string" },
            example: ["Frozen Seafoods"],
          },
          brands: {
            type: "array",
            items: { type: "string" },
            example: ["Ocean Delight"],
          },
        },
      },
      Category: {
        type: "object",
        required: ["id", "name", "itemsCount"],
        properties: {
          id: { type: "string", example: "fruits" },
          name: { type: "string", example: "Fruits & Vegetables" },
          displayName: { type: "string", example: "Fruits &\nVegetables" },
          itemsCount: { type: "integer", example: 124 },
          description: {
            type: "string",
            example: "Handpicked sweet seasonal fruits and crisp farm greens harvested daily.",
          },
        },
      },
      CategoryCount: {
        type: "object",
        required: ["name", "count"],
        properties: {
          name: { type: "string", example: "Fruits & Vegetables" },
          count: { type: "integer", example: 6 },
        },
      },
      BrandCount: {
        type: "object",
        required: ["name", "count"],
        properties: {
          name: { type: "string", example: "Farmart" },
          count: { type: "integer", example: 5 },
        },
      },
      BrandOffer: {
        type: "object",
        required: ["id", "tag", "title", "bgColor", "image"],
        properties: {
          id: { type: "string", example: "brand-1" },
          tag: { type: "string", example: "FOOD POUCH" },
          title: { type: "string", example: "New Snacks Release" },
          bgColor: { type: "string", example: "bg-[#e8e4f8]" },
          image: { type: "string", format: "uri" },
        },
      },
      HeroSlide: {
        type: "object",
        required: ["title", "description", "buttonText", "tag", "imageUrl"],
        properties: {
          title: { type: "string", example: "Active Summer With Juice Milk 300ml" },
          description: {
            type: "string",
            example: "New arrivals with delicious organic fruits, juice, milk... whatever the season.",
          },
          buttonText: { type: "string", example: "Shop Now" },
          bgGradient: { type: "string", example: "from-[#eef3f7] via-[#e8eff5] to-[#f4f7f9]" },
          tag: { type: "string", example: "Active Summer" },
          imageUrl: { type: "string", format: "uri" },
          href: { type: "string", example: "/products" },
        },
      },
      PromoBanner: {
        type: "object",
        required: ["eyebrow", "headline", "subtitle", "buttonText", "imageUrl"],
        properties: {
          eyebrow: { type: "string", example: "Weekend Offer" },
          headline: { type: "string", example: "20% SALE OFF" },
          subtitle: { type: "string", example: "Synthetic seeds Net 2.0 OZ" },
          buttonText: { type: "string", example: "Shop Now" },
          imageUrl: { type: "string", format: "uri" },
          href: { type: "string", example: "/products?onSale=true" },
        },
      },
      Review: {
        type: "object",
        required: ["id", "productId", "authorName", "rating", "comment", "verified", "createdAt"],
        properties: {
          id: { type: "string", example: "rev-101" },
          productId: { type: "string", example: "prod-1" },
          authorName: { type: "string", example: "Eleanor Vance" },
          rating: { type: "integer", minimum: 1, maximum: 5, example: 5 },
          comment: {
            type: "string",
            example: "Incredible freshness! Arrived still chilled in an eco insulated pouch.",
          },
          verified: { type: "boolean", example: true },
          createdAt: { type: "string", format: "date-time", example: "2026-11-28T09:15:00Z" },
        },
      },
      CreateReviewRequest: {
        type: "object",
        required: ["rating", "comment"],
        properties: {
          rating: { type: "integer", minimum: 1, maximum: 5, example: 5 },
          comment: {
            type: "string",
            minLength: 5,
            example: "Super juicy, organic, and arrived chilled within 90 minutes.",
          },
          authorName: {
            type: "string",
            example: "Eleanor Vance",
          },
        },
      },
      ProductReviewsResponse: {
        type: "object",
        required: ["averageRating", "totalReviews", "distribution", "items"],
        properties: {
          averageRating: { type: "number", format: "float", example: 4.9 },
          totalReviews: { type: "integer", example: 48 },
          distribution: {
            type: "object",
            properties: {
              "5": { type: "integer", example: 88 },
              "4": { type: "integer", example: 10 },
              "3": { type: "integer", example: 2 },
              "2": { type: "integer", example: 0 },
              "1": { type: "integer", example: 0 },
            },
          },
          items: {
            type: "array",
            items: { $ref: "#/components/schemas/Review" },
          },
          pagination: {
            type: "object",
            required: ["page", "limit", "totalItems", "totalPages"],
            properties: {
              page: { type: "integer", example: 1 },
              limit: { type: "integer", example: 10 },
              totalItems: { type: "integer", example: 3 },
              totalPages: { type: "integer", example: 1 },
            },
          },
        },
      },
      CartItem: {
        type: "object",
        required: ["id", "name", "price", "quantity", "image"],
        properties: {
          id: { type: "string", example: "prod-1" },
          name: { type: "string", example: "Organic Farm Fresh Strawberries (500g)" },
          price: { type: "number", format: "float", example: 8.5 },
          quantity: { type: "integer", minimum: 1, example: 2 },
          image: { type: "string", format: "uri" },
        },
      },
      Cart: {
        type: "object",
        required: ["items", "cartCount", "cartTotal"],
        properties: {
          items: {
            type: "array",
            items: { $ref: "#/components/schemas/CartItem" },
          },
          cartCount: { type: "integer", example: 6 },
          cartTotal: { type: "number", format: "float", example: 54.0 },
        },
      },
      AddCartItemsRequest: {
        type: "object",
        required: ["items"],
        properties: {
          items: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              required: ["productId", "quantity"],
              properties: {
                productId: { type: "string", example: "prod-1" },
                quantity: { type: "integer", minimum: 1, default: 1, example: 2 },
              },
            },
          },
        },
      },
      UserProfile: {
        type: "object",
        required: ["id", "email", "createdAt"],
        properties: {
          id: { type: "string", example: "usr-001" },
          email: { type: "string", format: "email", example: "member@example.com" },
          createdAt: { type: "string", format: "date-time", example: "2026-11-30T03:45:00Z" },
        },
      },
      ErrorResponse: {
        type: "object",
        required: ["error", "message"],
        properties: {
          error: { type: "string", example: "NOT_FOUND" },
          message: { type: "string", example: "Product not found" },
        },
      },
    },
  },
} as const;
