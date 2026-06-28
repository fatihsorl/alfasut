let productsJsonCache = null;

const PAGE_LOADER_MIN_MS = 650;

async function loadData() {
  if (productsJsonCache) return productsJsonCache;
  const response = await fetch("data/products.json");
  if (!response.ok) throw new Error("Ürün verisi alınamadı.");
  productsJsonCache = await response.json();
  return productsJsonCache;
}

function getQueryParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

function setActiveMenuItem() {
  const page = document.body.dataset.page;
  const pageToHref = {
    home: "index.html",
    products: "products.html",
    "product-detail": "products.html",
    about: "about.html",
    contact: "contact.html",
  };

  const activeHref = pageToHref[page];
  if (!activeHref) return;

  document.querySelectorAll(".main-menu > li > a").forEach((link) => {
    const href = link.getAttribute("href");
    if (href === activeHref) {
      link.classList.add("is-active");
    }
  });
}

function escapeHtmlText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

const MULTI_GALLERY_PRODUCT_IDS = new Set([
  "peynir-dil",
  "peynir-cecil",
  "peynir-orgu",
  "peynir-kasar",
  "peynir-tereyag",
]);

const CATALOG_PRIORITY_IDS = [
  "peynir-dil",
  "peynir-cecil",
  "peynir-orgu",
  "peynir-kasar",
  "peynir-tereyag",
];

function getProductGallery(product) {
  const images = [];
  const seen = new Set();

  const add = (src) => {
    if (!src || seen.has(src)) return;
    seen.add(src);
    images.push(src);
  };

  if (product.gallery?.length) {
    product.gallery.forEach(add);
  } else if (product.image) {
    add(product.image);
  }

  if (
    MULTI_GALLERY_PRODUCT_IDS.has(product.id) &&
    images.length === 1
  ) {
    const primary = images[0];
    const match = primary?.match(/^(.+)(\.[a-zA-Z0-9]+)$/);
    if (match) {
      const [, base, ext] = match;
      add(`${base}-2${ext}`);
      add(`${base}-3${ext}`);
    }
  }

  return images.slice(0, 3);
}

function productImageTag(src, alt, fallback, loading = "lazy") {
  return `<img src="${escapeHtmlAttr(src)}" alt="${escapeHtmlAttr(alt)}" loading="${loading}" decoding="async" data-fallback="${escapeHtmlAttr(fallback)}" onerror="if(this.dataset.fallback){this.onerror=null;this.src=this.dataset.fallback;}" />`;
}

function formatWeightGrams(gr) {
  if (!gr) return "";
  return `${gr.toLocaleString("tr-TR")} g`;
}

function buildProductSpecs(product) {
  const specs = [];
  if (product.sizeCm) specs.push({ label: "Çap", value: `${product.sizeCm} cm` });
  if (product.weightGr) {
    specs.push({ label: "Gramaj", value: formatWeightGrams(product.weightGr) });
  }
  if (product.pieceCount) {
    specs.push({ label: "Paket", value: `${product.pieceCount} adet` });
  }
  return specs;
}

function buildNutritionFactsHtml(product) {
  const facts = product.nutritionFacts;
  if (!facts?.items?.length) return "";

  const per = facts.per || "100 g";

  return buildDetailAccordionBlock({
    title: "Besin Değerleri",
    bodyHtml: `
        <p class="product-nutrition-note">${escapeHtmlText(`${per} için`)}</p>
        <div class="product-nutrition-table-wrap">
          <table class="product-nutrition-table">
            <thead>
              <tr>
                <th scope="col">Besin Öğesi</th>
                <th scope="col">Değer</th>
              </tr>
            </thead>
            <tbody>
              ${facts.items
                .map(
                  (row) => `
              <tr>
                <th scope="row">${escapeHtmlText(row.label)}</th>
                <td>${escapeHtmlText(row.value)}</td>
              </tr>`,
                )
                .join("")}
            </tbody>
          </table>
        </div>`,
  });
}

function buildDetailAccordionBlock({ title, bodyHtml, extraClass = "" }) {
  return `
      <details class="product-detail-block product-detail-accordion ${extraClass}" data-detail-accordion>
        <summary class="product-detail-accordion-trigger">
          <span class="product-detail-accordion-title">${escapeHtmlText(title)}</span>
          <span class="product-detail-accordion-icon" aria-hidden="true"></span>
        </summary>
        <div class="product-detail-accordion-panel">
          ${bodyHtml}
        </div>
      </details>`;
}

function initProductDetailAccordions(root) {
  const items = [...root.querySelectorAll("[data-detail-accordion]")];
  if (!items.length) return;

  const mq = window.matchMedia("(max-width: 900px)");

  const sync = () => {
    if (mq.matches) {
      items.forEach((item, index) => {
        if (!item.hasAttribute("data-user-toggled")) {
          item.open = index === 0;
        }
      });
    } else {
      items.forEach((item) => {
        item.open = true;
        item.removeAttribute("data-user-toggled");
      });
    }
  };

  items.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (mq.matches) item.setAttribute("data-user-toggled", "true");
    });
  });

  mq.addEventListener("change", sync);
  sync();
}

const PRODUCT_DETAIL_COPY = {
  Kurabiyeler: {
    longDescription:
      "Kafe, pastane ve perakende rafları için hazırlanan kurabiye çeşitlerimiz; taze üretim anlayışı ve düzenli sevkiyat planıyla işletmenizin günlük operasyonuna uyum sağlar. Tatlı ve tuzlu seçeneklerle menünüze esneklik kazandırır, vitrin sunumlarında güçlü bir görünüm sunar.",
    highlights: [
      "Günlük taze üretim standardı",
      "Koli bazlı toptan tedarik",
      "Tatlı ve tuzlu geniş çeşit yelpazesi",
      "Planlı sevkiyat ve sürdürülebilir stok",
    ],
    usage: [
      "Kafe ve restoran kahvaltı menüleri",
      "Pastane vitrin ve paket satış",
      "Otel ve catering ikramları",
      "Market ve bayi rafları",
    ],
  },
  Tortilla: {
    longDescription:
      "Wrap, dürüm ve sıcak servis hatları için geliştirilen tortilla ürünlerimiz; esnek yapısı ve tutarlı kalitesiyle profesyonel mutfaklarda güvenle kullanılır. Farklı çap ve gramaj seçenekleriyle menünüze ve porsiyon planınıza uygun çözüm sunar.",
    highlights: [
      "Yumuşak ve esnek sarım performansı",
      "Çap ve gramaja göre net ürün seçimi",
      "Restoran ve toplu tüketim uyumu",
      "Düzenli üretim ve sevkiyat desteği",
    ],
    usage: [
      "Wrap ve dürüm restoranları",
      "Fast-casual ve kiosk menüleri",
      "Otel açık büfe ve snack hatları",
      "Catering ve etkinlik servisleri",
    ],
  },
  Peynirler: {
    longDescription:
      "Kahvaltı, sıcak sandviç ve mutfak hazırlık hatları için sunulan peynir ürünlerimiz; dengeli aroma, erime performansı ve düzenli tedarik avantajıyla işletmenizin ürün standardını korur.",
    highlights: [
      "Profesyonel mutfak kullanımına uygun",
      "Sabit kalite ve düzenli tedarik",
      "Kahvaltıdan sıcak uygulamaya geniş kullanım",
      "Koli bazlı esnek sipariş planı",
    ],
    usage: [
      "Kahvaltı büfeleri ve otel servisleri",
      "Tost, sandviç ve sıcak atıştırmalık",
      "Pastane ve fırın uygulamaları",
      "Perakende ve toplu tüketim kanalları",
    ],
  },
  Tereyağlar: {
    longDescription:
      "Kahvaltı, pastane ve mutfak uygulamaları için düzenli tedarik edilen tereyağımız; tutarlı kalite ve koli bazlı esnek sipariş planıyla işletmenizin günlük ihtiyacını karşılar.",
    highlights: [
      "Profesyonel mutfak kullanımına uygun",
      "Sabit kalite ve düzenli tedarik",
      "Kahvaltı ve pişirme uygulamalarına uygun",
      "Koli bazlı esnek sipariş planı",
    ],
    usage: [
      "Kahvaltı büfeleri ve otel servisleri",
      "Pastane ve fırın uygulamaları",
      "Sıcak yemek ve sos hazırlıkları",
      "Perakende ve toplu tüketim kanalları",
    ],
  },
};

