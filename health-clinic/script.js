document.documentElement.classList.add("has-motion");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealCards = Array.from(document.querySelectorAll(
  ".fact-item, .stat-item, .service-card, .care-panel, .visit-card, .appointment-form, .faq-list details, .contact-action"
));

revealCards.forEach((card, index) => {
  card.classList.add("card-reveal");
  card.style.setProperty("--card-index", String(index % 6));
});

if (!reducedMotion && "IntersectionObserver" in window) {
  const cardObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.16, rootMargin: "0px 0px -40px" });

  revealCards.forEach((card) => cardObserver.observe(card));
} else {
  revealCards.forEach((card) => card.classList.add("is-visible"));
}

const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
const themeToggle = document.querySelector("#theme-toggle");
const themeToggleLabel = themeToggle.querySelector(".theme-toggle-label");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const themeStorageKey = "kyebando-theme";

const setTheme = (theme, persist = false) => {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
  themeToggle.title = `Switch to ${isDark ? "light" : "dark"} theme`;
  themeToggleLabel.textContent = `${isDark ? "Light" : "Dark"} mode`;
  themeColorMeta.content = isDark ? "#0f232d" : "#123a56";

  if (persist) {
    try {
      window.localStorage.setItem(themeStorageKey, isDark ? "dark" : "light");
    } catch (error) {
      console.warn("Could not save the color theme preference.", error);
    }
  }
};

let savedTheme = null;
try {
  savedTheme = window.localStorage.getItem(themeStorageKey);
} catch (error) {
  console.warn("Could not load the saved color theme preference.", error);
}
setTheme(savedTheme === "dark" ? "dark" : "light");

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme, true);
});

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
  primaryNav.classList.toggle("is-open", !isExpanded);
});

primaryNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    primaryNav.classList.remove("is-open");
  }
});

const careTabList = document.querySelector(".care-tabs");

if (careTabList) {
  const careTabs = Array.from(careTabList.querySelectorAll("[data-care-tab]"));
  const carePanels = Array.from(document.querySelectorAll("[data-care-panel]"));

  const activateCareTab = (selectedTab, focusTab = false) => {
    const selectedArea = selectedTab.dataset.careTab;

    careTabs.forEach((tab) => {
      const isSelected = tab === selectedTab;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;

      if (isSelected && focusTab) {
        tab.focus();
      }
    });

    carePanels.forEach((panel) => {
      const isSelected = panel.dataset.carePanel === selectedArea;
      panel.hidden = !isSelected;
      panel.classList.toggle("is-active", isSelected);
    });
  };

  careTabList.addEventListener("click", (event) => {
    const selectedTab = event.target.closest("[data-care-tab]");
    if (selectedTab) {
      activateCareTab(selectedTab);
    }
  });

  careTabList.addEventListener("keydown", (event) => {
    const currentIndex = careTabs.indexOf(event.target);
    if (currentIndex === -1) {
      return;
    }

    let nextIndex;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % careTabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + careTabs.length) % careTabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = careTabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    activateCareTab(careTabs[nextIndex], true);
  });
}

const dateInput = document.querySelector("#preferred-date");
const today = new Date();
const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 10);
dateInput.min = localToday;

document.querySelector("#current-year").textContent = String(today.getFullYear());

const appointmentForm = document.querySelector("#appointment-form");
const formStatus = document.querySelector("#form-status");
const whatsappFallback = document.querySelector("#whatsapp-fallback");

appointmentForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!appointmentForm.reportValidity()) {
    return;
  }

  const formData = new FormData(appointmentForm);
  const name = formData.get("name").toString().trim();
  const phone = formData.get("phone").toString().trim();
  const service = formData.get("service").toString();
  const preferredDate = formData.get("date").toString();
  const note = formData.get("message").toString().trim();
  const dateText = preferredDate
    ? new Date(`${preferredDate}T12:00:00`).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Flexible";
  const message = [
    "Hello Kyebando Health Clinic, I would like to request an appointment.",
    "",
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Service: ${service}`,
    `Preferred date: ${dateText}`,
    note ? `Additional note: ${note}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const whatsappUrl = `https://wa.me/256774229810?text=${encodeURIComponent(message)}`;

  whatsappFallback.href = whatsappUrl;
  formStatus.hidden = false;
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
});
