const appConfig = window.DISCOVER_GOKARNA_CONFIG || {};
const contactPhone = String(appConfig.contactPhone || "").replace(/\D/g, "");

// Seasonal snowfall is enabled by default in December. Visitors can override
// that default, and their choice is remembered across pages and visits.
const snowPreferenceKey = "exploregokarna-snowfall";
const savedSnowPreference = localStorage.getItem(snowPreferenceKey);
const snowfallEnabled = savedSnowPreference === null
  ? new Date().getMonth() === 11
  : savedSnowPreference === "on";
const snowLayer = document.createElement("div");
snowLayer.className = "snowfall";
snowLayer.setAttribute("aria-hidden", "true");
const snowflakes = document.createDocumentFragment();
for (let i = 0; i < 42; i += 1) {
  const flake = document.createElement("span");
  flake.className = "snowfall-flake";
  flake.style.setProperty("--x", `${(i * 37 + 11) % 100}%`);
  flake.style.setProperty("--size", `${3 + (i % 4)}px`);
  flake.style.setProperty("--duration", `${9 + (i % 10)}s`);
  flake.style.setProperty("--delay", `${-(i % 19)}s`);
  flake.style.setProperty("--drift", `${((i * 17) % 90) - 45}px`);
  snowflakes.append(flake);
}
snowLayer.append(snowflakes);
document.body.append(snowLayer);

const snowToggle = document.createElement("button");
snowToggle.className = "snowfall-toggle";
snowToggle.type = "button";
snowToggle.setAttribute("aria-pressed", String(snowfallEnabled));
document.body.append(snowToggle);

function setSnowfallEnabled(enabled, savePreference = false) {
  snowLayer.classList.toggle("is-active", enabled);
  snowToggle.setAttribute("aria-pressed", String(enabled));
  snowToggle.textContent = enabled ? "❄ Snow on" : "❄ Snow off";
  snowToggle.setAttribute("aria-label", `Snowfall ${enabled ? "on" : "off"}. Activate to turn ${enabled ? "off" : "on"}.`);
  if (savePreference) localStorage.setItem(snowPreferenceKey, enabled ? "on" : "off");
}

setSnowfallEnabled(snowfallEnabled);
snowToggle.addEventListener("click", () => {
  setSnowfallEnabled(snowToggle.getAttribute("aria-pressed") !== "true", true);
});

const themePreferenceKey = "exploregokarna-theme";
const darkModeEnabled = localStorage.getItem(themePreferenceKey) === "dark";
const themeToggle = document.createElement("button");
themeToggle.className = "theme-toggle";
themeToggle.type = "button";
document.body.append(themeToggle);

function setDarkModeEnabled(enabled, savePreference = false) {
  document.documentElement.dataset.theme = enabled ? "dark" : "light";
  themeToggle.setAttribute("aria-pressed", String(enabled));
  themeToggle.textContent = enabled ? "☀ Light mode" : "◐ Dark mode";
  themeToggle.setAttribute("aria-label", `${enabled ? "Dark" : "Light"} mode enabled. Activate to switch to ${enabled ? "light" : "dark"} mode.`);
  if (savePreference) localStorage.setItem(themePreferenceKey, enabled ? "dark" : "light");
}

setDarkModeEnabled(darkModeEnabled);
themeToggle.addEventListener("click", () => {
  setDarkModeEnabled(themeToggle.getAttribute("aria-pressed") !== "true", true);
});

const whatsappMessages = {
  "trip-intake": `Hi Discover Gokarna, I want help planning a Gokarna trip.

What we want the trip to feel like:
Dietary needs or must-haves:`,
  "general-enquiry": "Hi Discover Gokarna, I want to know more about your curated Gokarna trips.",
  "drift-tier": `Hi Discover Gokarna, I am interested in the Drift tier. Could you please share more details?`,
  "immerse-tier": `Hi Discover Gokarna, I am interested in the Immerse tier. Could you please share more details?`,
  "belong-tier": `Hi Discover Gokarna, I am interested in the Belong tier. Could you please share more details?`,
};

const whatsappLinks = document.querySelectorAll("[data-whatsapp-message-key]");

whatsappLinks.forEach((link) => {
  const message = whatsappMessages[link.dataset.whatsappMessageKey] || "";

  if (!contactPhone) {
    link.setAttribute("aria-disabled", "true");
    link.setAttribute("title", "Contact phone number is not configured.");
    link.addEventListener("click", (event) => {
      event.preventDefault();
    }, { once: true });
    return;
  }

  link.href = `https://wa.me/${contactPhone}?text=${encodeURIComponent(message)}`;
});