function getProductDetailCopy(product) {
  const base = PRODUCT_DETAIL_COPY[product.category] || {
    longDescription:
      "Alfa Süt ürün portföyünde yer alan bu ürün; işletmenizin günlük operasyonunda güvenilir kalite ve planlı tedarik anlayışıyla sunulur.",
    highlights: [
      "Toptan tedarik modeli",
      "Planlı sevkiyat",
      "İşletme odaklı ürün seçimi",
    ],
    usage: ["Restoran ve kafe", "Otel ve catering", "Perakende satış"],
  };

  return {
    longDescription: product.longDescription || base.longDescription,
    highlights: product.highlights || base.highlights,
    usage: product.usage || base.usage,
  };
}

function buildProductCardGalleryHtml(product, options = {}) {
  const mediaClass = options.mediaClass || "product-card-media";
  const images = getProductGallery(product);
  const primary = images[0] || product.image;
  const multi = images.length > 1;

  if (!multi) {
    return `
    <div class="${mediaClass}">
      ${productImageTag(primary, product.name, primary)}
    </div>`;
  }

  const slidesHtml = images
    .map(
      (img, i) => `
      <div class="product-card-gallery-slide" data-gallery-slide="${i}">
        ${productImageTag(img, `${product.name} — görsel ${i + 1}`, primary)}
      </div>`,
    )
    .join("");

  const dotsHtml = images
    .map(
      (_, i) => `
      <button type="button" class="product-card-gallery-dot${i === 0 ? " is-active" : ""}" data-gallery-dot="${i}" aria-label="Görsel ${i + 1}"></button>`,
    )
    .join("");

  return `
    <div class="${mediaClass}" data-card-gallery>
      <button type="button" class="product-card-gallery-nav product-card-gallery-nav--prev" aria-label="Önceki görsel">‹</button>
      <button type="button" class="product-card-gallery-nav product-card-gallery-nav--next" aria-label="Sonraki görsel">›</button>
      <span class="product-card-gallery-badge" data-gallery-counter>1 / ${images.length}</span>
      <div class="product-card-gallery-viewport" tabindex="0" role="region" aria-label="${escapeHtmlAttr(`${product.name} görselleri`)}">
        <div class="product-card-gallery-track">${slidesHtml}</div>
      </div>
      <div class="product-card-gallery-dots" role="tablist">${dotsHtml}</div>
    </div>`;
}

function initCardGalleries(root = document) {
  root.querySelectorAll("[data-card-gallery]").forEach(initCardGallery);
}

function initCardGallery(root) {
  const viewport = root.querySelector(".product-card-gallery-viewport");
  const track = root.querySelector(".product-card-gallery-track");
  const dots = root.querySelectorAll("[data-gallery-dot]");
  const counter = root.querySelector("[data-gallery-counter]");
  const prev = root.querySelector(".product-card-gallery-nav--prev");
  const next = root.querySelector(".product-card-gallery-nav--next");
  if (!viewport || !track) return;

  const slides = Array.from(track.children);
  const slideCount = slides.length;
  if (slideCount <= 1) return;

  let index = 0;
  let scrollTimer;

  const slideWidth = () => viewport.clientWidth || 1;

  function syncSlideWidths() {
    const w = slideWidth();
    slides.forEach((el) => {
      el.style.flex = `0 0 ${w}px`;
      el.style.minWidth = `${w}px`;
      el.style.maxWidth = `${w}px`;
    });
  }

  function syncUi() {
    dots.forEach((btn, i) => {
      btn.classList.toggle("is-active", i === index);
    });
    if (counter) {
      counter.textContent = `${index + 1} / ${slideCount}`;
    }
    if (prev) prev.disabled = index <= 0;
    if (next) next.disabled = index >= slideCount - 1;
  }

  function syncFromScroll() {
    const w = slideWidth();
    const i = Math.round(viewport.scrollLeft / w);
    const clamped = Math.max(0, Math.min(slideCount - 1, i));
    if (clamped !== index) {
      index = clamped;
      syncUi();
    }
  }

  function goTo(i, behavior = "smooth") {
    index = Math.max(0, Math.min(slideCount - 1, i));
    viewport.scrollTo({
      left: index * slideWidth(),
      behavior,
    });
    syncUi();
  }

  viewport.addEventListener(
    "scroll",
    () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(syncFromScroll, 60);
    },
    { passive: true },
  );

  viewport.addEventListener("scrollend", syncFromScroll, { passive: true });

  dots.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      goTo(Number(btn.dataset.galleryDot));
    });
  });

  prev?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    goTo(index - 1);
  });

  next?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    goTo(index + 1);
  });

  window.addEventListener(
    "resize",
    () => {
      syncSlideWidths();
      viewport.scrollTo({
        left: index * slideWidth(),
        behavior: "auto",
      });
    },
    { passive: true },
  );

  syncSlideWidths();
  requestAnimationFrame(() => {
    syncSlideWidths();
    viewport.scrollLeft = index * slideWidth();
  });
  syncUi();
}

function prefersReducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function setPageLoaderScrollbarPad() {
  const w = window.innerWidth - document.documentElement.clientWidth;
  document.documentElement.style.setProperty(
    "--page-loader-sbw",
    w > 0 ? `${w}px` : "0px",
  );
}

function clearPageLoaderScrollbarPad() {
  document.documentElement.style.removeProperty("--page-loader-sbw");
}

