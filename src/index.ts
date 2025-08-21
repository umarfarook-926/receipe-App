import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import recipesRouter from "./routes/recipes.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_, res) => res.json({ ok: true }));

app.use("/api/recipes", recipesRouter);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
