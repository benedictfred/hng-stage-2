import dotenv from "dotenv";
dotenv.config();

import express from "express";
import countryRoutes from "./routes/country.routes";
import { getStatus } from "./controllers/country.controller";
import { prisma } from "./config/prisma";

const PORT = process.env.PORT || 3000;
const app = express();

app.use(express.json());

app.use("/countries", countryRoutes);
app.get("/status", getStatus);

prisma
  .$connect()
  .then(() => {
    console.log("Connected to the database");
  })
  .catch((err: Error) => {
    console.error("Failed to connect to the database:", err);
  });

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
