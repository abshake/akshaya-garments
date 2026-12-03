# Akshaya Garments — Product Catalog Website

## Setup
1. Open `build.py` and set `WHATSAPP_NUMBER` to your WhatsApp number with country code (for example `"919876543210"`).
2. Add or update your product folders inside `PRODUCTS/`. Each product folder should contain:
   - Variant images (`.jpeg`, `.jpg`, `.png`, `.webp`)
   - `Description.txt` with the product details
3. Run the Python build script:
   ```bash
   python3 build.py
   ```
   This updates `product.json` and refreshes the offline fallback data inside `index.html`.

## Updating Products & Sold Variants
- **New product launched:** Create a new folder inside `PRODUCTS/`, add its images and `Description.txt`, then run `python3 build.py`.
- **Variant sold:** Delete that variant's image from its product folder, then run `python3 build.py`. The next available image automatically becomes the home page cover image.