async function hidePageLoaderWhenReady(tStarted) {
  const loader = document.getElementById("pageLoader");
  if (!loader) return;
  await new Promise((r) => {
    if (document.readyState === "complete") r();
    else window.addEventListener("load", r, { once: true });
  });
  const reduce = prefersReducedMotion();
  const min = reduce ? 0 : PAGE_LOADER_MIN_MS;
  const elapsed = performance.now() - tStarted;
  if (elapsed < min) {
    await new Promise((res) => setTimeout(res, min - elapsed));
  }
  loader.classList.add("is-done");
  loader.setAttribute("aria-hidden", "true");
  loader.setAttribute("aria-busy", "false");
  document.body.classList.remove("page-loader-active");
  clearPageLoaderScrollbarPad();
  const fade = reduce ? 220 : 500;
  await new Promise((r) => setTimeout(r, fade));
  loader.hidden = true;
}

function setBreadcrumbMarkup(chain) {
  const root = document.getElementById("siteBreadcrumb");
  if (!root || !chain.length) return;

  const lis = chain
    .map((item, i) => {
      const isLast = i === chain.length - 1;
      const label = escapeHtmlText(item.label);
      if (isLast) {
        return `<li class="breadcrumb__item"><span class="breadcrumb__current" aria-current="page">${label}</span></li>`;
      }
      const href = escapeHtmlAttr(item.href);
      return `<li class="breadcrumb__item"><a class="breadcrumb__link" href="${href}">${label}</a></li>`;
    })
    .join("");

  root.innerHTML = `<ol class="breadcrumb__list">${lis}</ol>`;
}

function injectBreadcrumbJsonLd(items) {
  const old = document.getElementById("breadcrumbJsonLd");
  if (old) old.remove();
  if (!items.length) return;

  const toUrl = (href) => {
    try {
      return new URL(href, window.location.href).href;
    } catch {
      return href;
    }
  };

  const itemListElement = items.map((item, i) => {
    const isLast = i === items.length - 1;
    const itemUrl = isLast
      ? window.location.href.split("#")[0]
      : toUrl(item.href);
    return {
      "@type": "ListItem",
      position: i + 1,
      name: item.label,
      item: itemUrl,
    };
  });

  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.id = "breadcrumbJsonLd";
  script.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement,
  });
  document.head.appendChild(script);
}

function initSiteBreadcrumb(data) {
  const page = document.body.dataset.page;
  if (page === "home") return;

  const root = document.getElementById("siteBreadcrumb");
  if (!root) return;

  if (page === "products") {
    setBreadcrumbMarkup([
      { label: "Anasayfa", href: "index.html" },
      { label: "Ürün Kataloğu" },
    ]);
    injectBreadcrumbJsonLd([
      { label: "Anasayfa", href: "index.html" },
      { label: "Ürün Kataloğu", href: "products.html" },
    ]);
    return;
  }

  if (page === "about") {
    setBreadcrumbMarkup([
      { label: "Anasayfa", href: "index.html" },
      { label: "Hakkımızda" },
    ]);
    injectBreadcrumbJsonLd([
      { label: "Anasayfa", href: "index.html" },
      { label: "Hakkımızda", href: "about.html" },
    ]);
    return;
  }

  if (page === "contact") {
    setBreadcrumbMarkup([
      { label: "Anasayfa", href: "index.html" },
      { label: "İletişim" },
    ]);
    injectBreadcrumbJsonLd([
      { label: "Anasayfa", href: "index.html" },
      { label: "İletişim", href: "contact.html" },
    ]);
    return;
  }

  if (page === "product-detail") {
    const id = getQueryParam("id");
    const product = data?.products?.find((p) => p.id === id);
    setBreadcrumbMarkup([
      { label: "Anasayfa", href: "index.html" },
      { label: "Ürün Kataloğu", href: "products.html" },
      { label: product ? product.name : "Ürün bulunamadı" },
    ]);
    injectBreadcrumbJsonLd([
      { label: "Anasayfa", href: "index.html" },
      { label: "Ürün Kataloğu", href: "products.html" },
      {
        label: product ? product.name : "Ürün bulunamadı",
        href: product
          ? `product.html?id=${encodeURIComponent(product.id)}`
          : "products.html",
      },
    ]);
  }
}

function initMobileNavigation() {
  const toggleButton = document.getElementById("mobileMenuToggle");
  const nav = document.getElementById("siteNav");
  if (!toggleButton || !nav) return;

  const mqMobile = window.matchMedia("(max-width: 980px)");

  const closeNav = () => {
    nav.classList.remove("is-open");
    toggleButton.classList.remove("is-open");
    document.body.classList.remove("nav-drawer-open");
    toggleButton.setAttribute("aria-expanded", "false");
    toggleButton.setAttribute("aria-label", "Menüyü aç");
    nav.removeAttribute("aria-modal");
    nav.removeAttribute("role");
  };

  const openNav = () => {
    nav.classList.add("is-open");
    toggleButton.classList.add("is-open");
    document.body.classList.add("nav-drawer-open");
    toggleButton.setAttribute("aria-expanded", "true");
    toggleButton.setAttribute("aria-label", "Menüyü kapat");
    if (mqMobile.matches) {
      nav.setAttribute("aria-modal", "true");
      nav.setAttribute("role", "dialog");
    }
  };

  toggleButton.addEventListener("click", () => {
    if (nav.classList.contains("is-open")) {
      closeNav();
    } else {
      openNav();
    }
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      if (mqMobile.matches) {
        closeNav();
      }
    });
  });

  const mainMenu = nav.querySelector(".main-menu");
  nav.addEventListener("click", (e) => {
    if (!mqMobile.matches || !nav.classList.contains("is-open")) return;
    if (e.target === nav || e.target === mainMenu) {
      closeNav();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      closeNav();
    }
  });

  window.addEventListener(
    "resize",
    () => {
      if (window.innerWidth > 980) {
        closeNav();
      }
    },
    { passive: true },
  );
}

