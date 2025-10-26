# Country Currency & Exchange API

A RESTful API that fetches country data from external APIs, stores it in a database, and provides CRUD operations with currency exchange rate calculations.

## 🚀 Features

- Fetch and cache country data from REST Countries API
- Retrieve real-time exchange rates from Exchange Rate API
- Calculate estimated GDP based on population and exchange rates
- Generate summary images with top countries by GDP
- Support for filtering and sorting countries
- Full CRUD operations on country data
- PostgreSQL database with Prisma ORM
- Prisma Accelerate for enhanced performance

## 📋 Prerequisites

- Node.js (v18 or higher)
- PostgreSQL database (or Prisma Accelerate connection)
- npm or yarn package manager

## 🛠️ Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd hng-stage-two
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   Create a `.env` file in the root directory:

   ```env
   DATABASE_URL="your-database-connection-string"
   PORT=3000
   ```

   For Prisma Accelerate (recommended):

   ```env
   DATABASE_URL="prisma+postgres://accelerate.prisma-data.net/?api_key=your-api-key"
   PORT=3000
   ```

4. **Generate Prisma Client**

   ```bash
   npx prisma generate
   ```

5. **Push database schema**

   ```bash
   npx prisma db push
   ```

6. **Start the development server**

   ```bash
   npm run dev
   ```

   The server will start on `http://localhost:3000`

## 📊 Database Schema

### Country Model

| Field               | Type     | Description                     |
| ------------------- | -------- | ------------------------------- |
| `id`                | String   | Auto-generated UUID             |
| `name`              | String   | Country name (unique, required) |
| `capital`           | String?  | Capital city (optional)         |
| `region`            | String?  | Geographic region (optional)    |
| `population`        | Int      | Total population (required)     |
| `currency_code`     | String?  | Currency code (e.g., NGN, USD)  |
| `exchange_rate`     | Float?   | Exchange rate against USD       |
| `estimated_gdp`     | Float?   | Calculated GDP estimate         |
| `flag_url`          | String?  | Country flag image URL          |
| `last_refreshed_at` | DateTime | Last update timestamp           |

## 🔌 API Endpoints

### 1. Refresh Countries Data

Fetch latest country data and exchange rates from external APIs.

**Endpoint:** `POST /countries/refresh`

**Response:** `201 Created`

```json
{
  "message": "Countries refreshed successfully",
  "time": "2025-10-26T12:00:00.000Z"
}
```

**Behavior:**

- Fetches data from REST Countries API
- Retrieves exchange rates from Exchange Rate API
- Calculates `estimated_gdp = population × random(1000–2000) ÷ exchange_rate`
- Updates existing countries or creates new ones (upsert by name)
- Generates a summary image after successful refresh
- Returns `503 Service Unavailable` if external APIs fail

### 2. Get All Countries

Retrieve all countries with optional filtering and sorting.

**Endpoint:** `GET /countries`

**Query Parameters:**

- `region` - Filter by region (e.g., `?region=Africa`)
- `currency` - Filter by currency code (e.g., `?currency=NGN`)
- `sort` - Sort results (`gdp_desc` or `population_desc`)

**Examples:**

```
GET /countries
GET /countries?region=Africa
GET /countries?currency=NGN
GET /countries?region=Africa&sort=gdp_desc
```

**Response:** `200 OK`

```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Nigeria",
    "capital": "Abuja",
    "region": "Africa",
    "population": 206139589,
    "currency_code": "NGN",
    "exchange_rate": 1600.23,
    "estimated_gdp": 25767448125.2,
    "flag_url": "https://flagcdn.com/ng.svg",
    "last_refreshed_at": "2025-10-26T18:00:00.000Z"
  }
]
```

### 3. Get Country by Name

Retrieve a specific country by name.

**Endpoint:** `GET /countries/:name`

**Example:** `GET /countries/Nigeria`

