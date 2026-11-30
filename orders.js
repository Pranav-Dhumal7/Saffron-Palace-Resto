/* Saffron Palace — My Orders: order history for the signed-in account. */
(function () {
  "use strict";

  var list = document.getElementById("orders-list");
  var emptyState = document.getElementById("orders-empty");
  var signedOut = document.getElementById("orders-signed-out");

  if (!list || !emptyState || !signedOut) return;

  var esc = window.Saffron.escapeHtml;
  var fmt = window.Saffron.formatPrice;
  var dateFormatter = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  function orderMarkup(order) {
    var items = Array.isArray(order.items) ? order.items : [];
    var count = items.reduce(function (sum, item) {
      return sum + (Number(item.qty) || 0);
    }, 0);

    return (
      '<article class="card order-card">' +
      '<div class="order-head">' +
      "<div>" +
      '<p class="order-number">#' + esc(order.id) +
      '<span class="order-status">' + esc(order.status || "Confirmed") + "</span></p>" +
      '<p class="order-date">' + esc(dateFormatter.format(new Date(order.createdAt))) + "</p>" +
      "</div>" +
      '<strong class="order-total">' + fmt(order.grandTotal) + "</strong>" +
      "</div>" +
      '<ul class="order-items">' +
      items
        .map(function (item) {
          return (
            "<li><span>" + item.qty + " \u00d7 " + esc(item.name) + "</span>" +
            "<span>" + fmt(item.price * item.qty) + "</span></li>"
          );
        })
        .join("") +
      "</ul>" +
      '<div class="order-foot">' +
      "<span>" + count + " item" + (count === 1 ? "" : "s") +
      " \u00b7 ready in " + order.etaMinutes + " minutes</span>" +
      (order.savings > 0
        ? '<span class="order-saved">Saved ' + fmt(order.savings) + "</span>"
        : "") +
      "</div>" +
      "</article>"
    );
  }

  function render() {
    var user = window.Saffron.auth.getUser();
    var orders = user ? window.Saffron.orders.listForCurrentUser().slice().reverse() : [];

    signedOut.hidden = Boolean(user);
    emptyState.hidden = !user || orders.length > 0;
    list.innerHTML = orders.map(orderMarkup).join("");
  }

  document.addEventListener("saffron:authchange", render);
  render();
})();