function initHeaderScrollEffect() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  let ticking = false;
  const updateHeaderState = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
    ticking = false;
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateHeaderState);
  };

  updateHeaderState();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function renderHomeFeaturedTabs(data) {
  const tabsRoot = document.getElementById("featuredTabs");
  const gridRoot = document.getElementById("featuredGrid");
  if (!tabsRoot || !gridRoot) return;

  const categories = data.menu.map((item) => item.name);
  let activeCategory = categories[0] || "";

  function getVisibleProducts() {
    const menuCategory = data.menu.find((item) => item.name === activeCategory);
    const productIds =
      menuCategory?.children?.flatMap((child) => child.products || []) || [];

    if (!productIds.length) {
      return data.products
        .filter((product) => product.category === activeCategory)
        .slice(0, 3);
    }

    const orderMap = new Map(productIds.map((id, index) => [id, index]));
    return data.products
      .filter((product) => orderMap.has(product.id))
      .sort(
        (a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0),
      )
      .slice(0, 3);
  }

  function renderTabs() {
    const tabItems = categories.map((category) => ({
      id: category,
      label: category,
    }));

    tabsRoot.innerHTML = tabItems
      .map(
        (item) => `
          <button
            type="button"
            role="tab"
            class="tab-chip ${activeCategory === item.id ? "is-active" : ""}"
            aria-selected="${activeCategory === item.id ? "true" : "false"}"
            data-tab="${encodeURIComponent(item.id)}"
          >
            ${escapeHtmlText(item.label)}
          </button>
        `,
      )
      .join("");

    tabsRoot.querySelectorAll(".tab-chip").forEach((button) => {
      button.addEventListener("click", () => {
        const value = button.dataset.tab
          ? decodeURIComponent(button.dataset.tab)
          : "";
        if (value === activeCategory) return;
        activeCategory = value;
        render();
      });
    });
  }

  /** Yatay kaydırmada aktif chip tam görünsün (sağda/solda kırpılıyorsa kaydır) */
  function scrollActiveTabIntoView() {
    const active = tabsRoot.querySelector(".tab-chip.is-active");
    if (!active) return;
    if (tabsRoot.scrollWidth <= tabsRoot.clientWidth) return;

    const pad = 12;
    const elStart = active.offsetLeft;
    const elEnd = elStart + active.offsetWidth;
    const viewStart = tabsRoot.scrollLeft;
    const viewEnd = viewStart + tabsRoot.clientWidth;
    const maxScroll = tabsRoot.scrollWidth - tabsRoot.clientWidth;

    const behavior = prefersReducedMotion() ? "auto" : "smooth";
    if (elEnd > viewEnd - pad) {
      tabsRoot.scrollTo({
        left: Math.min(maxScroll, elEnd - tabsRoot.clientWidth + pad),
        behavior,
      });
    } else if (elStart < viewStart + pad) {
      tabsRoot.scrollTo({
        left: Math.max(0, elStart - pad),
        behavior,
      });
    }
  }

  function renderGrid() {
    const items = getVisibleProducts();
    if (!items.length) {
      gridRoot.innerHTML = `
        <article class="card featured-empty">
          <h3>Ürün bulunamadı</h3>
          <p class="muted">Seçilen kategoride görüntülenecek ürün yok.</p>
        </article>
      `;
      return;
    }

    gridRoot.innerHTML = items
      .map(
        (product, index) => `
          <article class="featured-product-card" style="--stagger: ${index * 70}ms;">
            ${buildProductCardGalleryHtml(product, { mediaClass: "featured-product-image-wrap product-card-media" })}
            <div class="featured-product-content">
              <h3>${escapeHtmlText(product.name)}</h3>
              <p class="featured-product-desc">${escapeHtmlText(product.description)}</p>
              <div class="featured-product-meta">
                <a href="product.html?id=${encodeURIComponent(product.id)}" class="featured-inspect-btn" aria-label="${escapeHtmlAttr(`${product.name} detayını aç`)}">
                  <span>İncele</span>
                  <span class="featured-inspect-icon" aria-hidden="true">→</span>
                </a>
              </div>
            </div>
          </article>
        `,
      )
      .join("");

    initCardGalleries(gridRoot);
  }

  let isFirstFeaturedRender = true;

  function render() {
    if (!isFirstFeaturedRender) {
      gridRoot.classList.add("is-switching");
    }
    renderTabs();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrollActiveTabIntoView();
      });
    });
    const delay = isFirstFeaturedRender ? 0 : 130;
    setTimeout(() => {
      renderGrid();
      requestAnimationFrame(() => {
        gridRoot.classList.remove("is-switching");
        isFirstFeaturedRender = false;
      });
    }, delay);
  }

  render();
}

const CATALOG_PAGE_SIZE = 9;

function buildCatalogOrderMap(menu) {
  const orderMap = new Map();
  let index = 0;
  for (const category of menu || []) {
    for (const child of category.children || []) {
      for (const productId of child.products || []) {
        orderMap.set(productId, index++);
      }
    }
  }
  return orderMap;
}

function sortProductsForCatalog(products, menu) {
  const orderMap = buildCatalogOrderMap(menu);
  const priorityIndex = new Map(
    CATALOG_PRIORITY_IDS.map((id, index) => [id, index]),
  );

  return [...products].sort((a, b) => {
    const priorityA = priorityIndex.get(a.id);
    const priorityB = priorityIndex.get(b.id);
    const hasPriorityA = priorityA !== undefined;
    const hasPriorityB = priorityB !== undefined;

    if (hasPriorityA && hasPriorityB && priorityA !== priorityB) {
      return priorityA - priorityB;
    }
    if (hasPriorityA && !hasPriorityB) return -1;
    if (!hasPriorityA && hasPriorityB) return 1;

    const orderA = orderMap.get(a.id);
    const orderB = orderMap.get(b.id);
    if (orderA !== undefined && orderB !== undefined && orderA !== orderB) {
      return orderA - orderB;
    }
    if (orderA !== undefined && orderB === undefined) return -1;
    if (orderA === undefined && orderB !== undefined) return 1;
    return a.name.localeCompare(b.name, "tr");
  });
}

function initCatalogFiltersToggle() {
  const shell = document.querySelector(".catalog-filters-shell");
  const toggle = document.getElementById("catalogFiltersToggle");
  const panel = document.getElementById("catalogFiltersPanel");
  if (!shell || !toggle || !panel || shell.dataset.filtersToggle === "1")
    return;
  shell.dataset.filtersToggle = "1";

  const mq = window.matchMedia("(max-width: 900px)");

  function setMobileOpen(open) {
    shell.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    panel.setAttribute("aria-hidden", open ? "false" : "true");
  }

  function syncForViewport() {
    if (mq.matches) {
      setMobileOpen(false);
    } else {
      shell.classList.remove("is-open");
      panel.removeAttribute("aria-hidden");
      toggle.setAttribute("aria-expanded", "false");
    }
  }

  toggle.addEventListener("click", () => {
    if (!mq.matches) return;
    setMobileOpen(!shell.classList.contains("is-open"));
  });

  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", syncForViewport);
  } else {
    mq.addListener(syncForViewport);
  }
  syncForViewport();
}

