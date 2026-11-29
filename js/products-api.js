/**
 * Live products from Supabase (no demo fallback on live shop)
 */
(function (w) {
  function client() {
    return (w.getSmClient && w.getSmClient()) || (w.smGetClient && w.smGetClient()) || null;
  }

  function money(n) {
    n = Number(n);
    if (!isFinite(n)) n = 0;
    return "R" + n.toLocaleString("en-ZA");
  }

  function discPct(sell, orig) {
    sell = Number(sell) || 0;
    orig = Number(orig) || 0;
    if (!orig || orig <= sell) return 0;
    var p = Math.round((1 - sell / orig) * 100);
    return p >= 5 && p <= 70 ? p : 0;
  }

  function mapRow(p) {
    var seller = p.profiles || p.seller || {};
    var imgs = p.product_images || [];
    if (!Array.isArray(imgs)) imgs = [];
    imgs = imgs.slice().sort(function (a, b) {
      return (a.sort_order || 0) - (b.sort_order || 0);
    });
    var urls = imgs.map(function (i) { return i.url; }).filter(Boolean);
    return {
      id: p.id,
      title: p.name || p.title || "Product",
      description: p.description || "",
      price: Number(p.selling_price),
      originalPrice: p.original_price != null ? Number(p.original_price) : null,
      condition: p.condition || "",
      campus: p.location || seller.campus || "",
      sellerName: seller.full_name || "Student seller",
      whatsapp: seller.whatsapp || "",
      sellerId: p.seller_id,
      status: p.status,
      stockStatus: p.stock_status || "",
      prepDays: p.prep_days,
      deliveryDays: p.delivery_days,
      collection: p.collection_available,
      delivery: p.delivery_available,
      isFeatured: !!p.is_featured,
      images: urls,
      createdAt: p.created_at
    };
  }

  /**
   * @param {object} opts
   *  - search, category (slug unused if no join), condition, minPrice, maxPrice
   *  - sort: newest | price_asc | price_desc
   *  - limit, featuredOnly
   */
  async function fetchProducts(opts) {
    opts = opts || {};
    var c = client();
    if (!c) {
      return { error: "Supabase is not connected.", products: [] };
    }
    try {
      var q = c
        .from("products")
        .select("*, profiles:seller_id(full_name, whatsapp, campus), product_images(url, sort_order)")
        .eq("status", "active");

      if (opts.featuredOnly) q = q.eq("is_featured", true);
      if (opts.condition) q = q.eq("condition", opts.condition);
      if (opts.minPrice != null && opts.minPrice !== "") q = q.gte("selling_price", Number(opts.minPrice));
      if (opts.maxPrice != null && opts.maxPrice !== "") q = q.lte("selling_price", Number(opts.maxPrice));
      if (opts.search) {
        var s = String(opts.search).replace(/%/g, "").trim();
        if (s) q = q.or("name.ilike.%" + s + "%,description.ilike.%" + s + "%");
      }
      if (opts.location) q = q.ilike("location", "%" + opts.location + "%");

      if (opts.sort === "price_asc") q = q.order("selling_price", { ascending: true });
      else if (opts.sort === "price_desc") q = q.order("selling_price", { ascending: false });
      else q = q.order("created_at", { ascending: false });

      if (opts.limit) q = q.limit(opts.limit);

      var res = await q;
      if (res.error) {
        return { error: res.error.message, products: [] };
      }
      return { error: null, products: (res.data || []).map(mapRow) };
    } catch (e) {
      return { error: (e && e.message) || "Failed to load products", products: [] };
    }
  }

  async function fetchProductById(id) {
    var c = client();
    if (!c) return { error: "Supabase is not connected.", product: null };
    if (!id) return { error: "Missing product id", product: null };
    try {
      var res = await c
        .from("products")
        .select("*, profiles:seller_id(full_name, whatsapp, campus, email), product_images(url, sort_order)")
        .eq("id", id)
        .maybeSingle();
      if (res.error) return { error: res.error.message, product: null };
      if (!res.data) return { error: null, product: null };
      if (res.data.status !== "active") {
        var uid = null;
        try {
          var u = await c.auth.getUser();
          uid = u.data && u.data.user && u.data.user.id;
        } catch (e) {}
        if (uid !== res.data.seller_id) {
          return { error: null, product: null };
        }
      }
      return { error: null, product: mapRow(res.data) };
    } catch (e) {
      return { error: (e && e.message) || "Failed to load product", product: null };
    }
  }

  w.SMProducts = {
    fetchProducts: fetchProducts,
    fetchProductById: fetchProductById,
    money: money,
    discPct: discPct,
    mapRow: mapRow
  };
})(window);
