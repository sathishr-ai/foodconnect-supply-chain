<div align="center">

# 🌿 FoodConnect — From Source to Safety

**An end-to-end B2B Food Supply Chain Tracking, Cold-Chain Quality Monitoring & QR Traceability Platform**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://expressjs.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](./LICENSE)

</div>

---

## 📖 Overview

**FoodConnect** connects **Suppliers (Farms)**, **Distributors (Logistics Fleets)**, **Retailers (Stores)**, and **Platform Administrators** in one unified, role-based workspace. Inspired by modern B2B commerce and logistics workflows, it combines **wholesale batch ordering**, **real-time shipment checkpoint tracking**, **cold-chain temperature & expiry monitoring**, and **scannable QR verification** from farm harvest to retail shelf.

---

## ✨ Key Features

- **🌾 Supplier Workspace:**
  - Register food batches with product images, source farm, harvest date, expiry date, and wholesale pricing.
  - Manage **partial-quantity B2B orders** (remaining stock stays live in the marketplace) and **restock** batches anytime.
  - Pack incoming retailer orders and generate/download **scannable crate QR shipping labels** (PNG & print-ready).
- **🚛 Distributor Workspace:**
  - Manage the **Dispatch Queue** for packed orders, assign carrier vehicles/drivers, and start route transit.
  - Log **live highway checkpoints** and **cold-chain temperature readings** with threshold alerts.
  - Verify farm pickups and log transit checkpoints directly via **QR Scan**.
- **🏪 Retailer Workspace:**
  - Browse and procure fresh farm lots in the **Farm Wholesale Marketplace** with custom/partial quantities.
  - Track **Incoming Deliveries** live, scan crate QR codes at the store dock (**Live Camera** or **QR Image Upload**), and accept stock into **Received Batches**.
  - Monitor store shelf life in **Expiry Management**.
- **🛡️ Admin & Public Traceability:**
  - Platform-wide **User Management**, **Shipment Monitoring**, **Quality Control**, and **Analytics & CSV Reports**.
  - **Public Consumer QR View** (`/?batch=<ID>`) exposing verified farm origin, checkpoints, and quality status without requiring login.
- **🔔 Role-Isolated Notifications:**
  - Dedicated real-time alerts per role (orders, packing, carrier pickups, reefer temperatures, dock arrivals, and escrow settlements).

---

## 🔄 End-to-End Supply Chain Workflow

```mermaid
flowchart LR
    A["1. Supplier<br/>Registers Batch & QR"] --> B["2. Retailer<br/>Orders Partial/Full Lot"]
    B --> C["3. Supplier<br/>Packs & Labels Crate"]
    C --> D["4. Distributor<br/>Dispatches & Logs Checkpoints"]
    D --> E["5. Retailer<br/>Scans QR at Dock & Accepts"]
    E --> F["6. Escrow Settled &<br/>Public QR Journey Live"]
```

---

## 🏗️ System Architecture

![FoodConnect System Architecture](./system_architecture_ppt.jpg)

| Layer                     | Technologies                                                                      |
| :------------------------ | :-------------------------------------------------------------------------------- |
| **Frontend**        | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, `qrcode`, `jsqr` |
| **Backend API**     | Node.js, Express 4, JWT Authentication, `bcryptjs`, CORS                        |
| **Database & Sync** | Supabase (PostgreSQL) + Browser `localStorage` offline-capable cache            |

---

## 📁 Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── routes/          # Auth, batches, shipments, quality, QR, notifications, users
│   │   ├── server.js        # Express API entrypoint
│   │   └── supabase.js      # Supabase client setup
│   └── package.json
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── src/
│   ├── lib/
│   │   ├── api.ts           # Typed REST API client
│   │   └── dynamicStore.ts  # B2B order lifecycle, partial stock & role-isolated notifications
│   ├── web/
│   │   ├── WebApp.tsx       # Role-based dashboards, marketplace, QR scanner & tracking UI
│   │   └── web.css          # Responsive desktop & mobile web styling
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```

---

## 🚀 Getting Started (Local Setup)

### 1. Prerequisites

- **Node.js** (v18+ recommended)
- **Supabase** project (run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor)

### 2. Environment Variables

Create a `.env` file in the project root (see `.env.example`):

```env
PORT=5000
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
JWT_SECRET=your_jwt_secret
CORS_ORIGIN=*
```

### 3. Install & Run

**Start the Backend API (`http://localhost:5000`):**

```bash
cd backend
npm install
npm start
```

**Start the Frontend (`http://localhost:8443`):**

```bash
npm install
npm run dev
```

---

## 🔐 Demo Accounts

| Role                                                 | Email                           | Password    |
| :--------------------------------------------------- | :------------------------------ | :---------- |
| **Supplier** *(Green Valley Farm)*           | `supplier@foodconnect.com`    | `demo123` |
| **Distributor** *(Southern Route Logistics)* | `distributor@foodconnect.com` | `demo123` |
| **Retailer** *(Chennai Fresh Mart)*          | `retailer@foodconnect.com`    | `demo123` |
| **Admin** *(FoodConnect Operations)*         | `admin@foodconnect.com`       | `demo123` |

*(You can reset local demo data anytime via **Settings → Reset Demo Data**.)*

---

## ☁️ Deployment Guide

- **Backend (Render / Railway):**
  - Root Directory: `backend`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, and `CORS_ORIGIN`.
- **Frontend (Vercel / Netlify):**
  - Framework: `Vite` | Build Command: `npm run build` | Output Directory: `dist`
  - Environment Variable: `VITE_API_BASE_URL=https://<your-backend-url>/api`

---

## 📱 Mobile Computing Highlights

- **3-Tier Client–Server Architecture:** Responsive React + Vite UI, Node.js/Express REST API, and Supabase PostgreSQL.
- **Disconnected Operation & Caching:** Local `localStorage` caching (`dynamicStore.ts`) keeps batch registration, QR decoding, and checkpoint updates functional during weak connectivity.
- **Context-Aware & Location Tracking:** Role-adapted workflows and live shipment checkpoint tracking from farm to store dock.
- **Hardware Integration:** Live device camera QR scanning (`getUserMedia` + `jsQR`) and QR image upload verification.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.

---

<div align="center">
  Built with ❤️ for transparent, traceable food supply chains — <strong>From Source to Safety</strong>.
</div>
