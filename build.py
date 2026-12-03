#!/usr/bin/env python3
"""
Akshaya Garments - Static Catalog Builder
Scans the PRODUCTS/ folder, reads each product's images and Description.txt,
generates product.json, and updates the embedded fallback data in index.html.

Usage:
    python3 build.py
"""

import json
import re
from datetime import datetime
from pathlib import Path

# ==========================================
# CONFIGURATION - Edit these values as needed
# ==========================================
COMPANY_NAME = "Akshaya Garments"
COMPANY_ABOUT = "Based out of Tirupur, we have three Registered brands \"Live Reporter\", \"M-One\" and \"Back Stitch\". We have 30+ years of experience in the field of garments manufacturing. All our products are of atmost quality. We supply our products to wholesalers and retailers across india."
# Enter your WhatsApp number with country code, digits only (e.g., "919876543210" for India)
WHATSAPP_NUMBER = "919566422232"

PRODUCTS_DIR = "PRODUCTS"
OUTPUT_JSON = "product.json"
INDEX_HTML = "index.html"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
# ==========================================


def natural_sort_key(text: str):
    """Sort strings with numbers naturally: 1.jpeg, 2.jpeg, ..., 10.jpeg."""
    return [
        int(part) if part.isdigit() else part.lower()
        for part in re.split(r"(\d+)", text)
    ]


def slugify(text: str) -> str:
    """Create a URL-safe product ID from folder name."""
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", text.strip().lower()).strip("-")
    return slug or "product"


def read_description(product_path: Path) -> str:
    """Read Description.txt (case-insensitive match) if present."""
    for item in product_path.iterdir():
        if item.is_file() and item.name.lower() == "description.txt":
            try:
                return item.read_text(encoding="utf-8").strip()
            except UnicodeDecodeError:
                return item.read_text(encoding="latin-1").strip()
    return ""


def scan_products(base_dir: Path) -> list:
    """Scan PRODUCTS/ directory for product folders, images, and descriptions."""
    products_root = base_dir / PRODUCTS_DIR
    if not products_root.exists() or not products_root.is_dir():
        print(f"Warning: '{PRODUCTS_DIR}' folder not found at {products_root}")
        return []

    products = []
    seen_ids = {}

    folders = sorted(
        [p for p in products_root.iterdir() if p.is_dir() and not p.name.startswith(".")],
        key=lambda p: natural_sort_key(p.name),
    )

    for folder in folders:
        images = sorted(
            [
                f
                for f in folder.iterdir()
                if f.is_file()
                and not f.name.startswith(".")
                and f.suffix.lower() in IMAGE_EXTENSIONS
            ],
            key=lambda f: natural_sort_key(f.name),
        )

        # Skip folders with no available images (all variants sold)
        if not images:
            print(f"Skipping '{folder.name}' (no images remaining)")
            continue

        base_id = slugify(folder.name)
        count = seen_ids.get(base_id, 0)
        seen_ids[base_id] = count + 1
        product_id = base_id if count == 0 else f"{base_id}-{count + 1}"

        # Use POSIX-style relative paths for web compatibility
        rel_images = [f"{PRODUCTS_DIR}/{folder.name}/{img.name}" for img in images]
        description = read_description(folder)

        products.append(
            {
                "id": product_id,
                "name": folder.name,
                "description": description,
                "cover_image": rel_images[0],
                "images": rel_images,
                "variant_count": len(rel_images),
            }
        )

    return products


def update_index_html(base_dir: Path, payload: dict) -> None:
    """Update embedded JSON fallback in index.html so it also works offline/file://."""
    index_path = base_dir / INDEX_HTML
    if not index_path.exists():
        print(f"Warning: {INDEX_HTML} not found, skipping HTML fallback update.")
        return

    html = index_path.read_text(encoding="utf-8")
    start_marker = "<!-- PRODUCT_DATA_START -->"
    end_marker = "<!-- PRODUCT_DATA_END -->"

    if start_marker not in html or end_marker not in html:
        print(f"Warning: Data markers not found in {INDEX_HTML}.")
        return

    json_text = json.dumps(payload, indent=2, ensure_ascii=False)
    # Prevent accidental </script> closing inside JSON
    json_text = json_text.replace("</", "<\\/")

    new_block = (
        f"{start_marker}\n"
        f'  <script id="product-data" type="application/json">\n{json_text}\n  </script>\n'
        f"  {end_marker}"
    )

    pattern = re.compile(
        re.escape(start_marker) + r".*?" + re.escape(end_marker),
        re.DOTALL,
    )
    updated_html = pattern.sub(lambda _: new_block, html, count=1)
    index_path.write_text(updated_html, encoding="utf-8")


def main():
    base_dir = Path(__file__).resolve().parent
    products = scan_products(base_dir)

    payload = {
        "company": {
            "name": COMPANY_NAME,
            "about": COMPANY_ABOUT,
            "whatsapp": re.sub(r"\D", "", WHATSAPP_NUMBER),
        },
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "total_products": len(products),
        "products": products,
    }

    output_path = base_dir / OUTPUT_JSON
    output_path.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    update_index_html(base_dir, payload)

    print(f"Built {OUTPUT_JSON} with {len(products)} product(s):")
    for p in products:
        print(f"  - {p['name']}: {p['variant_count']} variant(s) (cover: {p['cover_image']})")


if __name__ == "__main__":
    main()
