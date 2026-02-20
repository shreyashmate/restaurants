const heroImages = [
  "img/hero_img.webp",
  "img/hero_img1.jpg",
  "img/hero_img2.avif",
];

const heroImageEl = document.getElementById("hero-image");
let currentImageIndex = 0;

function showNextHeroImage() {
  if (!heroImageEl) return;

  heroImageEl.classList.add("fade-out");

  setTimeout(() => {
    currentImageIndex = (currentImageIndex + 1) % heroImages.length;
    heroImageEl.src = heroImages[currentImageIndex];
    heroImageEl.classList.remove("fade-out");
  }, 350);
}

if (heroImageEl) {
  setInterval(showNextHeroImage, 4000);
}

const adminGateLinks = document.querySelectorAll("[data-admin-gate='true']");
const adminLoginModal = document.getElementById("admin-login-modal");
const adminLoginForm = document.getElementById("admin-login-form");
const adminLoginCancel = document.getElementById("admin-login-cancel");
const adminLoginError = document.getElementById("admin-login-error");
const adminUsernameInput = document.getElementById("admin-username");
const adminPasswordInput = document.getElementById("admin-password");

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin123";

function openAdminLoginModal() {
  if (!adminLoginModal || !adminLoginForm || !adminUsernameInput || !adminLoginError) return;
  adminLoginForm.reset();
  adminLoginError.textContent = "";
  adminLoginModal.classList.remove("hidden");
  adminLoginModal.setAttribute("aria-hidden", "false");
  adminUsernameInput.focus();
}

function closeAdminLoginModal() {
  if (!adminLoginModal) return;
  adminLoginModal.classList.add("hidden");
  adminLoginModal.setAttribute("aria-hidden", "true");
}

adminGateLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    openAdminLoginModal();
  });
});

if (adminLoginCancel) {
  adminLoginCancel.addEventListener("click", closeAdminLoginModal);
}

if (adminLoginForm) {
  adminLoginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!adminUsernameInput || !adminPasswordInput || !adminLoginError) return;

    const username = adminUsernameInput.value.trim();
    const password = adminPasswordInput.value;

    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      window.location.href = "admin.html";
      return;
    }

    adminLoginError.textContent = "Invalid admin username or password.";
  });
}
