import express from "express";

import productRoutes from "./routes/product.routes.js";
import { errorMiddleware } from "./middleware/error.middleware.js";

const app = express();

app.use(express.json());

app.use("/api/products", productRoutes);

// Always register error middleware after routes
app.use(errorMiddleware);

export default app;
