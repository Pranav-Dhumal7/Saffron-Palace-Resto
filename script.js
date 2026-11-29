/* Saffron Palace — home page behaviour (menu filters, spice journey, testimonials). */
const menuCards = document.querySelectorAll(".menu-card");
const filterButtons = document.querySelectorAll(".filter-btn");
const spiceToggle = document.getElementById("spice-toggle");
const testimonialContent = document.getElementById("testimonial-content");
const journeySteps = document.querySelectorAll(".journey-step");
const journeyDetail = document.getElementById("journey-detail");

const testimonials = [
  {
    text: "The biryani arrives with a saffron mist and tabla serenade. Pure magic!",
    guest: "Priya & Kabir",
    spice: 5,
  },
  {
    text: "Masala dosa felt like a trip to Bengaluru's temple streets but plated like art.",
    guest: "Chef Alejandro",
    spice: 4,
  },
  {
    text: "Service team greeted us with 'Namaste' garlands & ensured every ritual was honored.",
    guest: "The Malhotra Family",
    spice: 5,
  },
  {
    text: "Catering brigade recreated a Punjabi haveli at our wedding. Guests still rave about it.",
    guest: "Aisha & Omar",
    spice: 5,
  },
];

const spiceJourneyData = [
  {
    title: "Kerala Pepper Coast",
    description:
      "Tellicherry peppercorns sun-dried along Malabar shores bring smoky heat to our grills.",
    pairing: "Paired with smoky tandoori platters and fermented dosa batter.",
  },
  {
    title: "Goan Kokum Bay",
    description:
      "Kokum fruit adds tart brilliance, balancing coconut curries and seafood stews.",
    pairing: "Spotlight in Coastal Malabar Curry and kokum spritz welcome drink.",
  },
  {
    title: "Hyderabadi Chilli Bazaar",
    description:
      "Byadgi chilies lend brick-red hue and gentle warmth to royal gravies.",
    pairing: "Defines the depth of our Nizami Dum Biryani aromatics.",
  },
  {
    title: "Kashmiri Saffron Valley",
    description:
      "Hand-plucked saffron threads steep overnight to perfume desserts and shorbas.",
    pairing: "Infuses our Cardamom Saffron Kulfi and shahi qormas.",
  },
];

let testimonialIndex = 0;
let testimonialInterval;

const renderTestimonial = () => {
  if (!testimonialContent) return;
  const { text, guest, spice } = testimonials[testimonialIndex];
  const peppers = "🌶".repeat(spice);
  testimonialContent.innerHTML = `
    <p class="testimonial-text">“${text}”</p>
    <p class="spice-stars" aria-label="${spice} spice rating">${peppers}</p>
    <p class="guest">— ${guest}</p>
  `;
};

const startCarousel = () => {
  stopCarousel();
  testimonialInterval = setInterval(() => {
    testimonialIndex = (testimonialIndex + 1) % testimonials.length;
    renderTestimonial();
  }, 6000);
};

const stopCarousel = () => clearInterval(testimonialInterval);

const filterMenu = (category) => {
  menuCards.forEach((card) => {
    const matches = category === "all" || card.dataset.category === category;
    card.style.display = matches ? "flex" : "none";
  });
};

const handleFilterClick = (event) => {
  filterButtons.forEach((btn) => btn.classList.remove("active"));
  event.currentTarget.classList.add("active");
  filterMenu(event.currentTarget.dataset.filter);
};

const handleSpiceToggle = (event) => {
  document.body.classList.toggle("show-spice", event.target.checked);
};

const handleJourneyClick = (event) => {
  const index = Number(event.currentTarget.dataset.step);
  journeySteps.forEach((btn) => btn.classList.remove("active"));
  event.currentTarget.classList.add("active");
  const data = spiceJourneyData[index];
  journeyDetail.innerHTML = `
    <h3>${data.title}</h3>
    <p>${data.description}</p>
    <p><strong>Perfect Pairing:</strong> ${data.pairing}</p>
  `;
};

const initJourney = () => {
  if (!journeyDetail) return;
  journeyDetail.innerHTML = `
    <h3>${spiceJourneyData[0].title}</h3>
    <p>${spiceJourneyData[0].description}</p>
    <p><strong>Perfect Pairing:</strong> ${spiceJourneyData[0].pairing}</p>
  `;
};

const initHome = () => {
  renderTestimonial();
  startCarousel();
  initJourney();

  filterButtons.forEach((btn) => btn.addEventListener("click", handleFilterClick));
  if (spiceToggle) spiceToggle.addEventListener("change", handleSpiceToggle);
  journeySteps.forEach((btn) => btn.addEventListener("click", handleJourneyClick));

  const prev = document.querySelector(".slider-btn.prev");
  const next = document.querySelector(".slider-btn.next");
  if (prev) {
    prev.addEventListener("click", () => {
      testimonialIndex = (testimonialIndex - 1 + testimonials.length) % testimonials.length;
      renderTestimonial();
      startCarousel();
    });
  }
  if (next) {
    next.addEventListener("click", () => {
      testimonialIndex = (testimonialIndex + 1) % testimonials.length;
      renderTestimonial();
      startCarousel();
    });
  }
};

document.addEventListener("DOMContentLoaded", initHome);
