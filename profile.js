/* Saffron Palace — profile page: view, edit and save account details. */
(function () {
  "use strict";

  var signedOutCard = document.getElementById("signed-out-card");
  var profileCard = document.getElementById("profile-card");
  var form = document.getElementById("profile-form");
  var feedback = document.getElementById("profile-feedback");
  var editButton = document.getElementById("edit-profile-btn");
  var cancelButton = document.getElementById("cancel-edit");
  var logoutButton = document.getElementById("profile-logout");
  var avatar = document.getElementById("profile-avatar");

  if (!profileCard || !form) return;

  function initials(name) {
    return (name || "Guest")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .join("");
  }

  function clearErrors() {
    form.querySelectorAll(".field-error").forEach(function (node) {
      node.textContent = "";
    });
    form.querySelectorAll("[aria-invalid]").forEach(function (node) {
      node.removeAttribute("aria-invalid");
    });
  }

  function validate(values) {
    var errors = {};
    if (!values.name || values.name.trim().length < 2) {
      errors.name = "Please enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((values.email || "").trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (!/^[+]?[\d][\d\s()-]{7,}$/.test((values.mobile || "").trim())) {
      errors.mobile = "Enter a valid mobile number, for example +91 98765 43210.";
    }
    return errors;
  }

  function render() {
    var user = window.Saffron.auth.getUser();
    var signedIn = Boolean(user);

    signedOutCard.hidden = signedIn;
    profileCard.hidden = !signedIn;
    if (!signedIn) {
      closeEditor();
      return;
    }

    document.getElementById("profile-display-name").textContent = user.name || "Guest";
    document.getElementById("profile-display-email").textContent = user.email || "";
    document.getElementById("profile-name").textContent = user.name || "Not provided";
    document.getElementById("profile-email").textContent = user.email || "Not provided";
    document.getElementById("profile-mobile").textContent = user.mobile || "Not provided";

    if (user.picture) {
      avatar.src = user.picture;
      avatar.hidden = false;
      avatar.alt = (user.name || "Guest") + " profile picture";
    } else {
      avatar.hidden = true;
      avatar.alt = "";
    }

    if (avatar.hidden) {
      var fallback = document.getElementById("profile-initials");
      if (!fallback) {
        fallback = document.createElement("span");
        fallback.id = "profile-initials";
        fallback.className = "profile-initials";
        fallback.setAttribute("aria-hidden", "true");
        avatar.insertAdjacentElement("afterend", fallback);
      }
      fallback.textContent = initials(user.name);
      fallback.hidden = false;
    } else {
      var existing = document.getElementById("profile-initials");
      if (existing) existing.hidden = true;
    }

    if (form.hidden) {
      form.elements.name.value = user.name || "";
      form.elements.email.value = user.email || "";
      form.elements.mobile.value = user.mobile || "";
    }
  }

  function openEditor() {
    var user = window.Saffron.auth.getUser();
    if (!user) return;
    form.elements.name.value = user.name || "";
    form.elements.email.value = user.email || "";
    form.elements.mobile.value = user.mobile || "";
    clearErrors();
    feedback.textContent = "";
    form.hidden = false;
    editButton.hidden = true;
    form.elements.name.focus();
  }

  function closeEditor() {
    form.hidden = true;
    if (editButton) editButton.hidden = false;
    clearErrors();
  }

  if (editButton) editButton.addEventListener("click", openEditor);
  if (cancelButton) {
    cancelButton.addEventListener("click", function () {
      closeEditor();
      feedback.textContent = "";
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearErrors();
    feedback.textContent = "";

    var values = Object.fromEntries(new FormData(form));
    var errors = validate(values);

    if (Object.keys(errors).length) {
      Object.keys(errors).forEach(function (field) {
        var node = document.getElementById("profile-error-" + field);
        if (node) node.textContent = errors[field];
        var input = form.elements[field];
        if (input) input.setAttribute("aria-invalid", "true");
      });
      var firstInvalid = form.querySelector("[aria-invalid='true']");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    window.Saffron.auth.saveProfile({
      name: values.name.trim(),
      email: values.email.trim(),
      mobile: values.mobile.trim(),
    });

    closeEditor();
    render();
    feedback.textContent = "Profile updated successfully.";
    window.Saffron.ui.toast("Profile updated");
  });

  form.querySelectorAll("input").forEach(function (input) {
    input.addEventListener("input", function () {
      var node = document.getElementById("profile-error-" + input.name);
      if (node) node.textContent = "";
      input.removeAttribute("aria-invalid");
    });
  });

  if (logoutButton) {
    logoutButton.addEventListener("click", function () {
      window.Saffron.auth.signOut();
      feedback.textContent = "";
      render();
    });
  }

  document.addEventListener("saffron:authchange", function () {
    render();
  });

  render();
})();