**Response:** `200 OK`

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Nigeria",
  "capital": "Abuja",
  "region": "Africa",
  "population": 206139589,
  "currency_code": "NGN",
  "exchange_rate": 1600.23,
  "estimated_gdp": 25767448125.2,
  "flag_url": "https://flagcdn.com/ng.svg",
  "last_refreshed_at": "2025-10-26T18:00:00.000Z"
}
```

**Error Response:** `404 Not Found`

```json
{
  "error": "Country not found"
}
```

### 4. Delete Country

Delete a country record from the database.

**Endpoint:** `DELETE /countries/:name`

**Example:** `DELETE /countries/Nigeria`

**Response:** `204 No Content`

**Error Response:** `404 Not Found`

```json
{
  "error": "Country not found"
}
```

### 5. Get Status

Get total countries count and last refresh timestamp.

**Endpoint:** `GET /status`

**Response:** `200 OK`

```json
{
  "total_countries": 250,
  "last_refreshed_at": "2025-10-26T18:00:00.000Z"
}
```

### 6. Get Summary Image

Retrieve the generated summary image with country statistics.

**Endpoint:** `GET /countries/image`

**Response:** `200 OK` (PNG image)

The image contains:

- Total number of countries
- Top 5 countries by estimated GDP
- Timestamp of last refresh

**Error Response:** `404 Not Found`

```json
{
  "error": "Summary image not found"
}
```

## 🔄 Data Processing Logic

### Currency Handling

- **Multiple currencies:** Only the first currency code is stored
- **Empty currencies array:**
  - `currency_code` = `null`
  - `exchange_rate` = `null`
  - `estimated_gdp` = `0`
  - Country is still stored
- **Currency not found in exchange rates:**
  - `exchange_rate` = `null`
  - `estimated_gdp` = `null`
  - Country is still stored

### Update vs Insert Logic

- Countries are matched by **name** (case-insensitive)
- **If exists:** Update all fields with fresh data and new random multiplier
- **If new:** Insert as new record
- Random multiplier (1000-2000) is regenerated on each refresh

### GDP Calculation

```
estimated_gdp = population × random(1000-2000) ÷ exchange_rate
```

## 🎨 Image Generation

After successful refresh, a summary image is generated at `cache/summary.png` containing:

- Total countries in database
- Top 5 countries by estimated GDP
- Last refresh timestamp
- Generated using Canvas API

## ⚠️ Error Handling

The API returns consistent JSON error responses:

| Status Code | Error Type               | Example Response                                                    |
| ----------- | ------------------------ | ------------------------------------------------------------------- |
| `400`       | Validation Error         | `{ "error": "Validation failed", "details": {...} }`                |
| `404`       | Resource Not Found       | `{ "error": "Country not found" }`                                  |
| `500`       | Internal Server Error    | `{ "error": "Internal server error" }`                              |
| `503`       | External API Unavailable | `{ "error": "External data source unavailable", "details": "..." }` |

## 🌐 External APIs

1. **REST Countries API**

   ```
   https://restcountries.com/v2/all?fields=name,capital,region,population,flag,currencies
   ```

2. **Exchange Rate API**
   ```
   https://open.er-api.com/v6/latest/USD
   ```

## 🏗️ Project Structure

```
hng-stage-two/
├── src/
│   ├── config/
│   │   └── prisma.ts           # Prisma client configuration
│   ├── controllers/
│   │   └── country.controller.ts # Business logic and handlers
│   ├── routes/
│   │   └── country.routes.ts   # API route definitions
│   ├── utils/
│   │   └── generate-summary-img.ts # Image generation utility
│   └── index.ts                # Application entry point
├── prisma/
│   └── schema.prisma           # Database schema
├── cache/
│   └── summary.png             # Generated summary image
├── .env                        # Environment variables
├── package.json                # Dependencies and scripts
├── tsconfig.json               # TypeScript configuration
└── README.md                   # This file
```

## 🧪 Testing the API

### Using cURL

1. **Refresh countries data:**

   ```bash
   curl -X POST http://localhost:3000/countries/refresh
   ```

2. **Get all countries:**

   ```bash
   curl http://localhost:3000/countries
   ```

3. **Get countries in Africa:**

   ```bash
   curl "http://localhost:3000/countries?region=Africa"
   ```

4. **Get countries sorted by GDP:**

   ```bash
   curl "http://localhost:3000/countries?sort=gdp_desc"
   ```

5. **Get specific country:**

   ```bash
   curl http://localhost:3000/countries/Nigeria
   ```

6. **Get status:**

   ```bash
   curl http://localhost:3000/status
   ```

7. **Download summary image:**

   ```bash
   curl http://localhost:3000/countries/image -o summary.png
   ```

8. **Delete a country:**
   ```bash
   curl -X DELETE http://localhost:3000/countries/Nigeria
   ```

### Using Postman

Import the following requests into Postman:

1. POST `http://localhost:3000/countries/refresh`
2. GET `http://localhost:3000/countries`
3. GET `http://localhost:3000/countries/Nigeria`
4. GET `http://localhost:3000/status`
5. GET `http://localhost:3000/countries/image`
6. DELETE `http://localhost:3000/countries/Nigeria`

## 📦 Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npx prisma studio` - Open Prisma Studio (database GUI)
- `npx prisma db push` - Push schema changes to database
- `npx prisma generate` - Generate Prisma Client

## 🔧 Technologies Used

- **Runtime:** Node.js
- **Framework:** Express.js
- **Language:** TypeScript
- **Database:** PostgreSQL
- **ORM:** Prisma
- **HTTP Client:** Axios
- **Image Processing:** Canvas
- **Accelerator:** Prisma Accelerate

## 📝 Environment Variables

| Variable       | Description                  | Required |
| -------------- | ---------------------------- | -------- |
| `DATABASE_URL` | PostgreSQL connection string | Yes      |
| `PORT`         | Server port (default: 3000)  | No       |

## 🚨 Important Notes

1. **Database Provider:** The schema uses PostgreSQL. If using MySQL, update `provider` in `prisma/schema.prisma`
2. **Prisma Accelerate:** Current setup uses Prisma Accelerate for enhanced performance
3. **Cache Directory:** Ensure write permissions for the `cache/` directory
4. **External API Limits:** Be aware of rate limits on external APIs
5. **Data Refresh:** Run `/countries/refresh` periodically to keep data up-to-date

## 🐛 Troubleshooting

### Database Connection Issues

If you encounter P1001 errors:

1. Verify your `DATABASE_URL` is correct
2. Check database server is running
3. Ensure IP is whitelisted (for cloud databases)
4. Verify SSL configuration if required

### Image Generation Fails

If image generation fails:

1. Ensure `canvas` package is properly installed
2. Install system dependencies (for Linux):
   ```bash
   sudo apt-get install build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
   ```

### Prisma Client Not Found

Run:

```bash
npx prisma generate
```

## 👤 Author

**Nebolisa Ugochukwu**

---

**Built for HNG Internship Stage Two Project**
