// 1) Cambia este número por el tuyo (código de país + número, sin + ni espacios)
const WHATSAPP = "56978917477";
const wa = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("waFloat").href = wa("¡Hola! Quiero cotizar un regalo personalizado.");

// Menú móvil
const nav = document.getElementById("mainNav");
const toggle = document.getElementById("menuToggle");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("menu-open");
  toggle.setAttribute("aria-expanded", open);
});
nav.addEventListener("click", (e) => { if (e.target.tagName === "A") { nav.classList.remove("menu-open"); toggle.setAttribute("aria-expanded", false); } });

// Botones "Cotizar / Consultar" eligen el producto en el formulario
document.querySelectorAll("[data-product]").forEach((el) =>
  el.addEventListener("click", () => { document.getElementById("qProduct").value = el.dataset.product; })
);

// Formulario de cotización -> WhatsApp
document.getElementById("quoteForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = qName.value.trim(), product = qProduct.value, idea = qIdea.value.trim();
  const msg = `¡Hola! Soy ${name}. Quiero cotizar: ${product}.` + (idea ? ` Mi idea: ${idea}` : "");
  window.open(wa(msg), "_blank", "noopener");
});

// Reseñas (se guardan en este navegador)
const KEY = "casaEstampaReviews";
const demo = [
  { name: "Cliente de Casa Estampa", rating: 5, text: "Un regalo especial y hecho con mucho cariño." },
  { name: "Cliente de Casa Estampa", rating: 5, text: "Me encantó poder personalizarlo a mi gusto." },
  { name: "Cliente de Casa Estampa", rating: 5, text: "Quedó tal como lo imaginaba. ¡Muchas gracias!" }
];
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
function render() {
  const list = document.getElementById("reviewsList");
  list.innerHTML = "";
  [...load(), ...demo].slice(0, 6).forEach((r) => {
    const card = document.createElement("article");
    card.className = "card review-card";
    const stars = document.createElement("div"); stars.className = "stars"; stars.textContent = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
    const p = document.createElement("p"); p.textContent = `“${r.text}”`;
    const b = document.createElement("b"); b.textContent = r.name;
    card.append(stars, p, b);
    list.append(card);
  });
}
render();

const dialog = document.getElementById("reviewDialog");
document.getElementById("reviewButton").addEventListener("click", () => dialog.showModal());
document.getElementById("reviewForm").addEventListener("submit", (e) => {
  if (e.submitter && e.submitter.value === "cancel") return;
  const reviews = load();
  reviews.unshift({ name: reviewName.value.trim(), rating: +reviewRating.value, text: reviewText.value.trim() });
  try { localStorage.setItem(KEY, JSON.stringify(reviews.slice(0, 20))); } catch {}
  e.target.reset();
  render();
});

// Aparición suave al hacer scroll
const items = document.querySelectorAll(".section-heading, .card, .steps li, .video-frame, .faq details, .trust-strip div, .quote-form");
items.forEach((el, i) => {
  el.classList.add("reveal");
  el.style.transitionDelay = (i % 3) * 0.08 + "s";
});
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  items.forEach((el) => io.observe(el));
} else {
  items.forEach((el) => el.classList.add("visible"));
}