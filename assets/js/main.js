const SITE_CONFIG = Object.freeze({
  NOM_INSTITUT: "DEMO INSTITUT",
  TELEPHONE: "07 00 00 00 00",
  EMAIL: "bonjour@demo-institut.fr",
  ADRESSE: "12 Rue des Jasmins",
  VILLE: "Paris",
  HORAIRES: "Lun - Sam : 09:00 - 19:30 | Dim : fermé",
  LIEN_RDV: "https://example.com/rendez-vous",
  INSTAGRAM: "https://instagram.com/votre-institut",
  WHATSAPP: "https://wa.me/33123456789",
  MAP_QUERY: "12 Rue des Jasmins, Paris"
});

const SAFE_EXTERNAL_PROTOCOLS = new Set(["http:", "https:"]);

function sanitizePhone(phone) {
  return String(phone || "")
    .replace(/[^\d+]/g, "")
    .replace(/(?!^)\+/g, "");
}

function sanitizeEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
  return isValid ? normalized : "";
}

function sanitizeExternalUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";

  try {
    const parsed = new URL(raw, window.location.origin);
    if (!SAFE_EXTERNAL_PROTOCOLS.has(parsed.protocol)) return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

function buildHref(value, prefix) {
  if (prefix === "tel:") {
    const sanitized = sanitizePhone(value);
    return sanitized ? `tel:${sanitized}` : "#";
  }

  if (prefix === "mailto:") {
    const sanitized = sanitizeEmail(value);
    return sanitized ? `mailto:${sanitized}` : "#";
  }

  const safeUrl = sanitizeExternalUrl(value);
  return safeUrl || "#";
}
function applyConfig() {
  document.querySelectorAll("[data-config]").forEach((element) => {
    const key = element.dataset.config;
    if (SITE_CONFIG[key]) {
      element.textContent = SITE_CONFIG[key];
    }
  });

  document.querySelectorAll("[data-config-text]").forEach((element) => {
    const key = element.dataset.configText;
    if (SITE_CONFIG[key]) {
      element.textContent = SITE_CONFIG[key];
    }
  });

  document.querySelectorAll("[data-config-href]").forEach((element) => {
    const key = element.dataset.configHref;
    const prefix = element.dataset.hrefPrefix || "";
    const value = SITE_CONFIG[key];
    element.setAttribute("href", buildHref(value, prefix));
  });

  const map = document.querySelector("[data-map]");
  if (map) {
    const query = SITE_CONFIG.MAP_QUERY || `${SITE_CONFIG.ADRESSE}, ${SITE_CONFIG.VILLE}`;
    map.src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
  }
}

function buildJsonLd() {
  const script = document.getElementById("json-ld");
  if (!script) return;

  const safeSocialLinks = [SITE_CONFIG.INSTAGRAM, SITE_CONFIG.WHATSAPP]
    .map(sanitizeExternalUrl)
    .filter(Boolean);

  const json = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: SITE_CONFIG.NOM_INSTITUT,
    image: "assets/img/hero-main.jpg",
    telephone: SITE_CONFIG.TELEPHONE,
    email: sanitizeEmail(SITE_CONFIG.EMAIL) || SITE_CONFIG.EMAIL,
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE_CONFIG.ADRESSE,
      addressLocality: SITE_CONFIG.VILLE,
      addressCountry: "FR"
    },
    openingHours: SITE_CONFIG.HORAIRES,
    url: `${window.location.origin}${window.location.pathname}`
  };

  if (safeSocialLinks.length) {
    json.sameAs = safeSocialLinks;
  }

  script.textContent = JSON.stringify(json, null, 2);
}

function initYear() {
  const yearTarget = document.querySelector("[data-year]");
  if (yearTarget) {
    yearTarget.textContent = String(new Date().getFullYear());
  }
}

function initStickyHeader() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 10);
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function initAnchorOffset() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  const root = document.documentElement;

  const updateOffset = () => {
    const height = Math.ceil(header.getBoundingClientRect().height);
    root.style.setProperty("--header-offset", `${height}px`);
  };

  updateOffset();
  window.addEventListener("resize", updateOffset, { passive: true });
  window.addEventListener("orientationchange", updateOffset);
  window.addEventListener("load", updateOffset, { once: true });

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(updateOffset);
    observer.observe(header);
  }
}

