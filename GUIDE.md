# Step-by-Step Guide: From localStorage Frontend to MERN Backend

Use this to (a) rebuild the project yourself, (b) explain it to your professor.

## Syllabus checklist (from your class board)

| Topic | Status | Where |
|---|---|---|
| HTML, CSS, JS | done | `client/src/styles`, React JSX |
| Express.js | done | `server/app.js`, `routes/`, `controllers/` |
| Node.js | done | `server/server.js`, npm packages, `.env`, `fs`/`path` for uploads |
| Multer | done | `middleware/upload.js` (products + avatar) |
| Authentication and Authorization | done | `middleware/auth.js` (JWT, bcrypt, roles, ownership) |
| MongoDB | done | `models/` (User, Product, Order, Review, Message), aggregation in `adminController` |
| React.js (optional) | done | `client/src` |

## 0. The big picture

| Before (your zip) | After (this project) |
|---|---|
| Users, cart, orders in `localStorage` | Users, products, orders in **MongoDB** |
| Plain-text password compare in JS | **bcrypt** hash + **JWT** token |
| Anyone can open any page | **Authorization**: `user` / `admin` roles, protected routes |
| Products hard-coded in `script.js` | Products from API, admin can add/edit/delete with **multer** image upload |
| Vanilla HTML pages | **React** (Vite) single-page app |

```
React (5173)  --fetch /api/...-->  Express (5000)  --Mongoose-->  MongoDB
   Context: Auth, Cart            routes → middleware → controller → model
```
Request flow in one line: **route** → `protect` (is the JWT valid?) → `authorize('admin')` (right role?) → `multer` (parse file) → `validate` (express-validator) → **controller** → **model** → JSON → `errorHandler` on any failure.

## 1. Tools (Windows)
Node.js LTS, Git, VS Code, Postman, and MongoDB: either **MongoDB Atlas free tier** (easiest: create cluster → Database Access user → Network Access `0.0.0.0/0` → Connect → copy URI) or MongoDB Community + Compass.

## 2. Build order (each step = one git commit)

1. **Init repo & folders** – `mkdir server client`, `git init`. Commit: `chore: project structure`.
2. **Server setup** – `cd server && npm init -y && npm i express mongoose bcryptjs jsonwebtoken multer cors helmet morgan dotenv express-validator express-rate-limit winston`, `npm i -D nodemon`. Add `.env` (`PORT`, `MONGO_URI`, `JWT_SECRET`) and `.gitignore` (`node_modules`, `.env`, `logs`). 
3. **Folder structure (explain to professor)** – `models/` (schemas), `controllers/` (logic), `routes/` (URL → controller), `middleware/` (auth, upload, validate, errors), `utils/` (logger, AppError), `config/db.js`, `app.js` (express config) vs `server.js` (starts listening, which makes it testable).
4. **MongoDB connection** – `config/db.js` uses `mongoose.connect(process.env.MONGO_URI)`. Server exits if the DB is unreachable.
5. **Models** – `User` (hashed password, `select:false`, `role` enum, `avatar`, `wishlist`), `Product` (your fields; `stock` is now a number instead of "In Stock"), `Order` (items store a **price snapshot**, shipping, status enum). Constraints (`required`, `enum`, `min`, `unique`) are the first validation layer.
6. **Authentication** – `register`: check duplicate → `User.create` (a `pre('save')` hook hashes the password with bcrypt) → return JWT. `login`: find user with `+password`, `bcrypt.compare`, return JWT `{id, role}` valid 7 days. Role is **never** read from the request body.
7. **Auth middleware** – `protect` reads `Authorization: Bearer <token>`, `jwt.verify`, loads the user into `req.user`. `authorize('admin')` compares `req.user.role`. *Authentication = who are you; Authorization = what may you do.*
8. **Multer** – `middleware/upload.js`: `diskStorage` (unique filename), `fileFilter` (only jpg/png/webp), `limits` (2 MB). Used as `upload.single('image')` on product routes and `upload.single('avatar')` for profile. Files are served by `express.static('/uploads')`; only the path is saved in MongoDB. Frontend must send `FormData` (multipart), not JSON.
9. **Products API** – list with search/filter/sort/pagination (done in MongoDB, not in the browser), CRUD for admin only. Old image file is deleted on update/delete.
10. **Orders API** – the most important logic: the client sends only `{productId, quantity}`; the server re-reads prices from DB (**never trust the client**), decrements stock with `findOneAndUpdate({stock:{$gte:qty}}, {$inc:{stock:-qty}})` (atomic → no overselling), rolls back on failure, and saves the order. Users see only their own orders (403 otherwise); admin updates status; cancelling restocks.
11. **Validation, errors, logging** – `express-validator` rules per route (422 with field list); `AppError` + `asyncHandler` + one global `errorHandler` (handles Mongoose cast/duplicate/validation, multer errors, JWT errors); `winston` writes `logs/combined.log` and `logs/error.log`, `morgan` logs each request; `helmet`, `cors`, rate-limit on `/api/auth`.
12. **Seed script** – `npm run seed` imports your 21 products and creates the admin user.
13. **Test with Postman** – register → login → copy token → call protected routes. Then run `npm test` (9 automated tests).
14. **React** – `npm create vite@latest client -- --template react`, `npm i react-router-dom`. Add proxy in `vite.config.js` (`/api` and `/uploads` → `localhost:5000`). Then:
    - `api.js`: fetch wrapper adding the JWT header.
    - `AuthContext`: user state, login/register/logout, restores session from the saved token via `/auth/me`.
    - `CartContext`: cart in React state (+ localStorage as a convenience only).
    - `Protected` route component (redirect to `/login`, or `/` if not admin).
    - Pages: Home (search/filter/pagination → API), Login/Register, Checkout (server validation errors shown), Orders, Wishlist, Profile (avatar upload), Admin (products CRUD + image upload, order status, users).
