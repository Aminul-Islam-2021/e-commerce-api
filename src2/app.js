import express from "express";
import cors from "cors";

import mediaRoutes from "./modules/media/media.routes.js";

import { errorMiddleware } from "./middleware/error.middleware.js";

const app = express();

app.use(cors());

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Centralized media management
app.use("/api/media", mediaRoutes);

// Other business routes
// app.use("/api/products", productRoutes);
// app.use("/api/banners", bannerRoutes);
// app.use("/api/categories", categoryRoutes);

app.use(errorMiddleware);

export default app;


// 12. Complete API endpoint reference
// Your centralized media module now has these endpoints:
// Method Endpoint Function
// POST /api/media/single Upload one image
// POST /api/media/multiple Upload multiple images
// GET /api/media/my-media Get user's media
// GET /api/media/:id Get one media group
// DELETE /api/media/:id Delete unassigned media
// DELETE /api/media Delete multiple unassigned media
// Example upload request:
// POST /api/media/multiple
// Content-Type: multipart/form-data