function initAnchorNavigation() {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const resolveTarget = (hash) => {
    const raw = hash.startsWith("#") ? hash.slice(1) : hash;
    if (!raw) return null;

    let decoded = raw;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      decoded = raw;
    }

    return document.getElementById(decoded);
  };

  const scrollToHash = (hash, { smooth = true, updateHistory = false } = {}) => {
    const target = resolveTarget(hash);
    if (!target) return false;

    target.scrollIntoView({
      block: "start",
      behavior: smooth && !prefersReducedMotion.matches ? "smooth" : "auto"
    });

    if (updateHistory && window.location.hash !== hash) {
      history.pushState(null, "", hash);
    }

    return true;
  };

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    const hash = link.getAttribute("href");
    if (!hash || hash === "#" || link.classList.contains("skip-link")) return;
    if (!resolveTarget(hash)) return;

    link.addEventListener("click", (event) => {
      event.preventDefault();
      scrollToHash(hash, { smooth: true, updateHistory: true });
    });
  });

  const alignCurrentHash = () => {
    if (!window.location.hash) return;
    scrollToHash(window.location.hash, { smooth: false, updateHistory: false });
  };

  window.addEventListener("hashchange", alignCurrentHash);
  window.addEventListener("load", alignCurrentHash, { once: true });
  requestAnimationFrame(alignCurrentHash);
}
function initMobileNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");
  if (!toggle || !nav) return;

  const isMenuOpen = () => toggle.getAttribute("aria-expanded") === "true";

  const closeMenu = () => {
    toggle.setAttribute("aria-expanded", "false");
    nav.classList.remove("is-open");
  };

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    nav.classList.toggle("is-open", !isOpen);
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", (event) => {
    if (!isMenuOpen()) return;
    if (event.target instanceof Element && !nav.contains(event.target) && !toggle.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isMenuOpen()) {
      closeMenu();
      toggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth >= 980) closeMenu();
  });
}

function initReveal() {
  const revealItems = document.querySelectorAll(".reveal");
  if (!revealItems.length) return;

  if (!("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.15,
      rootMargin: "0px 0px -6% 0px"
    }
  );

  revealItems.forEach((item) => observer.observe(item));
}

function initLightbox() {
  const lightbox = document.getElementById("lightbox");
  const image = lightbox?.querySelector(".lightbox__image");
  const caption = lightbox?.querySelector(".lightbox__caption");
  const closeBtn = lightbox?.querySelector(".lightbox__close");
  const prevBtn = lightbox?.querySelector(".lightbox__nav--prev");
  const nextBtn = lightbox?.querySelector(".lightbox__nav--next");
  const triggers = Array.from(document.querySelectorAll(".gallery__trigger"));

  if (!lightbox || !image || !caption || !closeBtn || !prevBtn || !nextBtn || !triggers.length) {
    return;
  }

  let currentIndex = 0;
  let lastFocused = null;

  const slides = triggers.map((trigger) => ({
    src: trigger.dataset.full || "",
    alt: trigger.dataset.alt || "",
    caption: trigger.dataset.caption || ""
  }));

  const render = () => {
    const slide = slides[currentIndex];
    image.src = slide.src;
    image.alt = slide.alt;
    caption.textContent = slide.caption;
  };

  const open = (index) => {
    currentIndex = index;
    render();
    lastFocused = document.activeElement;
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    closeBtn.focus();
  };

  const close = () => {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  };

  const prev = () => {
    currentIndex = (currentIndex - 1 + slides.length) % slides.length;
    render();
  };

  const next = () => {
    currentIndex = (currentIndex + 1) % slides.length;
    render();
  };

  triggers.forEach((trigger, index) => {
    trigger.addEventListener("click", () => open(index));
  });

  closeBtn.addEventListener("click", close);
  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
      close();
    }
  });

  document.addEventListener("keydown", (event) => {
    const isOpen = lightbox.classList.contains("is-open");
    if (!isOpen) return;

    if (event.key === "Escape") close();
    if (event.key === "ArrowLeft") prev();
    if (event.key === "ArrowRight") next();
  });
}

function initCarousel() {
  const carousel = document.querySelector("[data-carousel]");
  if (!carousel) return;

  const viewport = carousel.querySelector(".carousel__viewport");
  const slides = Array.from(carousel.querySelectorAll(".carousel__slide"));
  const prevBtn = carousel.querySelector("[data-carousel-prev]");
  const nextBtn = carousel.querySelector("[data-carousel-next]");
  const dots = Array.from(carousel.querySelectorAll("[data-carousel-dot]"));
  if (!viewport || !slides.length || !prevBtn || !nextBtn || !dots.length) return;

  let index = 0;
  let autoTimer = null;

  const render = () => {
    slides.forEach((slide, slideIndex) => {
      const active = slideIndex === index;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });

    dots.forEach((dot, dotIndex) => {
      const active = dotIndex === index;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-pressed", String(active));
    });

    viewport.setAttribute("aria-label", `Avis ${index + 1} sur ${slides.length}`);
  };

  const goTo = (target) => {
    index = (target + slides.length) % slides.length;
    render();
  };

  const startAuto = () => {
    stopAuto();
    autoTimer = window.setInterval(() => {
      goTo(index + 1);
    }, 7000);
  };

  const stopAuto = () => {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  };

  prevBtn.addEventListener("click", () => goTo(index - 1));
  nextBtn.addEventListener("click", () => goTo(index + 1));
  dots.forEach((dot, dotIndex) => {
    dot.addEventListener("click", () => goTo(dotIndex));
  });

  viewport.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") goTo(index - 1);
    if (event.key === "ArrowRight") goTo(index + 1);
  });

  carousel.addEventListener("mouseenter", stopAuto);
  carousel.addEventListener("mouseleave", startAuto);
  carousel.addEventListener("focusin", stopAuto);
  carousel.addEventListener("focusout", (event) => {
    if (!carousel.contains(event.relatedTarget)) {
      startAuto();
    }
  });

  render();
  startAuto();
}

