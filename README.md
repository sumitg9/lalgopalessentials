# 🛒 Lalgopal Essentials — Enterprise POS & Store Management System

A production-ready, full-stack **Departmental Store Point of Sale (POS) and Inventory Management System** built with **Next.js 14 App Router**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Prisma ORM**, and **PostgreSQL** (Neon Cloud / Local).

Designed specifically for Indian FMCG & Supermarket retail operations, supporting multi-store locations, barcode scanning, loyalty points, combo bundles, and transaction engines.

---

## 🚀 Technology Stack

- **Framework**: Next.js 14 (App Router, Server Actions)
- **Language**: TypeScript (Strict Mode)
- **Styling & Components**: Tailwind CSS, shadcn/ui, Lucide Icons, Recharts
- **Database & ORM**: PostgreSQL, Prisma ORM (v5.22)
- **Authentication & Security**: Auth.js / NextAuth, bcryptjs, Timing-Safe Token Verification
- **Architecture**: Modular Domain Services, Server Action RPC Layer, Resilient Offline Fallback Engine

---

## ✨ Features & Module Architecture

### 1. 🏪 Store Management & Foundation (Phase 0 - 3)
- Multi-store location scoping
- Responsive layout shell with collapsible navigation sidebar
- Interactive analytics dashboard with sales metrics, revenue charts, and stock alerts

### 2. 🔐 Authentication & Role-Based Access Control (RBAC) (Phase 2)
- 6 Pre-configured roles: `SUPER_ADMIN`, `STORE_ADMIN`, `STORE_MANAGER`, `CASHIER`, `INVENTORY_MANAGER`, `ACCOUNTANT`
- 76 Granular system permissions (e.g. `pos.sell`, `products.create`, `inventory.adjust`)
- Permission gates (`<PermissionGate />`) for UI components and server actions

### 3. 📦 Product Management (Phase 4)
- Category hierarchy with parent-child subcategories and circular dependency checks
- Brand & Unit of Measurement (KG, PCS, LTR, PACK) directories
- Auto-generated SKUs (`GRO-AAS-ATT-5K`) and EAN-13 barcode generation
- CSV/Excel catalog import & export engine

### 4. 📊 Inventory Management & Stock Ledger (Phase 5)
- Real-time stock tracking across store locations
- Weighted Average Cost (WAC) valuation engine
- Stock movement audit logging (`OPENING_STOCK`, `SALE`, `ADJUSTMENT`, `TRANSFER`)
- Stock adjustment modals and low-stock / out-of-stock threshold alerts

### 5. 🏷️ Barcode Engine (Phase 6)
- GS1 EAN-13 checksum calculator and barcode image renderer
- Thermal barcode label printing layout configuration
- Bulk barcode import engine

### 6. 💳 Point of Sale (POS) Transaction Engine (Phase 7)
- Fast barcode scanner input integration
- Real-time cart calculations (Subtotal, Tax, Discounts, Rounding, Grand Total)
- Cash register session management (`OPEN`, `CLOSED`, Cash movements)
- Quick split payments (Cash, UPI, Card, Store Credit)

### 7. 📄 Orders & Payments (Phase 8)
- Order status workflow (`DRAFT`, `COMPLETED`, `HELD`, `CANCELLED`)
- Thermal print receipt layout generator
- Transaction history and receipt reprint engine

### 8. 👥 Customer Management (Phase 9)
- Individual retail & Business (B2B wholesale) customer profiles
- Multiple customer delivery addresses & order purchase history

### 9. 🎟️ Promotions, Coupons & Offers (Phase 10)
- Flat amount & percentage discount voucher codes
- Order minimum purchase thresholds and per-customer usage limits

### 10. 🎁 Rewards & Loyalty Ledger (Phase 11)
- Automatic point accumulation rules (e.g. 100 points = ₹10)
- Points redemption at POS checkout and staff ledger adjustment modal

### 11. 📦 Combo Pricing & Bundle Offers (Phase 12)
- Multi-product bundle pricing (e.g. *Bread + Butter = ₹100*)
- Buy X Get Y Free and Quantity Discount rule engine

---

## 🛠️ Getting Started

### 1. Prerequisites
- **Node.js**: `v18.17.0` or higher
- **Package Manager**: `npm`

### 2. Installation
Clone the repository and install dependencies:
```bash
git clone https://github.com/sumitg9/lalgopalessentials.git
cd lalgopalessentials
npm install
```

### 3. Environment Setup
Configure your environment variables in `.env`:
```env
# Database Connection (Neon PostgreSQL or Local PostgreSQL)
DATABASE_URL="postgresql://user:password@hostname/dbname?sslmode=require"

# Auth.js Configuration
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="super-secret-development-key-change-in-production-123456"

# Environment
NODE_ENV="development"
NEXT_PUBLIC_APP_NAME="Lalgopal Essentials POS & Management"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Database Setup & Seeding
Push the Prisma schema to your PostgreSQL database and run the comprehensive database seeders:
```bash
# Push Prisma schema tables & indexes to PostgreSQL
npm run db:push

# Run seeders for Stores, Roles, Admin User, Categories, Brands, Products, Customers, & Coupons
npm run db:seed
```

### 5. Launch Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🔑 Default Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `admin@lalgopal.com` | `AdminPass123!` |

---

## 🧪 Running Unit Tests

Run the domain test suites:
```bash
# Combo Pricing & Bundle Offers Test Suite
npx tsx tests/combo.test.ts

# Product Catalog Management Test Suite
npx tsx tests/product.test.ts
```

---

## 📁 Project Structure

```
├── prisma/
│   ├── schema.prisma      # Comprehensive Prisma DB schema
│   └── seed.ts            # Database seed script for FMCG Catalog & Customers
├── src/
│   ├── app/               # Next.js App Router pages & server routes
│   ├── components/        # Reusable UI components & layouts
│   ├── lib/               # Utility functions, Auth config, & Prisma client instance
│   ├── modules/           # Feature domain modules
│   │   ├── barcode/       # Barcode generation & print components
│   │   ├── combos/        # Combo pricing engine
│   │   ├── customers/     # Customer management & actions
│   │   ├── inventory/     # Inventory stock ledger & valuation
│   │   ├── loyalty/       # Loyalty points & reward ledger
│   │   ├── pos/           # Point of sale checkout engine
│   │   ├── products/      # Products, categories, brands, & server actions
│   │   └── promotions/    # Coupons & promotional offer engine
│   └── types/             # Centralized TypeScript definitions
└── tests/                 # Unit & integration test suites
```

---

## 📄 License
This project is proprietary and maintained for **Lalgopal Essentials Retail Operations**.
