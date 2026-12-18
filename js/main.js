const menuDialog = document.getElementById("menu-dialog");
const contactDialog = document.getElementById("contact-dialog");
const bookingDialog = document.getElementById("booking-dialog");
const menuButton = document.getElementById("js_menu_modal_button");

function bindDialogLinks(selector, dialog, prepare) {
  document.querySelectorAll(selector).forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

      event.preventDefault();
      prepare(link);
      dialog.showModal();
    });
  });
}

if (typeof menuDialog?.showModal === "function") {
  menuButton.hidden = false;
  menuButton.addEventListener("click", () => menuDialog.showModal());
  menuDialog.querySelectorAll("nav a").forEach((link) => {
    link.addEventListener("click", () => menuDialog.close());
  });

  const contactContent = contactDialog.querySelector(".modal-content");
  bindDialogLinks(".js_contact_link", contactDialog, () => {
    if (!contactContent.firstElementChild) {
      contactContent.append(document.querySelector("#contacts .contacts").cloneNode(true));
    }
  });

  const bookingFrame = bookingDialog.querySelector("iframe");
  const bookingFallback = document.getElementById("booking-title");
  const storagePermission = "allow-storage-access-by-user-activation";
  if (bookingFrame.sandbox.supports(storagePermission)) bookingFrame.sandbox.add(storagePermission);
  bindDialogLinks(".js_booking_link", bookingDialog, (link) => {
    bookingFallback.href = link.href;
    bookingFrame.src = link.href;
  });
  bookingDialog.addEventListener("close", () => bookingFrame.removeAttribute("src"));
}

const navbar = document.getElementById("js_navbar");
let isScrollUpdateScheduled = false;

function updateNavbar() {
  isScrollUpdateScheduled = false;
  navbar.classList.toggle("active", window.scrollY > 200);
}

document.addEventListener("scroll", () => {
  if (isScrollUpdateScheduled) return;
  isScrollUpdateScheduled = true;
  requestAnimationFrame(updateNavbar);
}, { passive: true });

updateNavbar();