function renderProductsPage(data) {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;

  const filtersRoot = document.getElementById("catalogFilters");
  const productsCount = document.getElementById("productsCount");
  const paginationNav = document.getElementById("productsPagination");
  const params = new URLSearchParams(window.location.search);
  if (params.has("category")) {
    params.delete("category");
    const q = params.toString();
    window.history.replaceState(
      {},
      "",
      q ? `${window.location.pathname}?${q}` : window.location.pathname,
    );
  }

  const categories = data.menu.map((item) => item.name);

  let selectedSubCategories = (params.get("subCategory") || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  let catalogPage = 1;
  let lastCatalogFilterKey = "";

  function getSubCategories(categoryName) {
    if (!categoryName) return [];

    const category = data.menu.find((item) => item.name === categoryName);
    return category?.children?.map((child) => child.name) || [];
  }

  function updateUrl() {
    const nextParams = new URLSearchParams(window.location.search);
    nextParams.delete("category");

    if (selectedSubCategories.length) {
      nextParams.set("subCategory", selectedSubCategories.join(","));
    } else {
      nextParams.delete("subCategory");
    }

    const nextQuery = nextParams.toString();
    const nextUrl = nextQuery
      ? `${window.location.pathname}?${nextQuery}`
      : window.location.pathname;
    window.history.replaceState({}, "", nextUrl);
  }

  const catalogSection = grid.closest("section");

  function scrollCatalogPageToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function ensureCatalogPaginationDelegation() {
    if (!catalogSection || catalogSection.dataset.catalogPagination === "1")
      return;
    catalogSection.dataset.catalogPagination = "1";
    catalogSection.addEventListener("click", (e) => {
      const btn = e.target.closest(".products-page-btn");
      if (!btn || btn.disabled || !catalogSection.contains(btn)) return;
      const next = parseInt(btn.dataset.page, 10);
      if (!Number.isFinite(next) || next < 1 || next === catalogPage) return;
      catalogPage = next;
      render();
      const y =
        catalogSection.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    });
  }

  function ensureCatalogFilterDelegation() {
    if (!filtersRoot || filtersRoot.dataset.catalogDelegation === "1") return;
    filtersRoot.dataset.catalogDelegation = "1";

    filtersRoot.addEventListener("click", (e) => {
      if (e.target.closest("#clearFiltersBtn")) {
        selectedSubCategories = [];
        updateUrl();
        render();
        scrollCatalogPageToTop();
        return;
      }
    });

    filtersRoot.addEventListener("change", (e) => {
      const input = e.target;
      if (!(input instanceof HTMLInputElement)) return;
      if (!input.matches(".subcategory-checkbox-list input[type='checkbox']"))
        return;

      const value = input.value ? decodeURIComponent(input.value) : "";
      if (!value) return;

      if (input.checked) {
        if (!selectedSubCategories.includes(value)) {
          selectedSubCategories.push(value);
        }
      } else {
        selectedSubCategories = selectedSubCategories.filter(
          (item) => item !== value,
        );
      }

      updateUrl();
      render();
      scrollCatalogPageToTop();
    });
  }

  function renderFilters() {
    if (!filtersRoot) return;

    const allValidSubs = categories.flatMap((c) => getSubCategories(c));
    selectedSubCategories = selectedSubCategories.filter((sub) =>
      allValidSubs.includes(sub),
    );

    const categoriesHtml = categories
      .map((category) => {
        const categorySubList = getSubCategories(category);
        const hasCheckedInBlock = categorySubList.some((sub) =>
          selectedSubCategories.includes(sub),
        );
        const checkboxHtml = categorySubList
          .map((subCategory) => {
            const checked = selectedSubCategories.includes(subCategory)
              ? "checked"
              : "";
            return `
                  <label class="checkbox-item">
                    <input type="checkbox" value="${encodeURIComponent(subCategory)}" ${checked} />
                    <span>${escapeHtmlText(subCategory)}</span>
                  </label>
                `;
          })
          .join("");

        return `
          <div class="category-accordion-item ${hasCheckedInBlock ? "is-active" : ""}" data-category-item="${encodeURIComponent(category)}">
            <div class="category-block-title">${escapeHtmlText(category)}</div>
            <div class="subcategory-checkbox-list">${checkboxHtml}</div>
          </div>
        `;
      })
      .join("");

    const accordionEl = filtersRoot.querySelector(".category-accordion");
    if (accordionEl) {
      accordionEl.innerHTML = categoriesHtml;
      return;
    }

    filtersRoot.innerHTML = `
      <div class="filter-list category-accordion">${categoriesHtml}</div>
      <button id="clearFiltersBtn" type="button" class="clear-filters-btn">
        <span class="clear-filters-label">temizle</span>
        <span class="clear-filters-icon" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><line x1="10" y1="11" x2="10" y2="17" /><line x1="14" y1="11" x2="14" y2="17" /></svg>
        </span>
      </button>
    `;
  }

  function catalogFilterKey() {
    return [...selectedSubCategories].sort().join(",");
  }

  function renderGrid() {
    const filteredProducts = sortProductsForCatalog(
      data.products.filter((product) => {
        if (!selectedSubCategories.length) return true;
        return selectedSubCategories.includes(product.subCategory);
      }),
      data.menu,
    );

    const fk = catalogFilterKey();
    if (fk !== lastCatalogFilterKey) {
      lastCatalogFilterKey = fk;
      catalogPage = 1;
    }

    const total = filteredProducts.length;
    const totalPages = Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE));
    catalogPage = Math.min(Math.max(1, catalogPage), totalPages);

    if (productsCount) {
      const pageInfo =
        totalPages > 1 ? ` · Sayfa ${catalogPage}/${totalPages}` : "";
      productsCount.textContent = `${total} ürün listeleniyor${pageInfo}`;
    }

    if (!filteredProducts.length) {
      grid.innerHTML = `
        <article class="card">
          <h3>Ürün bulunamadı</h3>
          <p class="muted">Seçili filtrelere uygun ürün bulunmuyor. Filtreleri temizleyip tekrar deneyin.</p>
        </article>
      `;
      if (paginationNav) {
        paginationNav.innerHTML = "";
        paginationNav.hidden = true;
      }
      return;
    }

    const start = (catalogPage - 1) * CATALOG_PAGE_SIZE;
    const pageItems = filteredProducts.slice(start, start + CATALOG_PAGE_SIZE);

    const cardHtml = pageItems
      .map(
        (p) => `
        <article class="product-card">
          ${buildProductCardGalleryHtml(p)}
          <div class="product-card-content">
            <span class="product-card-tag">${escapeHtmlText(p.subCategory)}</span>
            <h3>${escapeHtmlText(p.name)}</h3>
            <p class="product-card-teaser">${escapeHtmlText(p.description)}</p>
            <a class="btn btn--compact" href="product.html?id=${encodeURIComponent(p.id)}">Ürünü İncele</a>
          </div>
        </article>
      `,
      )
      .join("");

    const placeholders = Math.max(0, CATALOG_PAGE_SIZE - pageItems.length);
    const placeholderHtml = Array.from({ length: placeholders })
      .map(() => `<div class="catalog-grid-slot" aria-hidden="true"></div>`)
      .join("");

    grid.innerHTML = cardHtml + placeholderHtml;
    initCardGalleries(grid);

    if (paginationNav) {
      if (totalPages <= 1) {
        paginationNav.innerHTML = "";
        paginationNav.hidden = true;
      } else {
        paginationNav.hidden = false;
        const prevDisabled = catalogPage <= 1 ? " disabled" : "";
        const nextDisabled = catalogPage >= totalPages ? " disabled" : "";
        const pagesHtml = Array.from({ length: totalPages }, (_, i) => {
          const p = i + 1;
          const active = p === catalogPage ? " is-active" : "";
          return `<button type="button" class="products-page-btn${active}" data-page="${p}" aria-label="Sayfa ${p}"${p === catalogPage ? ' aria-current="page"' : ""}>${p}</button>`;
        }).join("");
        paginationNav.innerHTML = `
          <button type="button" class="products-page-btn products-page-btn--arrow" data-page="${catalogPage - 1}" aria-label="Önceki sayfa"${prevDisabled}>‹</button>
          ${pagesHtml}
          <button type="button" class="products-page-btn products-page-btn--arrow" data-page="${catalogPage + 1}" aria-label="Sonraki sayfa"${nextDisabled}>›</button>`;
      }
    }
  }

  function render() {
    renderFilters();
    renderGrid();
  }

  ensureCatalogFilterDelegation();
  ensureCatalogPaginationDelegation();
  initCatalogFiltersToggle();
  render();
}

