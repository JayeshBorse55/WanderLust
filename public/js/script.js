(() => {
  "use strict";

  // Bootstrap form validation
  document.querySelectorAll(".needs-validation").forEach((form) => {
    form.addEventListener("submit", (event) => {
      if (!form.checkValidity()) {
        event.preventDefault();
        event.stopPropagation();
      }
      form.classList.add("was-validated");
    });
  });

  // Confirm before destructive actions: <form data-confirm="Are you sure?">
  document.querySelectorAll("form[data-confirm]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      if (!window.confirm(form.dataset.confirm)) event.preventDefault();
    });
  });

  // Show/hide GST on listing cards
  const taxSwitch = document.getElementById("taxSwitch");
  if (taxSwitch) {
    taxSwitch.addEventListener("change", () => {
      document.querySelectorAll(".tax-info").forEach((el) => {
        el.style.display = taxSwitch.checked ? "inline" : "none";
      });
    });
  }

  // Preview a chosen image before uploading
  document.querySelectorAll("input[type=file][data-preview]").forEach((input) => {
    input.addEventListener("change", () => {
      const img = document.querySelector(input.dataset.preview);
      const file = input.files && input.files[0];
      if (!img || !file) return;
      img.src = URL.createObjectURL(file);
      img.classList.remove("d-none");
    });
  });

  // Booking form: keep dates sensible and show a live price summary
  const bookingForm = document.getElementById("bookingForm");
  if (bookingForm) {
    const price = Number(bookingForm.dataset.price);
    const checkIn = document.getElementById("checkIn");
    const checkOut = document.getElementById("checkOut");
    const summary = document.getElementById("bookingSummary");
    const inr = (n) => "\u20B9" + Math.round(n).toLocaleString("en-IN");
    const DAY = 24 * 60 * 60 * 1000;

    const update = () => {
      if (checkIn.value) {
        const next = new Date(new Date(checkIn.value).getTime() + DAY).toISOString().slice(0, 10);
        checkOut.min = next;
        if (checkOut.value && checkOut.value < next) checkOut.value = "";
      }
      if (!checkIn.value || !checkOut.value) return summary.classList.add("d-none");
      const nights = Math.round((new Date(checkOut.value) - new Date(checkIn.value)) / DAY);
      if (nights < 1) return summary.classList.add("d-none");
      const subtotal = nights * price;
      const gst = subtotal * 0.18;
      summary.innerHTML = "";
      [
        [inr(price) + " x " + nights + " night" + (nights > 1 ? "s" : ""), inr(subtotal)],
        ["GST (18%)", inr(gst)],
        ["Total", inr(subtotal + gst)],
      ].forEach(([label, value], i, all) => {
        const row = document.createElement("div");
        row.className = "d-flex justify-content-between" + (i === all.length - 1 ? " fw-bold border-top pt-2 mt-1" : "");
        const a = document.createElement("span"); a.textContent = label;
        const b = document.createElement("span"); b.textContent = value;
        row.append(a, b);
        summary.append(row);
      });
      summary.classList.remove("d-none");
    };
    checkIn.addEventListener("change", update);
    checkOut.addEventListener("change", update);
  }
})();
