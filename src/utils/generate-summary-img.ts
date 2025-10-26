import { createCanvas } from "canvas";
import { prisma } from "../config/prisma";
import path from "path";
import fs from "fs";

export const generateSummaryImage = async () => {
  const totalCountries = await prisma.country.count();
  const latest = await prisma.country.findFirst({
    orderBy: { last_refreshed_at: "desc" },
    select: { last_refreshed_at: true },
  });

  const topCountries = await prisma.country.findMany({
    orderBy: { estimated_gdp: "desc" },
    take: 5,
    select: { name: true, estimated_gdp: true },
  });

  const width = 800;
  const height = 400;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f4f4f4";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#2E2E2E";
  ctx.font = "bold 28px Arial";
  ctx.fillText("Country Summary Snapshot", 50, 50);

  ctx.font = "20px Arial";
  ctx.fillText(`Total Countries: ${totalCountries}`, 50, 100);
  ctx.fillText(
    `Last Refreshed: ${
      latest?.last_refreshed_at?.toISOString().slice(0, 19) || "N/A"
    }`,
    50,
    130
  );

  ctx.fillText("Top 5 Countries by GDP:", 50, 180);
  ctx.font = "18px Arial";
  topCountries.forEach((c: any, i: number) => {
    ctx.fillText(
      `${i + 1}. ${c.name} — ${c.estimated_gdp?.toFixed(2) || 0}`,
      60,
      210 + i * 30
    );
  });

  ctx.font = "16px Arial";
  ctx.fillStyle = "#666";
  ctx.fillText("Generated automatically by Country Currency API", 50, 370);

  const filePath = path.join(process.cwd(), "cache", "summary.png");
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, canvas.toBuffer("image/png"));

  return filePath;
};