15. **README, API docs, screenshots, Docker** – already included.

### Extra features added later (mention these for bonus impression)
- **Reviews and ratings** (`Review` model, unique index per user and product, cached average on the product).
- **Admin overview**: revenue, orders by status, 7-day chart, low-stock list (MongoDB `aggregate` + `$group`).
- **Contact form** saved to MongoDB, readable by admin only.
- **Customer order tracker** with cancel (allowed only while "Order Placed"; stock is restored).
- **Profile**: change name, password (re-hashed), photo upload.
- UI: dark/light theme, loading skeletons, toasts, clickable hero diagram that filters by system, keyboard-friendly modal (Esc closes), fallback image if a product image fails.

## 3. Mapping to your 25-mark evaluation

| Criterion (marks) | What to show |
|---|---|
| Functionality & robustness (10) | Wrong password → 401; weak input → 422 messages; 3 MB file → rejected; ordering more than stock → 409; user opening `/admin` → redirected; user calling admin API in Postman → 403 |
| Code quality & depth (5) | Folder structure above; JWT + bcrypt + RBAC + atomic stock; centralized error handling |
| Git & docs (5) | One commit per step in section 2, `README.md` (API table), screenshots (login, shop, cart, admin, Postman, `logs/`) |
| Presentation / deployment (5) | Live demo + `docker compose up --build`; optionally deploy API on Render, DB on Atlas, React on Vercel/Netlify (set `VITE_API_URL`, `CLIENT_URL`) |

## 4. Five-minute demo script
1. Open MongoDB Compass/Atlas: show `users` (password is a hash), `products`, `orders`.
2. Register a user → show JWT in browser DevTools → Application → Local Storage.
3. Add to cart → checkout with bad phone → validation error → fix → order placed → stock decreased in Atlas.
4. Postman: call `POST /api/products` with the user token → **403**. Without token → **401**.
5. Login as admin → add a product with an image (multer) → image appears in shop and in `server/uploads`.
6. Admin → change an order to *Cancelled* → stock restored.
7. Show `server/logs/combined.log`, then run `npm test`.

## 5. Likely viva questions (short answers)
- **Why JWT?** Stateless: server needs no session store; token carries `id` + `role`, signed with `JWT_SECRET`.
- **Why bcrypt?** One-way salted hash; even a DB leak does not reveal passwords.
- **Authentication vs authorization?** See step 7.
- **How does multer work?** Middleware that parses `multipart/form-data`, applies filter and size limit, saves the file, and puts metadata in `req.file`.
- **Why recompute price on the server?** The browser can be tampered with; the test `order: server-side pricing` proves a fake price is ignored.
- **How do you avoid overselling?** Atomic conditional `$inc` in one MongoDB operation.
- **Why `app.js` and `server.js` separate?** Tests import `app` without opening a port.
- **What would you add next?** Refresh tokens, real payment gateway (Razorpay test mode), image storage on Cloudinary, email verification.

- **How is the average rating kept correct?** After every review change the server recalculates it and stores `ratingAvg` and `ratingCount` on the product.
- **Why aggregation for the dashboard?** MongoDB groups and sums on the database side (`$group`, `$sum`), instead of loading every order into Node.
- **Can a user cancel a shipped order?** No: the server returns 409, checked in `orderController.cancelMine`.

## 6. Windows notes
Copy env file: `copy .env.example .env`. Run two terminals (API and client). If PowerShell blocks `npm`, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
