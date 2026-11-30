/* Saffron Palace — checkout: review the cart, see the bill and confirm the order. */
(function () {
  "use strict";

  var main = document.getElementById("checkout-main");
  var emptyState = document.getElementById("checkout-empty");
  var successPanel = document.getElementById("checkout-success");
  var itemsList = document.getElementById("checkout-items");
  var billRows = document.getElementById("bill-rows");
  var payBar = document.getElementById("pay-bar");
  var payTotal = document.getElementById("pay-total");
  var note = document.getElementById("checkout-note");
  var confirmButton = document.getElementById("confirm-order");

  if (!main || !successPanel) return;

  var esc = window.Saffron.escapeHtml;
  var fmt = window.Saffron.formatPrice;

  function itemsMarkup(items) {
    return items
      .map(function (item) {
        return (
          '<div class="checkout-item">' +
          (item.image
            ? '<img src="' + esc(item.image) + '" alt="' + esc(item.name) + '" width="64" height="64" loading="lazy" />'
            : "") +
          '<div class="checkout-item-info">' +
          "<h3>" + esc(item.name) + "</h3>" +
          "<p>" + item.qty + " \u00d7 " + fmt(item.price) + "</p>" +
          "</div>" +
          '<strong class="checkout-item-total">' + fmt(item.price * item.qty) + "</strong>" +
          "</div>"
        );
      })
      .join("");
  }

  function billMarkup(summary) {
    var rows =
      '<div class="bill-row"><span class="bill-label">Items total</span>' +
      '<span class="bill-value">' + fmt(summary.itemsTotal) + "</span></div>";

    if (summary.savings > 0) {
      rows +=
        '<div class="bill-row bill-row--saved"><span class="bill-label">You saved</span>' +
        '<span class="bill-value">\u2212' + fmt(summary.savings) + "</span></div>";
    }

    rows +=
      '<div class="bill-row bill-row--grand"><span class="bill-label">Grand total</span>' +
      '<span class="bill-value">' + fmt(summary.grandTotal) + "</span></div>";

    return rows;
  }

  function renderNote() {
    if (!note) return;
    var user = window.Saffron.auth.getUser();
    note.innerHTML = user
      ? "Ordering as <strong>" + esc(user.email) + "</strong>. This order will be saved under My Orders."
      : 'Sign in to confirm this order so it appears in My Orders. <button type="button" class="link-btn" data-open-auth>Login / Register</button>';
  }

  function render() {
    var items = window.Saffron.cart.items();
    var summary = window.Saffron.checkout.summary(items);

    if (!items.length) {
      main.hidden = true;
      emptyState.hidden = false;
      return;
    }

    main.hidden = false;
    emptyState.hidden = true;

    document.getElementById("eta-title").textContent = "Ready in " + summary.etaMinutes + " minutes";
    document.getElementById("eta-sub").textContent =
      "Shipment of " + summary.count + " item" + (summary.count === 1 ? "" : "s");

    itemsList.innerHTML = itemsMarkup(items);
    billRows.innerHTML = billMarkup(summary);
    payTotal.textContent = fmt(summary.grandTotal);
    payBar.hidden = false;
    renderNote();
  }

  function showSuccess(order) {
    var count = order.items.reduce(function (sum, item) {
      return sum + item.qty;
    }, 0);

    document.getElementById("success-name").textContent = order.name ? order.name.split(" ")[0] : "guest";
    document.getElementById("success-order-id").textContent = "#" + order.id;
    document.getElementById("success-eta").textContent = order.etaMinutes + " minutes";
    document.getElementById("success-items").textContent = count + " item" + (count === 1 ? "" : "s");
    document.getElementById("success-total").textContent = fmt(order.grandTotal);

    main.hidden = true;
    emptyState.hidden = true;
    successPanel.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (confirmButton) {
    confirmButton.addEventListener("click", function () {
      if (!window.Saffron.auth.getUser()) {
        window.Saffron.ui.toast("Please sign in to confirm your order.");
        window.Saffron.auth.open();
        return;
      }
      try {
        var order = window.Saffron.orders.place();
        window.Saffron.ui.toast("Order confirmed \u2713");
        showSuccess(order);
      } catch (error) {
        window.Saffron.ui.toast(
          error && error.message ? error.message : "Unable to confirm your order."
        );
      }
    });
  }

  document.addEventListener("saffron:authchange", function () {
    if (!successPanel.hidden) return;
    renderNote();
  });

  render();
})();