function initProductGallery(root) {
  if (!root) return;
  const viewport = root.querySelector(".product-gallery-viewport");
  const track = root.querySelector(".product-gallery-track");
  const prev = root.querySelector(".product-gallery-btn--prev");
  const next = root.querySelector(".product-gallery-btn--next");
  const thumbs = root.querySelectorAll("[data-gallery-thumb]");
  const counter = root.querySelector("[data-gallery-counter]");
  if (!viewport || !track) return;

  const slideCount = track.children.length;
  if (slideCount <= 1) return;

  let index = 0;
  let scrollTimer;
  const slides = Array.from(track.children);

  const slideWidth = () => viewport.clientWidth || 1;

  function syncSlideWidths() {
    const w = slideWidth();
    slides.forEach((el) => {
      el.style.flex = `0 0 ${w}px`;
      el.style.minWidth = `${w}px`;
      el.style.maxWidth = `${w}px`;
    });
  }

  function updateArrows() {
    if (prev) {
      prev.disabled = index <= 0;
    }
    if (next) {
      next.disabled = index >= slideCount - 1;
    }
  }

  function syncThumbs() {
    thumbs.forEach((btn, i) => {
      btn.classList.toggle("is-active", i === index);
      btn.setAttribute("aria-pressed", String(i === index));
    });
    track.querySelectorAll("[data-gallery-slide]").forEach((el, i) => {
      el.setAttribute("aria-hidden", String(i !== index));
    });
    if (counter) {
      counter.textContent = `${index + 1} / ${slideCount}`;
    }
    updateArrows();
  }

  function syncFromScroll() {
    const w = slideWidth();
    const i = Math.round(viewport.scrollLeft / w);
    const clamped = Math.max(0, Math.min(slideCount - 1, i));
    if (clamped !== index) {
      index = clamped;
      syncThumbs();
    }
  }

  function goTo(i, behavior = "smooth") {
    index = Math.max(0, Math.min(slideCount - 1, i));
    viewport.scrollTo({
      left: index * slideWidth(),
      behavior,
    });
    syncThumbs();
  }

  viewport.addEventListener(
    "scroll",
    () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(syncFromScroll, 60);
    },
    { passive: true },
  );

  viewport.addEventListener("scrollend", syncFromScroll, { passive: true });

  prev?.addEventListener("click", () => goTo(index - 1));
  next?.addEventListener("click", () => goTo(index + 1));

  thumbs.forEach((btn) => {
    btn.addEventListener("click", () => {
      goTo(Number(btn.dataset.galleryThumb));
    });
  });

  window.addEventListener(
    "resize",
    () => {
      syncSlideWidths();
      viewport.scrollTo({
        left: index * slideWidth(),
        behavior: "auto",
      });
    },
    { passive: true },
  );

  syncSlideWidths();
  requestAnimationFrame(() => {
    syncSlideWidths();
    viewport.scrollLeft = index * slideWidth();
  });
  syncThumbs();
}

