# MealMuse Backend Server

Backend API server for the MealMuse mobile app. Provides recipe search from legitimate sources with proper attribution.

## Features

- ✅ **Real Recipe Data**: Curated dataset with proper attribution
- ✅ **No API Keys Required**: Works offline with local dataset
- ✅ **Fast Search**: Search recipes by title, description, or ingredients
- ✅ **Proper Attribution**: All recipes include source, license, and attribution
- ✅ **CORS Enabled**: Ready for React Native app connections

## Quick Start

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Start the Server

```bash
npm start
```

The server will start on `http://localhost:3000`

### 3. Test the API

Open your browser or use curl:

```bash
# Health check
curl http://localhost:3000/health

# Search for chicken recipes
curl "http://localhost:3000/api/search?q=chicken"

# Get specific recipe
curl http://localhost:3000/api/recipe/1
```

## API Endpoints

### `GET /health`

Health check endpoint to verify server is running.

**Response:**
```json
{
  "status": "ok",
  "message": "MealMuse backend is running",
  "recipeCount": 10,
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

### `GET /api/search?q=query`

Search recipes by keyword.

**Query Parameters:**
- `q` (required): Search query
- `limit` (optional): Max results to return (default: 10)

**Example:**
```bash
curl "http://localhost:3000/api/search?q=chicken&limit=5"
```

**Response:**
```json
{
  "query": "chicken",
  "count": 2,
  "total": 2,
  "recipes": [
    {
      "id": "3",
      "title": "Honey Garlic Chicken",
      "description": "Juicy chicken with sweet glaze",
      "prepTime": "25 mins",
      "servings": 4,
      "image": "...",
      "ingredients": [...],
      "instructions": [...],
      "sourceUrl": "https://www.themealdb.com/meal/52824",
      "sourceName": "TheMealDB",
      "license": "CC BY-SA 3.0"
    }
  ]
}
```

---

### `GET /api/recipe/:id`

Get full recipe details by ID.

**URL Parameters:**
- `id` (required): Recipe ID

**Example:**
```bash
curl http://localhost:3000/api/recipe/1
```

**Response:**
```json
{
  "id": "1",
  "title": "Classic Spaghetti Carbonara",
  "description": "Creamy Italian pasta...",
  "prepTime": "20 mins",
  "servings": 4,
  "image": "...",
  "ingredients": [
    "400g spaghetti",
    "200g bacon or pancetta, diced",
    ...
  ],
  "instructions": [
    "Cook spaghetti in salted boiling water...",
    ...
  ],
  "sourceUrl": "https://www.themealdb.com/meal/52771",
  "sourceName": "TheMealDB",
  "license": "CC BY-SA 3.0",
  "attributionText": "Recipe data from TheMealDB.com"
}
```

---

### `GET /api/recipes`

Get all recipes with pagination.

**Query Parameters:**
- `limit` (optional): Max recipes to return (default: 20)
- `offset` (optional): Skip N recipes (default: 0)

**Example:**
```bash
curl "http://localhost:3000/api/recipes?limit=5&offset=0"
```

**Response:**
```json
{
  "total": 10,
  "limit": 5,
  "offset": 0,
  "count": 5,
  "recipes": [...]
}
```

## Recipe Data Attribution

All recipes in our dataset include proper attribution:

- **TheMealDB**: Licensed under CC BY-SA 3.0
  - URL: https://www.themealdb.com
  - Free recipe API with open data

- **Public Domain Recipes**: Public Domain
  - No attribution required but included for transparency

## Development

### Run with Auto-Reload

```bash
npm run dev
```

Uses `nodemon` to automatically restart when files change.

### Add More Recipes

Edit `data/recipes.json` and add new recipes with this structure:

```json
{
  "id": "unique-id",
  "title": "Recipe Name",
  "image": "https://image-url.com/image.jpg",
  "description": "Brief description",
  "prepTime": "30 mins",
  "servings": 4,
  "ingredients": ["ingredient 1", "ingredient 2"],
  "instructions": ["step 1", "step 2"],
  "sourceUrl": "https://source-url.com",
  "sourceName": "Source Name",
  "license": "CC BY-SA 3.0",
  "attributionText": "Optional attribution text"
}
```

**Important**: Always include proper attribution! Only add recipes from:
- Public domain sources
- CC-licensed sources (CC0, CC BY, CC BY-SA)
- APIs that allow redistribution (like TheMealDB)
- Your own original recipes

## Future Enhancements

Phase 2 will add live web recipe search:

1. **Option A**: Integrate free recipe APIs
   - TheMealDB API (already sourced)
   - Spoonacular API (free tier available)
   - Edamam Recipe API

2. **Option B**: Schema.org Recipe scraping
   - Whitelist trusted recipe sites
   - Extract JSON-LD structured data
   - Verify reuse permissions

3. **Caching Layer**
   - Cache API responses locally
   - Reduce API calls
   - Faster responses

## Connecting from Mobile App

The React Native app should connect to:

```
http://localhost:3000
```

For iOS Simulator: `http://localhost:3000`
For Android Emulator: `http://10.0.2.2:3000`
For Physical Device: `http://YOUR_COMPUTER_IP:3000`

## Troubleshooting

**Port already in use:**
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or change port in .env
PORT=3001
```

**Can't connect from mobile app:**
- Make sure server is running (`npm start`)
- Check firewall settings
- For physical devices, use your computer's local IP
- iOS Simulator should use `localhost`

## License

MIT License - See LICENSE file for details

Recipe data is licensed separately according to each source's terms (see attribution in each recipe).
