import axios from "axios";
import { prisma } from "../config/prisma";
import { Request, Response } from "express";
import { generateSummaryImage } from "../utils/generate-summary-img";
import fs from "fs";

const randomMultiplier = () =>
  Math.floor(Math.random() * (2000 - 1000 + 1) + 1000);

export const refreshCountries = async (req: Request, res: Response) => {
  try {
    const [countriesData, exchangeRates] = await Promise.all([
      axios.get(
        "https://restcountries.com/v2/all?fields=name,capital,region,population,flag,currencies"
      ),
      axios.get("https://open.er-api.com/v6/latest/USD"),
    ]);

    const rates = exchangeRates.data.rates;
    const now = new Date();

    for (const c of countriesData.data) {
      const name = c.name;
      const capital = c.capital || null;
      const region = c.region || null;
      const population = c.population || 0;
      const currency_code = c.currencies?.[0]?.code || null;
      const rate = currency_code ? rates[currency_code] || null : null;
      const estimated_gdp = rate ? (population * randomMultiplier()) / rate : 0;
      const flag_url = c.flag || null;

      await prisma.country.upsert({
        where: { name },
        update: {
          capital,
          region,
          population,
          currency_code,
          exchange_rate: rate,
          estimated_gdp,
          flag_url,
          last_refreshed_at: now,
        },
        create: {
          name,
          capital,
          region,
          population,
          currency_code,
          exchange_rate: rate,
          estimated_gdp,
          flag_url,
          last_refreshed_at: now,
        },
      });
    }

    await generateSummaryImage();

    res
      .status(201)
      .json({ message: "Countries refreshed successfully", time: now });
  } catch (error) {
    res.status(503).json({
      error: "External data source unavailable",
      details: (error as Error).message,
    });
  }
};

export const getCountries = async (req: Request, res: Response) => {
  try {
    const region =
      typeof req.query.region === "string" ? req.query.region : undefined;
    const currency =
      typeof req.query.currency === "string" ? req.query.currency : undefined;
    const sort =
      typeof req.query.sort === "string" ? req.query.sort : undefined;

    const countries = await prisma.country.findMany({
      where: {
        region: region ?? undefined,
        currency_code: currency ?? undefined,
      },
      orderBy:
        sort === "gdp_desc"
          ? { estimated_gdp: "desc" }
          : sort === "population_desc"
          ? { population: "desc" }
          : undefined,
    });

    if (countries.length === 0)
      return res.status(404).json({ error: "No countries found" });

    res.status(200).json(countries);
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message,
    });
  }
};

export const getCountryByName = async (req: Request, res: Response) => {
  const { name } = req.params;
  const country = await prisma.country.findUnique({ where: { name } });
  if (!country) return res.status(404).json({ error: "Country not found" });
  res.status(200).json(country);
};

export const deleteCountry = async (req: Request, res: Response) => {
  const { name } = req.params;
  try {
    await prisma.country.delete({ where: { name } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: "Country not found" });
  }
};

export const getStatus = async (req: Request, res: Response) => {
  const count = await prisma.country.count();
  const latest = await prisma.country.findFirst({
    orderBy: { last_refreshed_at: "desc" },
  });
  res.status(200).json({
    total_countries: count,
    last_refreshed_at: latest?.last_refreshed_at,
  });
};

export const getSummaryImage = async (req: Request, res: Response) => {
  const filePath = await generateSummaryImage();
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "Summary image not found" });
  }
  res.sendFile(filePath);
};