function initServicesShowcase() {
  const section = document.querySelector("[data-services-component]");
  if (!section) return;

  const showcase = section.querySelector("[data-services-showcase]");
  const mainImage = section.querySelector("[data-service-main-image]");
  const caption = section.querySelector("[data-service-main-caption]");
  const prevButton = section.querySelector("[data-service-prev]");
  const nextButton = section.querySelector("[data-service-next]");
  const cards = Array.from(section.querySelectorAll("[data-service-card]"));

  if (!showcase || !mainImage || !caption || !cards.length) return;

  const fallbackSrc = mainImage.dataset.fallbackSrc || mainImage.getAttribute("src") || "";
  let activeIndex = Math.max(0, cards.findIndex((card) => card.classList.contains("is-active")));
  let transitionToken = 0;

  const preload = (src) =>
    new Promise((resolve) => {
      if (!src) {
        resolve("");
        return;
      }

      const img = new Image();
      img.onload = () => resolve(src);
      img.onerror = () => resolve("");
      img.src = src;
    });

  const updateCardsState = () => {
    cards.forEach((card, index) => {
      const isActive = index === activeIndex;
      card.classList.toggle("is-active", isActive);
      card.setAttribute("aria-pressed", String(isActive));
    });
  };

  const applyShowcase = (src, alt, text, animate = true) => {
    const safeSrc = src || fallbackSrc || mainImage.getAttribute("src") || "";
    const safeAlt = alt || mainImage.alt;
    const safeCaption = text || caption.textContent;

    const commit = () => {
      if (safeSrc) {
        mainImage.src = safeSrc;
      }
      mainImage.alt = safeAlt;
      caption.textContent = safeCaption;
      showcase.classList.remove("is-changing");
    };

    if (!animate) {
      commit();
      return;
    }

    showcase.classList.add("is-changing");
    window.setTimeout(commit, 120);
  };

  const activateByIndex = async (index, options = {}) => {
    const count = cards.length;
    if (!count) return;

    const normalized = (index + count) % count;
    const card = cards[normalized];
    const token = ++transitionToken;

    const targetSrc = card.dataset.serviceImage || "";
    const loadedTarget = await preload(targetSrc);
    const loadedFallback = loadedTarget ? "" : await preload(fallbackSrc);

    if (token !== transitionToken) return;

    activeIndex = normalized;
    updateCardsState();

    applyShowcase(
      loadedTarget || loadedFallback || mainImage.getAttribute("src") || "",
      card.dataset.serviceAlt || card.querySelector("h3")?.textContent || mainImage.alt,
      card.dataset.serviceCaption || card.querySelector("p")?.textContent || caption.textContent,
      !options.instant
    );
  };

  cards.forEach((card, index) => {
    card.addEventListener("click", () => {
      activateByIndex(index);
    });

    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activateByIndex(index);
      }
    });
  });

  prevButton?.addEventListener("click", () => {
    activateByIndex(activeIndex - 1);
  });

  nextButton?.addEventListener("click", () => {
    activateByIndex(activeIndex + 1);
  });

  updateCardsState();
  activateByIndex(activeIndex, { instant: true });
}

function initContactForm() {
  const form = document.querySelector(".contact-form");
  const status = form?.querySelector(".form__status");
  if (!form || !status) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      status.textContent = "Merci de compléter les champs obligatoires.";
      return;
    }

    const nameField = form.elements.namedItem("name");
    const rawName = nameField && "value" in nameField ? String(nameField.value).trim() : "";
    const firstName = rawName.split(" ")[0] || "vous";
    status.textContent = `Merci ${firstName}, votre message est bien reçu. Nous revenons vers vous très vite.`;
    form.reset();
  });
}

function init() {
  applyConfig();
  buildJsonLd();
  initYear();
  initStickyHeader();
  initAnchorOffset();
  initMobileNav();
  initAnchorNavigation();
  initReveal();
  initServicesShowcase();
  initLightbox();
  initCarousel();
  initContactForm();
}

document.addEventListener("DOMContentLoaded", init);


