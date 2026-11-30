/** Homepage live products – no demo fallback */
(function () {
  function money(n) {
    return window.SMProducts ? SMProducts.money(n) : "R" + n;
  }
  function discPct(s, o) {
    return window.SMProducts ? SMProducts.discPct(s, o) : 0;
  }
  function card(p) {
    var pct = discPct(p.price, p.originalPrice);
    var img = (p.images && p.images[0]) || "";
    var title = String(p.title || "").replace(/</g, "&lt;");
    return (
      '<a class="sm-card" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
        '<div class="sm-card-media">' +
          (pct ? '<span class="sm-disc">-' + pct + '%</span>' : '') +
          (img ? '<img src="' + img + '" alt="" loading="lazy">' : '<div class="placeholder">No image</div>') +
        '</div>' +
        '<div class="sm-card-body">' +
          '<div class="sm-card-title">' + title + '</div>' +
          '<div><span class="sm-price">' + money(p.price) + '</span>' +
          (pct ? '<span class="sm-price-old">' + money(p.originalPrice) + '</span>' : '') + '</div>' +
          '<div class="sm-meta">' + (p.sellerName || "") + (p.campus ? " · " + p.campus : "") + '</div>' +
        '</div></a>'
    );
  }

  function emptyHTML(title, body, ctaHref, ctaLabel) {
    return (
      '<div class="sm-empty-state">' +
        '<strong>' + title + '</strong>' +
        '<p>' + body + '</p>' +
        (ctaHref ? '<a class="sm-empty-cta" href="' + ctaHref + '">' + ctaLabel + '</a>' : '') +
      '</div>'
    );
  }

  async function run() {
    var rail = document.getElementById("rail-featured");
    var grid = document.getElementById("grid-latest");
    if (!rail && !grid) return;

    if (!window.SMProducts) {
      if (rail) rail.innerHTML = emptyHTML("Something went wrong", "Products module failed to load. Refresh the page.", null, null);
      return;
    }

    var featured = await SMProducts.fetchProducts({ featuredOnly: true, limit: 8, sort: "newest" });
    var latest = await SMProducts.fetchProducts({ limit: 8, sort: "newest" });

    if (featured.error || latest.error) {
      var err = featured.error || latest.error;
      var msg = emptyHTML(
        "Could not load listings",
        err,
        "marketplace.html",
        "Try marketplace"
      );
      if (rail) rail.innerHTML = msg;
      if (grid) grid.innerHTML = "";
      return;
    }

    var featList = featured.products.length ? featured.products : latest.products;
    if (rail) {
      rail.innerHTML = featList.length
        ? featList.map(card).join("")
        : emptyHTML(
            "No campus listings yet",
            "Be the first approved student seller to post a textbook, gadget or service.",
            "seller/apply.html",
            "Become a seller"
          );
    }
    if (grid) {
      grid.innerHTML = latest.products.length
        ? latest.products.map(card).join("")
        : emptyHTML(
            "Nothing live right now",
            "When sellers publish, items appear here. Check back soon or list your own.",
            "sell.html",
            "Sell an item"
          );
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
