/* Saffron Palace — home page behaviour (menu filters and spice level view). */
const menuCards = document.querySelectorAll(".menu-card");
const filterButtons = document.querySelectorAll(".filter-btn");
const spiceToggle = document.getElementById("spice-toggle");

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

const initHome = () => {
  filterButtons.forEach((btn) => btn.addEventListener("click", handleFilterClick));
  if (spiceToggle) spiceToggle.addEventListener("change", handleSpiceToggle);
};

document.addEventListener("DOMContentLoaded", initHome);
