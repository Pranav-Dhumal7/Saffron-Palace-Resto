/* Saffron Palace — reservation page: 30 minute rule, validation and confirmation. */
(function () {
  "use strict";

  var form = document.getElementById("reservation-form");
  var feedback = document.getElementById("form-feedback");
  var successPanel = document.getElementById("reservation-success");
  var dateInput = document.getElementById("res-date");
  var timeInput = document.getElementById("res-time");
  var hint = document.getElementById("signed-in-hint");
  var signinHint = document.getElementById("signin-hint");

  if (!form || !dateInput || !timeInput) return;

  function clearErrors() {
    form.querySelectorAll(".field-error").forEach(function (node) {
      node.textContent = "";
    });
    form.querySelectorAll("[aria-invalid]").forEach(function (node) {
      node.removeAttribute("aria-invalid");
    });
    feedback.textContent = "";
  }

  function showErrors(errors) {
    Object.keys(errors).forEach(function (field) {
      var target = document.getElementById("error-" + field);
      if (target) target.textContent = errors[field];
      var input = form.elements[field];
      if (input) input.setAttribute("aria-invalid", "true");
    });
    feedback.textContent = "Please correct the highlighted details and try again.";
    var firstInvalid = form.querySelector("[aria-invalid='true']");
    if (firstInvalid) firstInvalid.focus();
  }

  function todayValue() {
    var now = new Date();
    return (
      now.getFullYear() +
      "-" +
      String(now.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(now.getDate()).padStart(2, "0")
    );
  }

  function applyBounds() {
    var earliest = window.Saffron.reservations.minMoment();
    var earliestDate = window.Saffron.reservations.dateValue(earliest);

    dateInput.min = earliestDate;
    if (!dateInput.value) dateInput.value = earliestDate;

    var sameDay =
      window.Saffron.reservations.dateValue(new Date(dateInput.value + "T00:00")) === earliestDate;

    if (sameDay) {
      timeInput.min = window.Saffron.reservations.timeValue(earliest);
    } else {
      timeInput.removeAttribute("min");
    }

    if (!timeInput.value) {
      var suggested = new Date(earliest.getTime() + 45 * 60 * 1000);
      if (window.Saffron.reservations.dateValue(suggested) === dateInput.value) {
        timeInput.value = window.Saffron.reservations.timeValue(suggested);
      }
    }
  }

  function prefillFromProfile() {
    var user = window.Saffron.auth.getUser();
    if (!user) return;
    var nameField = form.elements.name;
    var emailField = form.elements.email;
    if (nameField && !nameField.value) nameField.value = user.name || "";
    if (emailField && !emailField.value) emailField.value = user.email || "";
    if (hint) {
      hint.textContent = "Reserving as " + (user.email || user.name) + ".";
      hint.hidden = false;
    }
    if (signinHint) signinHint.hidden = true;
  }

  function formatReservation(record) {
    var when = new Date(record.date + "T" + record.time);
    if (Number.isNaN(when.getTime())) return record.date + " at " + record.time;
    return when.toLocaleString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }

  function showSuccess(record) {
    document.getElementById("success-name").textContent = record.name.split(" ")[0];
    document.getElementById("success-date").textContent = formatReservation(record);
    document.getElementById("success-time").textContent = record.time;
    document.getElementById("success-guests").textContent =
      record.guests + (record.guests === 1 ? " guest" : " guests");
    document.getElementById("success-email").textContent = record.email;

    form.hidden = true;
    successPanel.hidden = false;
    successPanel.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearErrors();

    var values = Object.fromEntries(new FormData(form));
    var errors = window.Saffron.reservations.errors(values);

    if (Object.keys(errors).length) {
      showErrors(errors);
      return;
    }

    var record = window.Saffron.reservations.save(values);
    showSuccess(record);
  });

  dateInput.addEventListener("change", function () {
    applyBounds();
  });

  ["name", "email", "date", "time", "guests"].forEach(function (field) {
    var input = form.elements[field];
    if (!input) return;
    input.addEventListener("input", function () {
      var errorNode = document.getElementById("error-" + field);
      if (errorNode && errorNode.textContent) errorNode.textContent = "";
      input.removeAttribute("aria-invalid");
    });
  });

  var newReservation = document.getElementById("new-reservation");
  if (newReservation) {
    newReservation.addEventListener("click", function () {
      form.reset();
      successPanel.hidden = true;
      form.hidden = false;
      applyBounds();
      prefillFromProfile();
      var first = form.querySelector("input");
      if (first) first.focus();
    });
  }

  document.addEventListener("saffron:authchange", prefillFromProfile);

  applyBounds();
  prefillFromProfile();
})();
