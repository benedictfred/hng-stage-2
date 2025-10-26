import { Router } from "express";
import {
  deleteCountry,
  getCountries,
  getCountryByName,
  getSummaryImage,
  refreshCountries,
} from "../controllers/country.controller";

const router = Router();

router.post("/refresh", refreshCountries);
router.get("/", getCountries);
router.get("/image", getSummaryImage);
router.get("/:name", getCountryByName);
router.delete("/:name", deleteCountry);

export default router;
