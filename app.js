/* Saffron Palace — shared behaviour: cart, profile, Google sign-in, reservations. */
(function () {
  "use strict";

  var CONFIG = Object.assign({ googleClientId: "" }, window.SAFFRON_CONFIG || {});
  var ADVANCE_MS = 30 * 60 * 1000;
  var RESERVATION_NOTICE =
    "Please make your reservation at least 30 minutes in advance. Reservations are subject to availability and confirmation from the restaurant.";

  var KEYS = {
    cart: "saffron.cart.v1",
    session: "saffron.session.v1",
    reservations: "saffron.reservations.v1",
    orders: "saffron.orders.v1",
    profile: function (sub) {
      return "saffron.profile.v1." + sub;
    },
  };

  /* ------------------------------------------------------------------ utils */

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      var value = JSON.parse(raw);
      return value === null || value === undefined ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn("Saffron Palace: unable to save data.", error);
    }
  }

  function escapeHtml(value) {
    return String(value === undefined || value === null ? "" : value).replace(
      /[&<>"']/g,
      function (char) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[char];
      }
    );
  }

  var priceFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

  function formatPrice(amount) {
    var value = Number(amount);
    return priceFormatter.format(Number.isFinite(value) ? value : 0);
  }

  var toastTimer;
  function showToast(message) {
    var toast = document.getElementById("saffron-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("show");
    }, 2600);
  }

  /* ------------------------------------------------------------------- cart */

  var cart = {
    items: function () {
      var items = read(KEYS.cart, []);
      return Array.isArray(items) ? items : [];
    },
    persist: function (items) {
      write(KEYS.cart, items);
      renderCart();
    },
    add: function (item) {
      if (!item || !item.id) return;
      var items = cart.items();
      var existing = items.filter(function (entry) {
        return entry.id === item.id;
      })[0];
      if (existing) {
        existing.qty += 1;
      } else {
        items.push({
          id: item.id,
          name: item.name,
          price: Number(item.price) || 0,
          image: item.image || "",
          qty: 1,
        });
      }
      cart.persist(items);
      showToast(item.name + " added to cart");
    },
    setQty: function (id, qty) {
      var items = cart.items().map(function (entry) {
        if (entry.id === id) entry.qty = qty;
        return entry;
      }).filter(function (entry) {
        return entry.qty > 0;
      });
      cart.persist(items);
    },
    remove: function (id) {
      cart.persist(
        cart.items().filter(function (entry) {
          return entry.id !== id;
        })
      );
    },
    clear: function () {
      cart.persist([]);
    },
    count: function () {
      return cart.items().reduce(function (sum, entry) {
        return sum + entry.qty;
      }, 0);
    },
    total: function () {
      return cart.items().reduce(function (sum, entry) {
        return sum + entry.qty * entry.price;
      }, 0);
    },
  };

  function renderCart() {
    var items = cart.items();
    var count = cart.count();
    var badge = document.getElementById("cart-count");
    if (badge) {
      badge.textContent = String(count);
      badge.hidden = count === 0;
    }

    var continueBtn = document.getElementById("cart-continue");
    if (continueBtn) continueBtn.disabled = count === 0;
    var clearBtn = document.getElementById("cart-clear");
    if (clearBtn) clearBtn.disabled = count === 0;

    var list = document.getElementById("cart-items");
    if (!list) return;

    if (!items.length) {
      list.innerHTML =
        '<p class="cart-empty">Your cart is empty. Add a dish from the menu to begin.</p>';
    } else {
      list.innerHTML = items
        .map(function (item) {
          return (
            '<div class="cart-item" data-id="' + escapeHtml(item.id) + '">' +
            (item.image
              ? '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '" width="64" height="64" loading="lazy" />'
              : "") +
            '<div class="cart-item-info">' +
            '<p class="cart-item-name">' + escapeHtml(item.name) + "</p>" +
            '<p class="cart-item-price">' + formatPrice(item.price) + "</p>" +
            '<div class="qty-control" role="group" aria-label="Quantity for ' + escapeHtml(item.name) + '">' +
            '<button type="button" data-cart-decrease aria-label="Decrease quantity">\u2212</button>' +
            "<span>" + item.qty + "</span>" +
            '<button type="button" data-cart-increase aria-label="Increase quantity">+</button>' +
            "</div>" +
            "</div>" +
            '<div class="cart-item-side">' +
            "<strong>" + formatPrice(item.price * item.qty) + "</strong>" +
            '<button type="button" class="link-btn" data-cart-remove>Remove</button>' +
            "</div>" +
            "</div>"
          );
        })
        .join("");
    }

    var total = document.getElementById("cart-total");
    if (total) total.textContent = formatPrice(cart.total());
  }

  function openCart() {
    var drawer = document.getElementById("cart-drawer");
    var overlay = document.getElementById("cart-overlay");
    if (!drawer || !overlay) return;
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    overlay.classList.add("open");
    document.body.classList.add("no-scroll");
    var close = document.getElementById("cart-close");
    if (close) close.focus();
  }

  function closeCart() {
    var drawer = document.getElementById("cart-drawer");
    var overlay = document.getElementById("cart-overlay");
    if (!drawer || !overlay) return;
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    overlay.classList.remove("open");
    document.body.classList.remove("no-scroll");
  }

  /* --------------------------------------------------------------- profiles */

  function decodeJwt(token) {
    var payload = String(token).split(".")[1];
    if (!payload) throw new Error("Google returned an unexpected token.");
    var base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    var padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    var binary = atob(padded);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function getSession() {
    var session = read(KEYS.session, null);
    if (!session || !session.sub) return null;
    if (session.exp && session.exp * 1000 <= Date.now()) {
      write(KEYS.session, null);
      return null;
    }
    return session;
  }

  function getUser() {
    var session = getSession();
    if (!session) return null;
    var saved = read(KEYS.profile(session.sub), {}) || {};
    return {
      sub: session.sub,
      name: saved.name || session.name || "",
      email: saved.email || session.email || "",
      mobile: saved.mobile || "",
      picture: saved.picture || session.picture || "",
    };
  }

  function authChange() {
    document.dispatchEvent(new CustomEvent("saffron:authchange", { detail: { user: getUser() } }));
  }

  function saveProfile(patch) {
    var session = getSession();
    if (!session) throw new Error("Sign in to update your profile.");
    var current = read(KEYS.profile(session.sub), {}) || {};
    var next = {
      name: patch.name !== undefined ? patch.name : current.name || session.name,
      email: patch.email !== undefined ? patch.email : current.email || session.email,
      mobile: patch.mobile !== undefined ? patch.mobile : current.mobile || "",
      picture: current.picture || session.picture || "",
    };
    write(KEYS.profile(session.sub), next);
    authChange();
    return getUser();
  }

  function signOut() {
    write(KEYS.session, null);
    try {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        window.google.accounts.id.disableAutoSelect();
      }
    } catch (error) {
      /* ignore */
    }
    authChange();
    showToast("You have been signed out.");
  }

  var gisPromise = null;
  function loadGoogleScript() {
    if (window.google && window.google.accounts && window.google.accounts.id) {
      return Promise.resolve();
    }
    if (!gisPromise) {
      gisPromise = new Promise(function (resolve, reject) {
        var script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.onload = function () {
          resolve();
        };
        script.onerror = function () {
          gisPromise = null;
          reject(new Error("Google Sign-In could not be loaded. Check your connection and try again."));
        };
        document.head.appendChild(script);
      });
    }
    return gisPromise;
  }

  function showAuthNote(message) {
    var note = document.getElementById("auth-note");
    if (!note) return;
    note.textContent = message;
    note.hidden = !message;
  }

  function handleGoogleCredential(response) {
    try {
      var claims = decodeJwt(response.credential);
      var now = Math.floor(Date.now() / 1000);
      if (claims.exp && claims.exp < now) throw new Error("This Google session expired. Please sign in again.");
      if (!claims.sub) throw new Error("Google did not return an account identifier.");

      var session = {
        sub: claims.sub,
        name: claims.name || "",
        email: claims.email || "",
        picture: claims.picture || "",
        exp: claims.exp || now + 3600,
        credential: response.credential,
        signedInAt: Date.now(),
      };
      write(KEYS.session, session);

      if (!read(KEYS.profile(claims.sub), null)) {
        write(KEYS.profile(claims.sub), {
          name: session.name,
          email: session.email,
          mobile: "",
          picture: session.picture,
        });
      }

      syncHeader();
      closeAuthModal();
      authChange();
      showToast("Welcome, " + (session.name ? session.name.split(" ")[0] : "friend") + "!");
    } catch (error) {
      showAuthNote(error && error.message ? error.message : "Sign-in failed. Please try again.");
    }
  }

  function openAuthModal() {
    var modal = document.getElementById("auth-modal");
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    showAuthNote("");
    var target = document.getElementById("google-button");
    if (target) target.innerHTML = "";

    if (!CONFIG.googleClientId) {
      showAuthNote(
        "Google Sign-In is not configured yet. Add your Google OAuth Client ID to config.js (window.SAFFRON_CONFIG.googleClientId) to enable it."
      );
      return;
    }

    loadGoogleScript()
      .then(function () {
        window.google.accounts.id.initialize({
          client_id: CONFIG.googleClientId,
          callback: handleGoogleCredential,
          ux_mode: "popup",
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        if (!target) return;
        target.innerHTML = "";
        window.google.accounts.id.renderButton(target, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "left",
          width: 300,
        });
      })
      .catch(function (error) {
        showAuthNote(error.message);
      });
  }

  function closeAuthModal() {
    var modal = document.getElementById("auth-modal");
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  /* ----------------------------------------------------------- reservations */

  function minReservationMoment() {
    return new Date(Date.now() + ADVANCE_MS);
  }

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function dateInputValue(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function timeInputValue(date) {
    return pad(date.getHours()) + ":" + pad(date.getMinutes());
  }

  function reservationErrors(values) {
    var errors = {};
    var now = Date.now();

    if (!values.name || values.name.trim().length < 2) {
      errors.name = "Please enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((values.email || "").trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (!values.date) {
      errors.date = "Choose a reservation date.";
    }
    if (!values.time) {
      errors.time = "Choose a reservation time.";
    }

    var guests = Number(values.guests);
    if (!Number.isInteger(guests) || guests < 1 || guests > 20) {
      errors.guests = "Enter a party size between 1 and 20 guests.";
    }

    if (values.date && values.time) {
      var selected = new Date(values.date + "T" + values.time);
      if (Number.isNaN(selected.getTime())) {
        errors.time = "Choose a valid date and time.";
      } else if (selected.getTime() < now + ADVANCE_MS) {
        errors.time = "Reservations must be at least 30 minutes from now.";
        errors.date = errors.date || "Pick a date and time at least 30 minutes ahead.";
      }
    }

    return errors;
  }

  function saveReservation(values) {
    var list = read(KEYS.reservations, []);
    if (!Array.isArray(list)) list = [];
    var user = getUser();
    var record = {
      id: "res-" + Date.now().toString(36),
      name: values.name.trim(),
      email: values.email.trim(),
      date: values.date,
      time: values.time,
      guests: Number(values.guests),
      createdAt: new Date().toISOString(),
      userSub: user ? user.sub : null,
    };
    list.push(record);
    write(KEYS.reservations, list);
    return record;
  }

  function reservationsForCurrentUser() {
    var user = getUser();
    if (!user) return [];
    return (read(KEYS.reservations, []) || []).filter(function (entry) {
      return entry.userSub === user.sub;
    });
  }

  /* --------------------------------------------------------------- orders */

  var SAVINGS_RATE = 0.1;
  var ETA_BASE_MINUTES = 14;
  var ETA_PER_ITEM_MINUTES = 3;
  var ETA_MAX_MINUTES = 45;

  function checkoutSummary(items) {
    var lines = Array.isArray(items) ? items : cart.items();
    var itemsTotal = 0;
    var count = 0;
    lines.forEach(function (entry) {
      var qty = Number(entry.qty) || 0;
      itemsTotal += qty * (Number(entry.price) || 0);
      count += qty;
    });
    var savings = itemsTotal > 0 ? Math.round(itemsTotal * SAVINGS_RATE) : 0;
    var etaMinutes = count > 0
      ? Math.min(ETA_MAX_MINUTES, ETA_BASE_MINUTES + ETA_PER_ITEM_MINUTES * (count - 1))
      : 0;
    return {
      itemsTotal: itemsTotal,
      savings: savings,
      grandTotal: itemsTotal - savings,
      etaMinutes: etaMinutes,
      count: count,
      lines: lines.length,
    };
  }

  function listOrders() {
    var list = read(KEYS.orders, []);
    return Array.isArray(list) ? list : [];
  }

  function ordersForCurrentUser() {
    var user = getUser();
    if (!user) return [];
    return listOrders().filter(function (entry) {
      return entry.userSub === user.sub;
    });
  }

  function nextOrderId() {
    return "SP-" + Date.now().toString(36).toUpperCase().slice(-6);
  }

  function placeOrder() {
    var user = getUser();
    if (!user) throw new Error("Sign in to place your order.");

    var items = cart.items().map(function (entry) {
      return {
        id: entry.id,
        name: entry.name,
        price: Number(entry.price) || 0,
        qty: Number(entry.qty) || 0,
        image: entry.image || "",
      };
    });
    if (!items.length) throw new Error("Your cart is empty.");

    var summary = checkoutSummary(items);
    var order = {
      id: nextOrderId(),
      userSub: user.sub,
      name: user.name,
      email: user.email,
      items: items,
      itemsTotal: summary.itemsTotal,
      savings: summary.savings,
      grandTotal: summary.grandTotal,
      etaMinutes: summary.etaMinutes,
      status: "Confirmed",
      createdAt: new Date().toISOString(),
    };

    var all = listOrders();
    all.push(order);
    write(KEYS.orders, all);
    cart.persist([]);
    return order;
  }

  /* --------------------------------------------------------------- chrome */

  function syncHeader() {
    var user = getUser();
    var authTrigger = document.getElementById("auth-trigger");
    var userMenu = document.getElementById("user-menu");
    var avatar = document.getElementById("user-avatar");

    if (authTrigger) authTrigger.hidden = Boolean(user);
    if (userMenu) userMenu.hidden = !user;
    if (user && avatar) {
      if (user.picture) {
        avatar.src = user.picture;
        avatar.hidden = false;
      } else {
        avatar.hidden = true;
      }
      avatar.alt = user.name ? user.name + " profile picture" : "Profile picture";
    }
  }

  function buildChrome() {
    var body = document.body;

    var overlay = document.createElement("div");
    overlay.className = "drawer-overlay";
    overlay.id = "cart-overlay";
    body.appendChild(overlay);

    var drawer = document.createElement("aside");
    drawer.className = "cart-drawer";
    drawer.id = "cart-drawer";
    drawer.setAttribute("aria-hidden", "true");
    drawer.setAttribute("aria-labelledby", "cart-title");
    drawer.innerHTML =
      '<div class="cart-drawer-head">' +
      '<h3 id="cart-title">Your Order</h3>' +
      '<button type="button" class="drawer-close" id="cart-close" aria-label="Close cart">\u2715</button>' +
      "</div>" +
      '<div class="cart-items" id="cart-items"></div>' +
      '<div class="cart-drawer-foot">' +
      '<div class="cart-total"><span>Total</span><strong id="cart-total">' + formatPrice(0) + "</strong></div>" +
      '<p class="cart-note">All prices in Indian Rupees (\u20b9), taxes included. Pay at the restaurant.</p>' +
      '<div class="cart-actions">' +
      '<button type="button" class="btn primary btn-block" id="cart-continue">Continue <span aria-hidden="true">\u203a</span></button>' +
      '<button type="button" class="btn secondary-outline" id="cart-clear">Clear cart</button>' +
      "</div>" +
      "</div>";
    body.appendChild(drawer);

    var modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = "auth-modal";
    modal.hidden = true;
    modal.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">' +
      '<button type="button" class="modal-close" id="auth-close" aria-label="Close sign in">\u2715</button>' +
      '<p class="eyebrow">Namaste</p>' +
      '<h2 id="auth-title">Login / Register</h2>' +
      '<p class="modal-copy">Continue with your Google account to save your profile, book tables and keep your details ready for your next visit.</p>' +
      '<div id="google-button" class="google-button"></div>' +
      '<p class="auth-note" id="auth-note" role="alert" hidden></p>' +
      '<p class="auth-fineprint">We only receive your name, email address and profile picture from Google.</p>' +
      "</div>";
    body.appendChild(modal);

    var toast = document.createElement("div");
    toast.className = "toast";
    toast.id = "saffron-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    body.appendChild(toast);

    overlay.addEventListener("click", closeCart);
    drawer.querySelector("#cart-close").addEventListener("click", closeCart);
    drawer.querySelector("#cart-clear").addEventListener("click", function () {
      cart.clear();
      showToast("Cart cleared.");
    });

    drawer.querySelector("#cart-continue").addEventListener("click", function () {
      if (!cart.count()) return;
      closeCart();
      window.location.href = "checkout.html";
    });

    drawer.addEventListener("click", function (event) {
      var row = event.target.closest(".cart-item");
      if (!row) return;
      var id = row.getAttribute("data-id");
      var current = cart.items().filter(function (entry) {
        return entry.id === id;
      })[0];
      if (!current) return;
      if (event.target.closest("[data-cart-increase]")) cart.setQty(id, current.qty + 1);
      else if (event.target.closest("[data-cart-decrease]")) cart.setQty(id, current.qty - 1);
      else if (event.target.closest("[data-cart-remove]")) cart.remove(id);
    });

    modal.querySelector("#auth-close").addEventListener("click", closeAuthModal);
    modal.addEventListener("click", function (event) {
      if (event.target === modal) closeAuthModal();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      closeCart();
      closeAuthModal();
    });
  }

  /* ------------------------------------------------------------- header UI */

  function initHeader() {
    var hamburger = document.getElementById("hamburger");
    var primaryNav = document.getElementById("primary-nav");
    var cartTrigger = document.getElementById("cart-trigger");
    var authTrigger = document.getElementById("auth-trigger");
    var userMenu = document.getElementById("user-menu");
    var userChip = document.getElementById("user-chip");
    var userDropdown = document.getElementById("user-dropdown");
    var logoutBtn = document.getElementById("logout-btn");

    if (hamburger && primaryNav) {
      hamburger.addEventListener("click", function () {
        var expanded = hamburger.getAttribute("aria-expanded") === "true";
        hamburger.setAttribute("aria-expanded", String(!expanded));
        hamburger.classList.toggle("active");
        primaryNav.classList.toggle("open");
      });
    }

    if (cartTrigger) cartTrigger.addEventListener("click", openCart);
    if (authTrigger) authTrigger.addEventListener("click", openAuthModal);

    document.addEventListener("click", function (event) {
      var openAuth = event.target.closest("[data-open-auth]");
      if (openAuth) {
        event.preventDefault();
        openAuthModal();
        return;
      }
      var addButton = event.target.closest("[data-add-to-cart]");
      if (addButton) {
        cart.add({
          id: addButton.getAttribute("data-id"),
          name: addButton.getAttribute("data-name"),
          price: addButton.getAttribute("data-price"),
          image: addButton.getAttribute("data-image"),
        });
        var label = addButton.textContent;
        addButton.textContent = "Added \u2713";
        addButton.disabled = true;
        setTimeout(function () {
          addButton.textContent = label;
          addButton.disabled = false;
        }, 1200);
      }
    });

    if (userChip && userDropdown) {
      userChip.addEventListener("click", function () {
        var isOpen = !userDropdown.hidden;
        userDropdown.hidden = isOpen;
        userChip.setAttribute("aria-expanded", String(!isOpen));
      });
      document.addEventListener("click", function (event) {
        if (!userMenu || !userMenu.contains(event.target)) {
          userDropdown.hidden = true;
          userChip.setAttribute("aria-expanded", "false");
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        signOut();
        syncHeader();
      });
    }

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 900 && primaryNav && hamburger) {
        primaryNav.classList.remove("open");
        hamburger.classList.remove("active");
        hamburger.setAttribute("aria-expanded", "false");
      }
    });
  }

  function init() {
    buildChrome();
    initHeader();
    renderCart();
    syncHeader();

    document.addEventListener("saffron:authchange", syncHeader);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.Saffron = {
    config: CONFIG,
    formatPrice: formatPrice,
    cart: cart,
    auth: {
      getUser: getUser,
      saveProfile: saveProfile,
      signOut: signOut,
      open: openAuthModal,
      close: closeAuthModal,
      isConfigured: function () {
        return Boolean(CONFIG.googleClientId);
      },
    },
    reservations: {
      notice: RESERVATION_NOTICE,
      minMoment: minReservationMoment,
      dateValue: dateInputValue,
      timeValue: timeInputValue,
      errors: reservationErrors,
      save: saveReservation,
      listForCurrentUser: reservationsForCurrentUser,
    },
    checkout: {
      summary: checkoutSummary,
      savingsRate: SAVINGS_RATE,
    },
    orders: {
      all: listOrders,
      listForCurrentUser: ordersForCurrentUser,
      place: placeOrder,
    },
    escapeHtml: escapeHtml,
    ui: {
      toast: showToast,
      openCart: openCart,
      closeCart: closeCart,
    },
  };
})();