const prefersReducedMotion = window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!prefersReducedMotion) {
  // Use a data attribute to avoid huge selector queries on every page.
  const revealTargets = document.querySelectorAll("[data-reveal]");

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.15 }
  );

  revealTargets.forEach((target, index) => {
    target.style.transitionDelay = `${Math.min(index * 70, 280)}ms`;
    observer.observe(target);
  });
}

const bookingForm = document.querySelector("#booking-form");

if (bookingForm) {
  const checkin = bookingForm.elements.checkin;
  const checkout = bookingForm.elements.checkout;
  const scooterToggle = document.querySelector("#scooter-toggle");
  const scooterDays = document.querySelector("#scooter-days");
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  checkin.min = localToday;
  checkout.min = localToday;

  checkin.addEventListener("change", () => {
    checkout.min = checkin.value || localToday;
    if (checkout.value && checkout.value <= checkin.value) checkout.value = "";
  });
  scooterToggle.addEventListener("change", () => {
    scooterDays.disabled = !scooterToggle.checked;
    scooterDays.required = scooterToggle.checked;
  });

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!bookingForm.reportValidity()) return;

    const formData = new FormData(bookingForm);
    const arrive = new Date(`${formData.get("checkin")}T00:00:00`);
    const depart = new Date(`${formData.get("checkout")}T00:00:00`);
    const nights = Math.round((depart - arrive) / 86400000);
    if (nights < 1) {
      checkout.setCustomValidity("Check-out must be after check-in.");
      checkout.reportValidity();
      checkout.setCustomValidity("");
      return;
    }

    const stay = bookingForm.querySelector('input[name="stay"]:checked');
    const tourists = Number(formData.get("tourists"));
    const roomCount = Math.ceil(tourists / 2);
    const stayCost = Number(stay.dataset.rate) * nights * roomCount;
    const chosenPlaces = formData.getAll("destination");
    const outstationPlaces = chosenPlaces.filter((place) => place !== "Gokarna");
    let total = stayCost;
    const selectedItems = [`${stay.value} stay · ${roomCount} room${roomCount === 1 ? "" : "s"} for ${tourists} tourist${tourists === 1 ? "" : "s"} · ${nights} night${nights === 1 ? "" : "s"}`];

    if (scooterToggle.checked) {
      total += Number(scooterDays.value) * 800;
      selectedItems.push(`Two-wheeler rental · ${scooterDays.value} day${Number(scooterDays.value) === 1 ? "" : "s"}`);
    }
    if (chosenPlaces.includes("Gokarna")) {
      total += 3500;
      selectedItems.push("Guided car trip · Gokarna");
    }
    if (outstationPlaces.length) {
      total += 4000;
      selectedItems.push(`Guided car trip · ${outstationPlaces.join(", ")}`);
    }
    const boating = bookingForm.querySelector('input[name="activity"]:checked');
    if (boating) {
      total += Number(boating.dataset.rate) * Number(formData.get("tourists"));
      selectedItems.push(`${boating.value} · ${formData.get("tourists")} tourist${Number(formData.get("tourists")) === 1 ? "" : "s"}`);
    }
    const customPlaces = formData.get("customPlaces").trim();
    if (customPlaces) selectedItems.push(`Custom places requested · ${customPlaces} (quote pending)`);

    const guest = document.querySelector("#invoice-guest");
    guest.replaceChildren();
    const guestName = document.createElement("strong");
    guestName.textContent = formData.get("name");
    guest.append(guestName);
    const summary = document.createElement("span");
    summary.textContent = `${formData.get("tourists")} tourist${Number(formData.get("tourists")) === 1 ? "" : "s"} · ${arrive.toLocaleDateString("en-IN")} – ${depart.toLocaleDateString("en-IN")}`;
    guest.append(summary);
    const contacts = document.createElement("span");
    contacts.textContent = `${formData.get("phone")} · ${formData.get("email")}`;
    guest.append(contacts);
    const address = document.createElement("span");
    address.textContent = formData.get("address");
    guest.append(address);

    const activitiesList = document.querySelector("#invoice-activities");
    activitiesList.replaceChildren();
    for (const item of selectedItems) {
      const listItem = document.createElement("li");
      listItem.textContent = item;
      activitiesList.append(listItem);
    }

    document.querySelector("#invoice-total").textContent = `₹${total.toLocaleString("en-IN")}`;
    const perPersonPerDay = total / (Number(formData.get("tourists")) * nights);
    document.querySelector("#invoice-per-person").textContent = `₹${perPersonPerDay.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
    const invoice = document.querySelector("#invoice");
    invoice.hidden = false;
    invoice.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