function renderProductDetailPage(data) {
  const detail = document.getElementById("productDetail");
  if (!detail) return;

  const productId = getQueryParam("id");
  const product = data.products.find((p) => p.id === productId);

  if (!product) {
    detail.innerHTML = `
      <div class="card">
        <h2>Ürün bulunamadı</h2>
        <p class="muted">Lütfen ürünler sayfasına dönüp tekrar deneyin.</p>
        <a href="products.html" class="btn">Ürünlere Dön</a>
      </div>
    `;
    return;
  }

  const wpMessage = encodeURIComponent(
    `${product.name} için bilgi ve fiyat teklifi almak istiyorum.`,
  );
  const wpLink = `https://wa.me/${data.whatsappNumber}?text=${wpMessage}`;
  const galleryImages = getProductGallery(product);
  const multi = galleryImages.length > 1;
  const detailCopy = getProductDetailCopy(product);
  const specs = buildProductSpecs(product);
  const nutritionHtml = buildNutritionFactsHtml(product);

  const related = data.products
    .filter((p) => p.subCategory === product.subCategory && p.id !== product.id)
    .slice(0, 3);

  const arrowSvg = (direction) =>
    direction === "prev"
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`;

  const slidesHtml = galleryImages
    .map(
      (img, i) => `
      <div class="product-gallery-slide" data-gallery-slide="${i}" aria-hidden="${i === 0 ? "false" : "true"}">
        ${productImageTag(img, `${product.name}${multi ? ` — görsel ${i + 1}` : ""}`, galleryImages[0], i === 0 ? "eager" : "lazy")}
      </div>`,
    )
    .join("");

  const thumbsHtml = multi
    ? galleryImages
        .map(
          (img, i) => `
      <button type="button" class="product-gallery-thumb${i === 0 ? " is-active" : ""}" data-gallery-thumb="${i}" aria-label="Görsel ${i + 1}" aria-pressed="${i === 0}">
        ${productImageTag(img, "", galleryImages[0])}
      </button>`,
        )
        .join("")
    : "";

  const arrowsHtml = multi
    ? `
      <button type="button" class="product-gallery-btn product-gallery-btn--prev" aria-label="Önceki görsel">${arrowSvg("prev")}</button>
      <button type="button" class="product-gallery-btn product-gallery-btn--next" aria-label="Sonraki görsel">${arrowSvg("next")}</button>`
    : "";

  const specsHtml = specs.length
    ? `
      <dl class="product-specs">
        ${specs
          .map(
            (spec) => `
          <div class="product-spec-item">
            <dt>${escapeHtmlText(spec.label)}</dt>
            <dd>${escapeHtmlText(spec.value)}</dd>
          </div>`,
          )
          .join("")}
      </dl>`
    : "";

  const highlightsHtml = detailCopy.highlights
    .map((item) => `<li>${escapeHtmlText(item)}</li>`)
    .join("");

  const usageHtml = detailCopy.usage
    .map((item) => `<li>${escapeHtmlText(item)}</li>`)
    .join("");

  const relatedHtml = related.length
    ? `
    <section class="product-related" aria-labelledby="relatedProductsTitle">
      <div class="product-related-head">
        <h2 id="relatedProductsTitle">Benzer Ürünler</h2>
        <p class="muted">Aynı alt kategorideki diğer seçeneklere göz atın.</p>
      </div>
      <div class="product-related-grid">
        ${related
          .map(
            (item) => `
          <a class="product-related-card" href="product.html?id=${encodeURIComponent(item.id)}">
            <div class="product-related-card-media">
              <img src="${escapeHtmlAttr(item.image)}" alt="${escapeHtmlAttr(item.name)}" loading="lazy" decoding="async" />
            </div>
            <div class="product-related-card-body">
              <span class="muted">${escapeHtmlText(item.subCategory)}</span>
              <h3>${escapeHtmlText(item.name)}</h3>
            </div>
          </a>`,
          )
          .join("")}
      </div>
    </section>`
    : "";

  detail.innerHTML = `
    <div class="product-detail-hero">
      <div class="product-detail-gallery-col">
        <div class="product-gallery product-gallery--detail" data-product-gallery>
          <div class="product-gallery-frame">
            ${arrowsHtml}
            ${multi ? `<span class="product-gallery-counter" data-gallery-counter>1 / ${galleryImages.length}</span>` : ""}
            <div class="product-gallery-viewport" tabindex="0" role="region" aria-roledescription="galeri" aria-label="${escapeHtmlAttr(`${product.name} görselleri`)}">
              <div class="product-gallery-track">${slidesHtml}</div>
            </div>
          </div>
          ${multi ? `<div class="product-gallery-thumbs" role="tablist">${thumbsHtml}</div>` : ""}
        </div>
      </div>

      <aside class="product-detail-buybox">
        <div class="product-info-badges">
          <span class="product-badge">${escapeHtmlText(product.category)}</span>
          <span class="product-badge product-badge--soft">${escapeHtmlText(product.subCategory)}</span>
        </div>
        <h1 class="product-detail-title">${escapeHtmlText(product.name)}</h1>
        <p class="product-lead">${escapeHtmlText(product.description)}</p>
        ${specsHtml}
        <ul class="product-highlights" aria-label="Ürün avantajları">${highlightsHtml}</ul>
        <div class="product-price-card">
          <span class="product-price-label">Fiyatlandırma</span>
          <p class="price">${escapeHtmlText(product.price)}</p>
        </div>
        <div class="product-actions">
          <a href="${escapeHtmlAttr(wpLink)}" target="_blank" rel="noopener noreferrer" class="btn">Teklif ve Bilgi Alın</a>
          <a href="products.html?subCategory=${encodeURIComponent(product.subCategory)}" class="btn btn--ghost">Kategoriye Dön</a>
        </div>
      </aside>
    </div>

    <div class="product-detail-content product-detail-accordions">
      ${buildDetailAccordionBlock({
        title: "Ürün Hakkında",
        bodyHtml: `<p>${escapeHtmlText(detailCopy.longDescription)}</p>`,
      })}
      ${nutritionHtml}
      ${buildDetailAccordionBlock({
        title: "Kullanım",
        bodyHtml: `<ul class="product-usage-list">${usageHtml}</ul>`,
      })}
      ${buildDetailAccordionBlock({
        title: "Tedarik",
        extraClass: "product-detail-trust",
        bodyHtml:
          "<p>Ürün planlamasından sevkiyata kadar tek kanal üzerinden ilerleyen süreçlerimizle işletmenizin günlük ritmini destekliyoruz. Sipariş hacminize uygun koli planı ve düzenli iletişimle yanınızdayız.</p>",
      })}
    </div>
    ${relatedHtml}
  `;

  initProductGallery(detail.querySelector("[data-product-gallery]"));
  initProductDetailAccordions(detail);
}

function initRevealAnimations() {
  const revealTargets = document.querySelectorAll(
    ".page-hero, .card, .stat-item, .product-card, .product-detail-page, .product-detail-hero, .product-detail-block, .product-detail-accordion, .product-related-card, .contact-aside, .contact-form, .contact-map-section, .contact-page-intro-inner, .section-title, .section-lead, .image-text-media, .image-text-content, .tab-chip, .home-contact-cta, .home-contact-heading, .home-contact-split",
  );

  if (!revealTargets.length) return;

  if (prefersReducedMotion()) {
    revealTargets.forEach((element) => {
      element.classList.add("reveal", "in-view");
    });
    return;
  }

  revealTargets.forEach((element, index) => {
    element.classList.add("reveal");
    element.style.setProperty(
      "--reveal-delay",
      `${Math.min(index * 60, 420)}ms`,
    );
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15 },
  );

  revealTargets.forEach((element) => observer.observe(element));
}

function initStatCounterAnimation() {
  const statValues = document.querySelectorAll(".stat-item strong");
  if (!statValues.length) return;

  if (prefersReducedMotion()) {
    statValues.forEach((element) => {
      element.dataset.animated = "true";
    });
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const element = entry.target;
        if (element.dataset.animated === "true") return;

        const original = element.textContent.trim();
        const match = original.match(/^(\d+)/);

        if (match) {
          const target = Number(match[1]);
          const suffix = original.slice(match[1].length);
          const duration = 1300;
          const start = performance.now();

          const tick = (time) => {
            const progress = Math.min((time - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = Math.floor(target * eased);
            element.textContent = `${value}${suffix}`;

            if (progress < 1) {
              requestAnimationFrame(tick);
            } else {
              element.textContent = original;
            }
          };

          requestAnimationFrame(tick);
        }

        element.dataset.animated = "true";
        observer.unobserve(element);
      });
    },
    { threshold: 0.55 },
  );

  statValues.forEach((element) => observer.observe(element));
}

function initHeroSlider() {
  const slider = document.getElementById("heroSlider");
  const track = document.getElementById("heroTrack");
  const dots = document.querySelectorAll(".hero-dot");
  if (!slider || !track || !dots.length) return;

  const slideCount = dots.length;
  let currentIndex = 0;
  let autoplayId = null;

  function goToSlide(index) {
    currentIndex = (index + slideCount) % slideCount;
    track.style.transform = `translateX(-${currentIndex * 100}%)`;
    dots.forEach((dot, dotIndex) => {
      dot.classList.toggle("is-active", dotIndex === currentIndex);
    });
  }

  function startAutoplay() {
    stopAutoplay();
    autoplayId = window.setInterval(() => {
      goToSlide(currentIndex + 1);
    }, 5000);
  }

  function stopAutoplay() {
    if (!autoplayId) return;
    window.clearInterval(autoplayId);
    autoplayId = null;
  }

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      goToSlide(index);
      if (!prefersReducedMotion()) startAutoplay();
    });
  });

  if (prefersReducedMotion()) {
    goToSlide(0);
    return;
  }

  slider.addEventListener("mouseenter", stopAutoplay);
  slider.addEventListener("mouseleave", startAutoplay);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAutoplay();
    } else {
      startAutoplay();
    }
  });

  goToSlide(0);
  startAutoplay();
}

function initWhyParallax() {
  const section = document.getElementById("whyParallaxSection");
  if (!section) return;

  if (prefersReducedMotion()) {
    section.style.setProperty("--why-bg-shift", "0px");
    return;
  }

  let ticking = false;

  const updateParallax = () => {
    const rect = section.getBoundingClientRect();
    const viewportHeight =
      window.innerHeight || document.documentElement.clientHeight;
    const sectionCenter = rect.top + rect.height / 2;
    const viewportCenter = viewportHeight / 2;
    const normalized = (viewportCenter - sectionCenter) / viewportHeight;
    const clamped = Math.max(-1, Math.min(1, normalized));
    const shift = Math.round(clamped * 130);
    section.style.setProperty("--why-bg-shift", `${shift}px`);
    ticking = false;
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateParallax);
  };

  updateParallax();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
}

function getFormsubmitAjaxUrl(form) {
  const raw = form.getAttribute("action") || "";
  const match = raw.match(/formsubmit\.co\/([^/?#]+)/i);
  if (!match) return null;
  return `https://formsubmit.co/ajax/${match[1]}`;
}

