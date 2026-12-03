(function () {
  "use strict";

  let catalogData = {
    company: {
      name: "Akshaya Garments",
      about: "We have 30 years experience in the field of garments",
      whatsapp: "919876543210"
    },
    products: []
  };

  const homeView = document.getElementById("home-view");
  const detailView = document.getElementById("detail-view");
  const productGrid = document.getElementById("product-grid");
  const productCountEl = document.getElementById("product-count");
  const emptyState = document.getElementById("empty-state");
  const backButton = document.getElementById("back-button");
  const brandHomeLink = document.getElementById("brand-home-link");

  const detailTitle = document.getElementById("detail-title");
  const detailVariantCount = document.getElementById("detail-variant-count");
  const detailDescription = document.getElementById("detail-description");
  const detailWhatsappBtn = document.getElementById("detail-whatsapp-btn");
  const detailWhatsappBtnBottom = document.getElementById("detail-whatsapp-btn-bottom");
  const variantsList = document.getElementById("variants-list");

  function getProductUrl(productId) {
    const baseUrl = window.location.href.split("#")[0];
    return baseUrl + "#product=" + encodeURIComponent(productId);
  }

  function buildWhatsAppUrl(product) {
    const phone = (catalogData.company && catalogData.company.whatsapp) || "";
    const productLink = getProductUrl(product.id);
    const message =
      "Hello " +
      (catalogData.company.name || "Akshaya Garments") +
      ", I would like to enquire about \"" +
      product.name +
      "\".\nProduct link: " +
      productLink;
    const encoded = encodeURIComponent(message);
    return phone ? "https://wa.me/" + phone + "?text=" + encoded : "https://wa.me/?text=" + encoded;
  }

  function encodeImagePath(path) {
    return path
      .split("/")
      .map(function (segment) {
        return encodeURIComponent(segment);
      })
      .join("/");
  }

  function renderHeader() {
    const nameEl = document.getElementById("company-name");
    const aboutEl = document.getElementById("company-about");
    const footerCompany = document.getElementById("footer-company");
    const footerYear = document.getElementById("footer-year");

    if (catalogData.company) {
      nameEl.textContent = catalogData.company.name || "Akshaya Garments";
      aboutEl.textContent =
        catalogData.company.about || "We have 30 years experience in the field of garments";
      footerCompany.textContent = catalogData.company.name || "Akshaya Garments";
    }
    footerYear.textContent = String(new Date().getFullYear());
  }

  function renderHome() {
    const products = catalogData.products || [];
    productGrid.innerHTML = "";
    productCountEl.textContent = products.length ? "(" + products.length + ")" : "";

    if (!products.length) {
      emptyState.classList.remove("hidden");
      return;
    }
    emptyState.classList.add("hidden");

    products.forEach(function (product) {
      const card = document.createElement("article");
      card.className = "product-card";

      const link = document.createElement("a");
      link.className = "product-card-link";
      link.href = "#product=" + encodeURIComponent(product.id);

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "product-thumb-wrap";

      const img = document.createElement("img");
      img.className = "product-thumb";
      img.src = encodeImagePath(product.cover_image);
      img.alt = product.name;
      img.loading = "lazy";
      thumbWrap.appendChild(img);

      const body = document.createElement("div");
      body.className = "product-card-body";

      const title = document.createElement("h3");
      title.className = "product-title";
      title.textContent = product.name;

      const meta = document.createElement("p");
      meta.className = "product-variants-meta";
      const count = product.variant_count || (product.images ? product.images.length : 0);
      meta.textContent = count + (count === 1 ? " variant available" : " variants available");

      body.appendChild(title);
      body.appendChild(meta);
      link.appendChild(thumbWrap);
      link.appendChild(body);

      const actions = document.createElement("div");
      actions.className = "product-card-actions";

      const waBtn = document.createElement("a");
      waBtn.className = "whatsapp-btn";
      waBtn.href = buildWhatsAppUrl(product);
      waBtn.target = "_blank";
      waBtn.rel = "noopener noreferrer";
      waBtn.textContent = "Enquire via WhatsApp";
      actions.appendChild(waBtn);

      card.appendChild(link);
      card.appendChild(actions);
      productGrid.appendChild(card);
    });
  }

  function renderDetail(product) {
    detailTitle.textContent = product.name;
    const images = product.images || [];
    detailVariantCount.textContent =
      images.length + (images.length === 1 ? " variant available" : " variants available");
    detailDescription.textContent =
      product.description || "Contact us on WhatsApp for fabric, size, and pricing details.";

    const waUrl = buildWhatsAppUrl(product);
    detailWhatsappBtn.href = waUrl;
    detailWhatsappBtnBottom.href = waUrl;

    variantsList.innerHTML = "";
    images.forEach(function (imgPath, index) {
      const item = document.createElement("figure");
      item.className = "variant-item";
      item.style.margin = "0";

      const img = document.createElement("img");
      img.className = "variant-image";
      img.src = encodeImagePath(imgPath);
      img.alt = product.name + " - Variant " + (index + 1);
      img.loading = "lazy";

      const caption = document.createElement("figcaption");
      caption.className = "variant-caption";
      caption.textContent = "Variant " + (index + 1) + " of " + images.length;

      item.appendChild(img);
      item.appendChild(caption);
      variantsList.appendChild(item);
    });
  }

  function route() {
    const hash = window.location.hash || "";
    const match = hash.match(/^#product=(.+)$/);

    if (match) {
      const productId = decodeURIComponent(match[1]);
      const product = (catalogData.products || []).find(function (p) {
        return p.id === productId;
      });
      if (product) {
        renderDetail(product);
        homeView.classList.add("hidden");
        detailView.classList.remove("hidden");
        window.scrollTo(0, 0);
        return;
      }
    }

    detailView.classList.add("hidden");
    homeView.classList.remove("hidden");
  }

  function loadEmbeddedFallback() {
    const el = document.getElementById("product-data");
    if (!el) return null;
    try {
      const parsed = JSON.parse(el.textContent);
      if (parsed && Array.isArray(parsed.products)) {
        return parsed;
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  async function init() {
    try {
      const res = await fetch("product.json", { cache: "no-store" });
      if (res.ok) {
        catalogData = await res.json();
      } else {
        throw new Error("HTTP " + res.status);
      }
    } catch (err) {
      const fallback = loadEmbeddedFallback();
      if (fallback) {
        catalogData = fallback;
      }
    }

    renderHeader();
    renderHome();
    route();
  }

  backButton.addEventListener("click", function () {
    window.location.hash = "#home";
  });

  brandHomeLink.addEventListener("click", function (e) {
    e.preventDefault();
    window.location.hash = "#home";
  });

  window.addEventListener("hashchange", route);
  document.addEventListener("DOMContentLoaded", init);
})();
