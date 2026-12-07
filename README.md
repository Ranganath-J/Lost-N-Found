# LOST N FOUND

A simple full-stack MERN community board where college students can report **LOST** or **FOUND** items, search and filter open listings, view poster contact details when logged in, manage their own posts, and see automated **Possible Matches** ranked by similarity.

## Tech Stack

- **Frontend:** React (Vite), React Router, Axios, plain CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB + Mongoose ODM
- **Auth:** JWT (`jsonwebtoken`) + `bcryptjs`
- **Image Uploads:** `multer` (memory storage, max 5 MB, JPG/PNG/WEBP) + Cloudinary (with automatic local `/server/uploads` fallback when Cloudinary keys are left blank)

## Project Structure

```text
Track-it/
  README.md
  .gitignore
  server/
    .env.example
    package.json
    server.js
    app.js
    seed.js
    config/
      db.js
      cloudinary.js
    models/
      User.js
      Post.js
    middleware/
      auth.js
      upload.js
      errorHandler.js
    routes/
      authRoutes.js
      postRoutes.js
    controllers/
      authController.js
      postController.js
    utils/
      matcher.js
      uploadToCloudinary.js
    tests/
      matcher.test.js
  client/
    .env.example
    package.json
    vite.config.js
    index.html
    src/
      main.jsx
      App.jsx
      api/axios.js
      context/AuthContext.jsx
      utils/constants.js
      components/
        Navbar.jsx
        PostCard.jsx
        PostForm.jsx
        SearchFilters.jsx
        MatchList.jsx
        ProtectedRoute.jsx
        Loader.jsx
        ConfirmDialog.jsx
      pages/
        Home.jsx
        Login.jsx
        Register.jsx
        CreatePost.jsx
        EditPost.jsx
        PostDetail.jsx
        MyPosts.jsx
        NotFound.jsx
      styles/
        global.css
```

## Setup & Running Locally

### 1. Prerequisites
- Node.js **18+**
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a free **MongoDB Atlas** cluster
- *(Optional)* Cloudinary account for cloud image hosting (if left empty in `.env`, uploaded images are stored in `server/uploads/` locally)

### 2. Backend Setup (`server/`)
```bash
cd server
npm install
cp .env.example .env
```
Edit `server/.env` and set at least `MONGO_URI` and a long random `JWT_SECRET`.

Seed demo data (3 users + 12 posts with 4 matching pairs):
```bash
node seed.js
```
Demo login credentials:
- `aarav@campus.edu` / `Test@1234`
- `priya@campus.edu` / `Test@1234`
- `rohan@campus.edu` / `Test@1234`

Run the backend server:
```bash
npm run dev
```
The API will run at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### 3. Frontend Setup (`client/`)
Open a new terminal:
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173` in your browser.

### 4. Running Unit Tests (Matching Algorithm)
```bash
cd server
npm test
```

## How the Matching Algorithm Works (`server/utils/matcher.js`)

For a given post $P$:
1. Queries `OPEN` posts of the **opposite type** (`LOST` vs `FOUND`) within $\pm 30$ days (preferring the same category, relaxing if fewer than 5 candidates exist).
2. Tokenizes `title + description` (lowercased, punctuation removed, stop words filtered, light plural `"s"` stripping).
3. Scores each candidate out of 100:
   - **60 pts:** Jaccard similarity of keyword sets
   - **15 pts:** Same category
   - **15 pts:** Shared location word
   - **10 pts:** Date proximity within 30 days
4. Returns the top 5 matches scoring $\ge 25$ along with human-readable reasons.

## Screenshots

*(Add screenshots of the Home feed, Post Detail with Possible Matches, Report Item form, and My Posts page here after running the app locally.)*