/** FormSubmit İngilizce API metinlerini kullanıcıya Türkçe gösterir. */
function formSubmitErrorUserToast(raw) {
  const rawStr = typeof raw === "string" ? raw.trim() : "";
  const lower = rawStr.toLowerCase();

  if (
    lower.includes("activation") ||
    lower.includes("activate form") ||
    lower.includes("activate your form") ||
    lower.includes("needs activation") ||
    lower.includes("form will be activated") ||
    lower.includes("form will be actived")
  ) {
    return {
      title: "Form henüz etkin değil",
      text: "FormSubmit, güvenlik için size bir e-posta gönderdi. Gelen kutunuzdaki «Activate Form» bağlantısına tıklayıp formu etkinleştirin. Onaydan sonra mesajınızı buradan tekrar gönderebilirsiniz.",
    };
  }

  if (lower.includes("spam") || lower.includes("blocked")) {
    return {
      title: "Gönderilemedi",
      text: "Mesajınız güvenlik filtresine takıldı. Metni sadeleştirip veya bir süre sonra yeniden deneyin.",
    };
  }

  if (lower.includes("captcha") || lower.includes("recaptcha")) {
    return {
      title: "Doğrulama gerekli",
      text: "Sunucu tarafında ek doğrulama istendi. Bir süre sonra tekrar deneyin veya doğrudan info@alfasut.com adresine e-posta gönderin.",
    };
  }

  if (
    lower.includes("too many") ||
    lower.includes("rate limit") ||
    lower.includes("try again later")
  ) {
    return {
      title: "Çok fazla deneme",
      text: "Kısa sürede çok fazla gönderim yapıldı. Lütfen birkaç dakika sonra tekrar deneyin.",
    };
  }

  if (/[ğüşıöçĞÜŞİÖÇ]/.test(rawStr) && rawStr.length < 800) {
    return { title: "Gönderilemedi", text: rawStr };
  }

  return {
    title: "Gönderilemedi",
    text: "Mesaj şu an iletilemedi. Bağlantınızı kontrol edin; sorun sürerse info@alfasut.com adresine doğrudan e-posta yazabilirsiniz.",
  };
}

function ensureFormToastHost() {
  let el = document.getElementById("formToastHost");
  if (el) return el;
  el = document.createElement("div");
  el.id = "formToastHost";
  el.className = "form-toast-host";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.hidden = true;
  el.innerHTML = `
    <div class="form-toast-inner">
      <p class="form-toast-title"></p>
      <p class="form-toast-text"></p>
    </div>
    <button type="button" class="form-toast-close" aria-label="Kapat">×</button>
  `;
  document.body.appendChild(el);
  el.querySelector(".form-toast-close")?.addEventListener(
    "click",
    hideFormToast,
  );
  return el;
}

let formToastTimer = 0;

function hideFormToast() {
  const el = document.getElementById("formToastHost");
  if (!el) return;
  el.classList.remove("is-visible", "is-error");
  window.clearTimeout(formToastTimer);
  window.setTimeout(() => {
    el.hidden = true;
  }, 280);
}

function showFormToast({ title, text, isError = false }) {
  const el = ensureFormToastHost();
  const titleEl = el.querySelector(".form-toast-title");
  const textEl = el.querySelector(".form-toast-text");
  if (titleEl) titleEl.textContent = title;
  if (textEl) textEl.textContent = text;
  el.hidden = false;
  el.classList.toggle("is-error", isError);
  window.clearTimeout(formToastTimer);
  requestAnimationFrame(() => el.classList.add("is-visible"));
  formToastTimer = window.setTimeout(hideFormToast, isError ? 10000 : 7500);
}

function initContactFormsAjax() {
  document.querySelectorAll("form.contact-form").forEach((form) => {
    const ajaxUrl = getFormsubmitAjaxUrl(form);
    if (!ajaxUrl) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.classList.contains("is-sending")) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn?.textContent?.trim() || "Gönder";
      form.classList.add("is-sending");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Gönderiliyor…";
      }

      try {
        const res = await fetch(ajaxUrl, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" },
        });

        const rawText = await res.text();
        let payload = {};
        if (rawText) {
          try {
            payload = JSON.parse(rawText);
          } catch {
            payload = { message: rawText };
          }
        }

        const failMessage =
          (typeof payload.message === "string" && payload.message) ||
          (typeof payload.error === "string" && payload.error) ||
          "";

        const explicitFail =
          payload.success === false ||
          payload.success === "false" ||
          payload.ok === false;

        if (res.ok && !explicitFail) {
          showFormToast({
            title: "Gönderildi",
            text: "Mesajınız bize ulaştı. En kısa sürede sizinle iletişime geçeceğiz.",
          });
          form.reset();
        } else {
          const tr = formSubmitErrorUserToast(failMessage);
          showFormToast({
            title: tr.title,
            text: tr.text,
            isError: true,
          });
        }
      } catch {
        showFormToast({
          title: "Bağlantı hatası",
          text: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.",
          isError: true,
        });
      } finally {
        form.classList.remove("is-sending");
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }
    });
  });
}

async function init() {
  const t0 = performance.now();
  const page = document.body?.dataset?.page || "";
  const needsProductData =
    page === "home" || page === "products" || page === "product-detail";

  try {
    const data = needsProductData ? await loadData() : null;

    if (data) {
      renderHomeFeaturedTabs(data);
      renderProductsPage(data);
      renderProductDetailPage(data);
    }

    setActiveMenuItem();
    initSiteBreadcrumb(data ?? undefined);
    initMobileNavigation();
    initHeaderScrollEffect();
    initRevealAnimations();
    initStatCounterAnimation();
    initHeroSlider();
    initWhyParallax();
  } catch (error) {
    console.error(error);
  } finally {
    initContactFormsAjax();
  }
  await hidePageLoaderWhenReady(t0);
}

if (document.body?.classList.contains("page-loader-active")) {
  setPageLoaderScrollbarPad();
}

init();
