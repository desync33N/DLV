# DLV E-commerce Store

This is a comprehensive, full-stack e-commerce application built with Next.js, Tailwind CSS, ShadCN UI, and MongoDB. It features a complete shopping experience for customers, a powerful administrative dashboard for managing the store, and a dedicated interface for delivery staff.

## Key Features

The application is split into three main user-facing sections, each with a rich set of features.

### 1. Customer-Facing Store

- **Product Discovery**: Browse a dynamic product catalog with advanced search, category/subcategory filtering, and price range adjustments.
- **Personalization**:
    - **AI Stylist**: Get personalized clothing recommendations based on style preferences, powered by Genkit.
    - **Wishlist**: Save favorite products for later purchase.
- **Seamless Shopping & Checkout**:
    - **Shopping Cart**: A fully functional cart managed through a convenient side sheet.
    - **Secure Checkout**: A multi-step, user-friendly checkout process.
    - **Discount Codes**: Apply valid discount codes for percentage or fixed-amount savings.
- **User Account Management**:
    - **Authentication**: Secure sign-up, login, and session management using JWT.
    - **Customer Profiles**: A dedicated dashboard for customers to manage shipping addresses, payment methods, and view detailed order history.
    - **Order Returns**: Request returns for eligible delivered orders directly from the order history.
- **Content & Engagement**:
    - **Blog**: Read articles and style guides published by the store admin, with support for Markdown rendering.
    - **Product Q&A**: Ask questions on product pages, which are then answered by store managers.

### 2. Admin & Manager Dashboard (`/admin`)

- **Business Intelligence**:
    - **Sales Analytics**: View key metrics like total revenue, total orders, and daily sales charts for the last 30 days.
    - **Sales Reports**: (Admin only) Generate and print detailed sales reports for specific date ranges.
- **Store Management**:
    - **Order Management**: View all customer orders, update statuses, and assign deliveries to staff.
    - **Product Management**: Create, update, and delete products, including details like images, stock, sizes, and colors.
    - **Category Management**: Dynamically create and manage product categories and sub-categories.
    - **Promotion Management**: Create and manage promotional banners displayed on the homepage.
    - **Discount Management**: Create and manage discount codes with various rules (percentage/fixed, expiration, category-specific).
- **Customer Service**:
    - **Q&A Management**: Answer customer questions about products and manage their visibility on product pages.
    - **Return Requests**: Review, approve, or deny customer return requests.
- **Site Administration**:
    - **User Management**: (Admin only) View all users, search by name, filter by role, and assign roles.
    - **Site Settings**: (Admin only) Configure global settings, such as enabling or disabling payment methods (e.g., Card vs. Cash on Delivery).
    - **Blog Management**: (Admin only) Create, edit, publish, and manage blog posts using a Markdown-supported editor.

### 3. Delivery Staff Dashboard (`/delivery`)

- **Task Management**: View a clear list of all orders assigned for delivery.
- **Status Updates**: Mark orders as "Shipped" or "Delivered" to keep the system and customers updated.

## Tech Stack

- **Framework**: Next.js (App Router)
- **Styling**: Tailwind CSS
- **UI Components**: ShadCN UI
- **Database**: MongoDB
- **Authentication**: JWT-based session management
- **AI/Generative**: Genkit for the AI Stylist feature

## Getting Started

Follow these steps to get the project running on your local machine.

### 1. Prerequisites
- Node.js (v18 or later)
- A MongoDB database instance (local or a cloud service like MongoDB Atlas)

### 2. Environment Setup
1.  Rename the `.env.local.example` file (if present) to `.env.local`.
2.  Update the `.env.local` file with your configuration:

    ```env
    # Connection string for your MongoDB database
    MONGODB_URI="your_mongodb_connection_string"

    # Secret key for signing JWTs. Use a long, random string.
    JWT_SECRET="your_super_secret_key_for_jwt_at_least_32_bytes_long"
    ```

### 3. Install Dependencies
Open your terminal and run:
```bash
npm install
```

### 4. Seed the Database
To populate the database with initial data (products, categories, users with different roles, etc.), run the seed script. This is a crucial step for testing the application's features.
```bash
npm run db:seed
```
This script will create sample user accounts, products, categories, a blog post, and promotional banners. The credentials for these accounts are defined within the seed script (`src/scripts/seed.ts`).

### 5. Run the Development Server
You can now start the Next.js development server:
```bash
npm run dev
```
The application will be available at `http://localhost:9003`.


## Project Structure

The project follows a feature-oriented structure within the Next.js App Router paradigm.

```
/
├── src/
│   ├── app/                # Main application routes and pages
│   │   ├── admin/          # Admin and Manager dashboard routes
│   │   ├── api/            # API routes for authentication
│   │   ├── blog/           # Public blog pages
│   │   ├── delivery/       # Delivery Staff dashboard routes
│   │   ├── (customer)/     # Customer-facing routes (e.g., checkout, profile)
│   │   └── layout.tsx      # Root layout of the application
│   │
│   ├── components/         # Reusable React components
│   │   ├── ui/             # ShadCN UI primitive components
│   │   └── (feature)/      # Components specific to a feature (e.g., product-manager.tsx)
│   │
│   ├── context/            # React Context providers for global state
│   │   ├── auth-context.tsx
│   │   ├── cart-context.tsx
│   │   └── wishlist-context.tsx
│   │
│   ├── hooks/              # Custom React hooks
│   │
│   ├── lib/                # Core utility functions and libraries
│   │   ├── mongodb.ts      # MongoDB connection singleton
│   │   ├── session.ts      # JWT session management
│   │   └── utils.ts        # General utility functions (e.g., cn for Tailwind)
│   │
│   ├── services/           # Backend services (data access layer)
│   │   ├── auth-service.ts
│   │   ├── product-service.ts
│   │   └── ...             # Other services for orders, users, etc.
│   │
│   ├── scripts/            # Standalone scripts
│   │   └── seed.ts         # Database seeding script
│   │
│   └── ai/                 # Genkit AI flows and configuration
│       └── flows/
│
├── public/                 # Static assets (images, fonts)
│
├── .env.local              # Local environment variables
└── next.config.ts          # Next.js configuration
```

## Future Improvement Scope

This project has a solid foundation, but there are many opportunities for future enhancements:
- **Internationalization (i18n)**: Add support for multiple languages and currencies.
- **Advanced Inventory Management**: Implement low-stock alerts and more detailed inventory tracking.
- **Payment Gateway Integration**: Integrate a real payment gateway like Stripe or PayPal instead of mock card payments.
- **Enhanced AI Features**:
    - Use image recognition to allow users to upload a photo and find similar products.
    - Implement a conversational AI chatbot for customer support.
- **Social Logins**: Allow users to sign up and log in using Google, Facebook, or other social providers.
- **Dockerize the Application**: Create `Dockerfile` and `docker-compose.yml` for easier deployment and a consistent development environment.
- **Automated Testing**: Add unit, integration, and end-to-end tests using frameworks like Jest and Cypress to ensure code quality and stability.
- **More Analytics**: Expand the admin dashboard with more detailed analytics, such as customer lifetime value, cart abandonment rates, and conversion funnels.
