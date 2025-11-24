# DLV E-commerce Store

This is a full-stack e-commerce application built with Next.js, Tailwind CSS, ShadCN UI, and MongoDB. It features a complete shopping experience for customers, a powerful administrative dashboard for managing the store, and a dedicated interface for delivery staff.

## Features

### Customer-Facing

- **Product Catalog**: Browse products with advanced search, category, and price filtering.
- **Shopping Cart**: A fully functional cart managed through a convenient side sheet.
- **Wishlist**: Save favorite products for later.
- **User Authentication**: Secure sign-up, login, and session management.
- **Customer Profiles**: Manage shipping addresses, payment methods, and view order history.
- **Checkout Process**: A multi-step checkout flow with support for discount codes.
- **AI Stylist**: Get personalized clothing recommendations based on style preferences.
- **Blog**: Read articles and style guides published by the store.

### Admin & Manager Dashboard (`/admin`)

- **Sales Analytics**: View key metrics like total revenue, orders, and daily sales charts.
- **Order Management**: View all customer orders, update statuses, and assign deliveries.
- **Product Management**: Create, update, and delete products, categories, and subcategories.
- **Discount & Promotion Management**: Create and manage discount codes and promotional banners.
- **Q&A Management**: Answer customer questions about products and manage their visibility.
- **User Management**: (Admin only) View all users and assign roles.
- **Site Settings**: (Admin only) Configure global settings, such as enabling or disabling payment methods.
- **Sales Reports**: (Admin only) Generate and print sales reports for specific date ranges.
- **Blog Management**: (Admin only) Create, publish, and manage blog posts.

### Delivery Staff Dashboard (`/delivery`)

- **Assigned Deliveries**: View a list of all orders assigned for delivery.
- **Status Updates**: Mark orders as "Shipped" or "Delivered".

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

1.  Rename the `.env.local.example` file to `.env.local`.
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

### 4. Run the Development Server

You can now start the Next.js development server:

```bash
npm run dev
```

The application will be available at `http://localhost:9003`.
