/* Local Admin Dashboard Client (CSP 'self' safe, zero innerHTML untrusted interpolation) */

const STATUS_META = {
  PENDING: { label: "Menunggu Pembayaran", tone: "tone-amber" },
  PAID: { label: "Lunas (PAID)", tone: "tone-emerald" },
  PACKING: { label: "Sedang Dikemas", tone: "tone-orange" },
  SHIPPED: { label: "Dalam Pengiriman", tone: "tone-sky" },
  DELIVERED: { label: "Paket Tiba", tone: "tone-teal" },
  COMPLETED: { label: "Selesai", tone: "tone-emerald" },
  CANCELLED: { label: "Dibatalkan", tone: "tone-rose" },
  REFUNDED: { label: "Dana Dikembalikan", tone: "tone-gray" },
};

const TAB_TITLES = {
  dashboard: {
    title: "Sales & Tracking Dashboard",
    subtitle:
      "Monitor revenue, pelanggan terdaftar, produk terjual, dan tracking pesanan secara real-time.",
  },
  orders: {
    title: "Orders & Resi Tracking",
    subtitle:
      "Perbarui status pengemasan, input nomor resi, dan sinkronkan langsung ke akun pembeli.",
  },
  products: {
    title: "Produk & Stok Gudang",
    subtitle:
      "Data inventaris, harga aktif, sisa stok varian, dan jumlah barang terjual.",
  },
  customers: {
    title: "Direktori Pelanggan Terdaftar",
    subtitle:
      "Identitas pelanggan, verifikasi Gmail, asal kota/provinsi, serta total belanja.",
  },
};

const DONUT_COLORS = ["#F59E0B", "#FBBF24", "#111214", "#94A3B8", "#D1D5DB"];
const SVG_NS = "http://www.w3.org/2000/svg";

const state = {
  snapshot: null,
  activeTab: "dashboard",
  search: "",
  orderStatus: "ALL",
  chartMetric: "revenue",
  activeChartIndex: null,
  selectedOrder: null,
};

function formatRupiah(val) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val || 0);
}

function formatCompact(val) {
  if (val >= 1_000_000_000) return `Rp ${(val / 1_000_000_000).toFixed(1).replace(".", ",")}M`;
  if (val >= 1_000_000) return `Rp ${(val / 1_000_000).toFixed(1).replace(".", ",")}Jt`;
  if (val >= 1_000) return `Rp ${Math.round(val / 1_000)}Rb`;
  return `Rp ${val}`;
}

const PRESET_TEMPLATES = {
  PACKING: {
    title: "Pesanan Sedang Dikemas",
    description: "Pesanan Anda sedang dikemas rapi oleh tim gudang Kanza Collection Situbondo.",
  },
  SHIPPED: {
    title: "Paket Diserahkan ke Kurir",
    description: "Paket telah dikirim melalui kurir pilihan dan nomor resi sudah aktif.",
  },
  DELIVERED: {
    title: "Paket Telah Tiba",
    description: "Kurir melaporkan paket telah tiba di alamat tujuan.",
  },
  COMPLETED: {
    title: "Pesanan Selesai",
    description: "Terima kasih telah berbelanja di Kanza Collection.",
  },
};

function showToast(message, isError = false) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const item = el("div", `toast${isError ? " error" : ""}`, message);
  container.appendChild(item);
  setTimeout(() => {
    item.remove();
  }, 2800);
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`${label} disalin: ${text}`);
  } catch {
    showToast("Gagal menyalin ke clipboard.", true);
  }
}

function getInitials(name) {
  return String(name || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => (p[0] || "").toUpperCase())
    .join("") || "KZ";
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function createStatusBadge(status) {
  const meta = STATUS_META[status] || { label: status, tone: "tone-gray" };
  return el("span", `status-pill ${meta.tone}`, meta.label);
}

function buildSparkline(values, color) {
  const safe = values.length >= 2 ? values : [0, values[0] || 1, values[0] || 1];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const range = Math.max(max - min, 1);
  const w = 88;
  const h = 36;

  const pts = safe.map((v, i) => ({
    x: (i / (safe.length - 1)) * w,
    y: h - 4 - ((v - min) / range) * (h - 8),
  }));
  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

  const svg = svgEl("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h });
  svg.appendChild(
    svgEl("path", {
      d: `${d} L ${w} ${h} L 0 ${h} Z`,
      fill: color,
      "fill-opacity": "0.18",
    })
  );
  svg.appendChild(
    svgEl("path", {
      d,
      fill: "none",
      stroke: color,
      "stroke-width": "2.2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    })
  );
  return svg;
}

function renderKpis(snap) {
  const grid = document.getElementById("kpi-grid");
  clearNode(grid);

  const revSpark = snap.revenueSeries.slice(-7).map((d) => d.revenue);
  const ordSpark = snap.revenueSeries.slice(-7).map((d) => d.orders);

  const cards = [
    {
      featured: true,
      label: "Total Revenue",
      value: formatRupiah(snap.kpis.totalRevenue),
      sub: `${snap.kpis.revenueGrowthPct >= 0 ? "↑" : "↓"} ${Math.abs(snap.kpis.revenueGrowthPct)}% 30 hari`,
      spark: revSpark,
      color: "#F59E0B",
    },
    {
      featured: false,
      label: "Total Orders",
      value: snap.kpis.totalOrders.toLocaleString("id-ID"),
      sub: `${snap.kpis.paidOrdersCount} transaksi terbayar`,
      spark: ordSpark,
      color: "#EA580C",
    },
    {
      featured: false,
      label: "Total Customers",
      value: snap.kpis.totalCustomers.toLocaleString("id-ID"),
      sub: `+${snap.kpis.newCustomers30d} baru (30 hari)`,
      spark: [1, 2, 2, 3, snap.kpis.newCustomers30d || 2, snap.kpis.totalCustomers || 3],
      color: "#F59E0B",
    },
    {
      featured: false,
      label: "Produk Terjual",
      value: `${snap.kpis.totalUnitsSold} pcs`,
      sub: `Konversi bayar ${snap.kpis.conversionRate}%`,
      spark: ordSpark.map((n) => n * 2),
      color: "#D97706",
    },
  ];

  for (const c of cards) {
    const card = el("div", c.featured ? "kpi-card featured" : "kpi-card");
    const left = el("div");
    left.appendChild(el("p", "kpi-label", c.label));
    left.appendChild(el("p", "kpi-value", c.value));
    left.appendChild(el("p", "kpi-sub", c.sub));
    card.appendChild(left);
    card.appendChild(buildSparkline(c.spark, c.color));
    grid.appendChild(card);
  }
}

function renderRevenueChart(snap) {
  const wrap = document.getElementById("revenue-chart-wrap");
  clearNode(wrap);

  const series = snap.revenueSeries || [];
  const metric = state.chartMetric;
  const maxVal = Math.max(
    ...series.map((s) => (metric === "revenue" ? s.revenue : s.orders)),
    metric === "revenue" ? 100000 : 4
  );

  const svgW = 660;
  const svgH = 215;
  const padL = 56;
  const padR = 20;
  const padT = 28;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const coords = series.map((pt, idx) => {
    const val = metric === "revenue" ? pt.revenue : pt.orders;
    const x = series.length > 1 ? padL + (idx / (series.length - 1)) * plotW : padL + plotW / 2;
    const y = padT + plotH - (val / maxVal) * plotH;
    return { x, y, val, pt };
  });

  const lineD = coords.reduce((acc, p, idx, arr) => {
    if (idx === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const prev = arr[idx - 1];
    const midX = ((prev.x + p.x) / 2).toFixed(1);
    return `${acc} C ${midX} ${prev.y.toFixed(1)}, ${midX} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }, "");

  const svg = svgEl("svg", { viewBox: `0 0 ${svgW} ${svgH}`, style: "width:100%;height:220px;min-width:460px" });
  const defs = svgEl("defs");
  const grad = svgEl("linearGradient", { id: "areaGrad", x1: "0", y1: "0", x2: "0", y2: "1" });
  grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#F59E0B", "stop-opacity": "0.34" }));
  grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#F59E0B", "stop-opacity": "0.01" }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  for (const r of [0, 0.25, 0.5, 0.75, 1]) {
    const y = padT + plotH - r * plotH;
    svg.appendChild(
      svgEl("line", {
        x1: padL,
        y1: y,
        x2: svgW - padR,
        y2: y,
        stroke: "#E5E7EB",
        "stroke-dasharray": "3 4",
      })
    );
    const txt = svgEl("text", {
      x: padL - 8,
      y: y + 4,
      "text-anchor": "end",
      fill: "#9CA3AF",
      "font-size": "10",
    });
    txt.textContent =
      metric === "revenue"
        ? formatCompact(Math.round(maxVal * r)).replace("Rp ", "")
        : String(Math.round(maxVal * r));
    svg.appendChild(txt);
  }

  if (coords.length > 0) {
    svg.appendChild(
      svgEl("path", {
        d: `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`,
        fill: "url(#areaGrad)",
      })
    );
    svg.appendChild(
      svgEl("path", {
        d: lineD,
        fill: "none",
        stroke: "#F59E0B",
        "stroke-width": "2.6",
        "stroke-linecap": "round",
      })
    );
  }

  const activeIdx =
    state.activeChartIndex !== null
      ? Math.min(state.activeChartIndex, Math.max(0, coords.length - 1))
      : Math.max(0, coords.length - 1);
  const active = coords[activeIdx];
  if (active) {
    svg.appendChild(
      svgEl("line", {
        x1: active.x,
        y1: padT,
        x2: active.x,
        y2: padT + plotH,
        stroke: "#F59E0B",
        "stroke-dasharray": "2 3",
      })
    );
    svg.appendChild(
      svgEl("circle", {
        cx: active.x,
        cy: active.y,
        r: "5",
        fill: "#F59E0B",
        stroke: "#FFFFFF",
        "stroke-width": "2.4",
      })
    );

    const tx = Math.min(Math.max(active.x - 56, padL), svgW - 122);
    const ty = Math.max(active.y - 36, 2);
    const g = svgEl("g", { transform: `translate(${tx}, ${ty})` });
    g.appendChild(svgEl("rect", { width: "112", height: "26", rx: "8", fill: "#111214" }));
    const label = svgEl("text", {
      x: "56",
      y: "17",
      "text-anchor": "middle",
      fill: "#FFFFFF",
      "font-size": "10",
      "font-weight": "700",
    });
    label.textContent =
      metric === "revenue" ? formatRupiah(active.val) : `${active.val} Orders`;
    g.appendChild(label);
    svg.appendChild(g);
  }

  const colW = plotW / Math.max(coords.length, 1);
  coords.forEach((pt, idx) => {
    if (idx % 3 === 0 || idx === coords.length - 1) {
      const xl = svgEl("text", {
        x: pt.x,
        y: svgH - 6,
        "text-anchor": "middle",
        fill: "#9CA3AF",
        "font-size": "10",
      });
      xl.textContent = pt.pt.label;
      svg.appendChild(xl);
    }
    const hit = svgEl("rect", {
      x: pt.x - colW / 2,
      y: padT,
      width: colW,
      height: plotH,
      fill: "transparent",
      style: "cursor:pointer",
    });
    hit.addEventListener("mouseenter", () => {
      state.activeChartIndex = idx;
      renderRevenueChart(state.snapshot);
    });
    svg.appendChild(hit);
  });

  wrap.appendChild(svg);
}

function renderDonut(snap) {
  const wrap = document.getElementById("donut-wrap");
  clearNode(wrap);

  const radius = 48;
  const circ = 2 * Math.PI * radius;
  const items = (snap.categoryBreakdown || []).slice(0, 5);
  let cumPct = 0;

  const box = el("div");
  box.style.position = "relative";
  box.style.width = "136px";
  box.style.height = "136px";
  box.style.flexShrink = "0";

  const svg = svgEl("svg", {
    viewBox: "0 0 124 124",
    style: "width:100%;height:100%;transform:rotate(-90deg)",
  });
  svg.appendChild(
    svgEl("circle", { cx: "62", cy: "62", r: radius, fill: "none", stroke: "#F3F4F6", "stroke-width": "18" })
  );

  items.forEach((it, i) => {
    const dash = (it.percent / 100) * circ;
    const offset = -(cumPct / 100) * circ;
    cumPct += it.percent;
    svg.appendChild(
      svgEl("circle", {
        cx: "62",
        cy: "62",
        r: radius,
        fill: "none",
        stroke: DONUT_COLORS[i % DONUT_COLORS.length],
        "stroke-width": "18",
        "stroke-dasharray": `${dash} ${circ}`,
        "stroke-dashoffset": offset,
      })
    );
  });
  box.appendChild(svg);

  const center = el("div");
  center.style.position = "absolute";
  center.style.inset = "0";
  center.style.display = "flex";
  center.style.flexDirection = "column";
  center.style.alignItems = "center";
  center.style.justifyContent = "center";
  center.appendChild(el("span", "bold", formatCompact(snap.kpis.totalRevenue)));
  center.appendChild(el("span", "muted", "Total Sales"));
  box.appendChild(center);
  wrap.appendChild(box);

  const ul = el("ul", "legend-list");
  if (items.length === 0) {
    ul.appendChild(el("li", "muted", "Belum ada penjualan terbayar."));
  } else {
    items.forEach((it, i) => {
      const li = el("li", "legend-item");
      const left = el("span");
      const dot = el("span", "legend-dot");
      dot.style.background = DONUT_COLORS[i % DONUT_COLORS.length];
      left.appendChild(dot);
      left.appendChild(document.createTextNode(it.categoryName));
      li.appendChild(left);
      li.appendChild(el("span", "bold", `${it.percent}%`));
      ul.appendChild(li);
    });
  }
  wrap.appendChild(ul);
}

function renderTopProducts(snap) {
  const wrap = document.getElementById("top-products-wrap");
  clearNode(wrap);
  const tbl = el("table");
  const thead = el("thead");
  const hrow = el("tr");
  ["Produk", "Terjual", "Revenue"].forEach((h) => hrow.appendChild(el("th", "", h)));
  thead.appendChild(hrow);
  tbl.appendChild(thead);

  const tbody = el("tbody");
  if (!snap.topProducts.length) {
    const tr = el("tr");
    const td = el("td", "muted", "Belum ada produk terjual.");
    td.colSpan = 3;
    tr.appendChild(td);
    tbody.appendChild(tr);
  } else {
    for (const p of snap.topProducts) {
      const tr = el("tr");
      const td1 = el("td");
      const cell = el("div", "prod-cell");
      const img = el("img", "thumb");
      img.src = p.imageUrl;
      img.alt = p.name;
      cell.appendChild(img);
      const info = el("div");
      info.appendChild(el("div", "bold", p.name));
      info.appendChild(el("div", "muted", `${p.categoryName} • Stok ${p.totalStock}`));
      cell.appendChild(info);
      td1.appendChild(cell);
      tr.appendChild(td1);
      tr.appendChild(el("td", "bold", `${p.unitsSold} pcs`));
      tr.appendChild(el("td", "bold", formatRupiah(p.revenue)));
      tbody.appendChild(tr);
    }
  }
  tbl.appendChild(tbody);
  wrap.appendChild(tbl);
}

function renderRecentOrders(snap) {
  const wrap = document.getElementById("recent-orders-wrap");
  clearNode(wrap);
  if (!snap.orders.length) {
    wrap.appendChild(el("p", "muted", "Belum ada pesanan masuk."));
    return;
  }
  for (const order of snap.orders.slice(0, 5)) {
    const btn = el("button", "recent-row");
    btn.type = "button";
    btn.addEventListener("click", () => openTrackingModal(order));

    const left = el("div", "prod-cell");
    left.appendChild(el("div", "cust-badge", getInitials(order.customerName)));
    const meta = el("div");
    meta.appendChild(el("div", "bold", order.customerName));
    meta.appendChild(el("div", "muted mono", `#${order.orderNumber}`));
    left.appendChild(meta);

    const right = el("div");
    right.style.textAlign = "right";
    right.appendChild(el("div", "bold", formatRupiah(order.totalAmount)));
    right.appendChild(createStatusBadge(order.status));

    btn.appendChild(left);
    btn.appendChild(right);
    wrap.appendChild(btn);
  }
}

function renderLocations(snap) {
  const wrap = document.getElementById("locations-wrap");
  clearNode(wrap);
  if (!snap.locationBreakdown.length) {
    wrap.appendChild(el("p", "muted", "Belum ada data wilayah."));
    return;
  }
  const maxCust = Math.max(...snap.locationBreakdown.map((l) => l.customers), 1);
  for (const loc of snap.locationBreakdown) {
    const row = el("div");
    const top = el("div", "legend-item");
    top.appendChild(el("span", "bold", loc.province));
    top.appendChild(el("span", "muted", `${loc.customers} plg • ${loc.orders} ord`));
    const track = el("div", "loc-bar-track");
    const fill = el("div", "loc-bar-fill");
    fill.style.width = `${Math.max(12, Math.round((loc.customers / maxCust) * 100))}%`;
    track.appendChild(fill);
    row.appendChild(top);
    row.appendChild(track);
    wrap.appendChild(row);
  }
}

function renderOrdersTable(snap) {
  const filters = document.getElementById("order-status-filters");
  clearNode(filters);
  ["ALL", "PENDING", "PAID", "PACKING", "SHIPPED", "DELIVERED", "COMPLETED", "CANCELLED"].forEach(
    (statusKey) => {
      const btn = el(
        "button",
        `filter-btn${state.orderStatus === statusKey ? " active" : ""}`,
        statusKey
      );
      btn.type = "button";
      btn.addEventListener("click", () => {
        state.orderStatus = statusKey;
        renderOrdersTable(state.snapshot);
      });
      filters.appendChild(btn);
    }
  );

  const q = state.search.trim().toLowerCase();
  const list = snap.orders.filter((o) => {
    if (state.orderStatus !== "ALL" && o.status !== state.orderStatus) return false;
    if (!q) return true;
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q) ||
      (o.trackingNumber || "").toLowerCase().includes(q) ||
      o.city.toLowerCase().includes(q) ||
      o.items.some((i) => i.productName.toLowerCase().includes(q))
    );
  });

  const wrap = document.getElementById("orders-table-wrap");
  clearNode(wrap);
  const tbl = el("table");
  const thead = el("thead");
  const hr = el("tr");
  ["Order", "Pelanggan", "Barang", "Kurir & Resi", "Total", "Status", "Aksi"].forEach((h) =>
    hr.appendChild(el("th", "", h))
  );
  thead.appendChild(hr);
  tbl.appendChild(thead);

  const tbody = el("tbody");
  if (!list.length) {
    const tr = el("tr");
    const td = el("td", "muted", "Tidak ada pesanan yang cocok.");
    td.colSpan = 7;
    tr.appendChild(td);
    tbody.appendChild(tr);
  } else {
    for (const o of list) {
      const tr = el("tr");
      const td1 = el("td");
      const codeRow = el("div", "order-code-row");
      codeRow.appendChild(el("div", "mono bold", o.orderNumber));
      const copyOrdBtn = el("button", "btn-copy", "Salin");
      copyOrdBtn.type = "button";
      copyOrdBtn.addEventListener("click", () => copyText(o.orderNumber, "No. Order"));
      codeRow.appendChild(copyOrdBtn);
      td1.appendChild(codeRow);
      td1.appendChild(el("div", "muted", new Date(o.createdAtIso).toLocaleDateString("id-ID")));
      tr.appendChild(td1);

      const td2 = el("td");
      td2.appendChild(el("div", "bold", o.customerName));
      td2.appendChild(el("div", "muted", `${o.city}, ${o.province}`));
      tr.appendChild(td2);

      const td3 = el("td");
      o.items.forEach((it) => {
        td3.appendChild(el("div", "", `• ${it.productName} (${it.variant}) ×${it.quantity}`));
      });
      tr.appendChild(td3);

      const td4 = el("td");
      td4.appendChild(el("div", "bold", o.courierCode.toUpperCase()));
      td4.appendChild(el("div", "mono muted", o.trackingNumber || "Belum ada resi"));
      tr.appendChild(td4);

      tr.appendChild(el("td", "bold", formatRupiah(o.totalAmount)));
      const td6 = el("td");
      td6.appendChild(createStatusBadge(o.status));
      tr.appendChild(td6);

      const td7 = el("td");
      const btn = el("button", "btn-track", "Update Tracking");
      btn.type = "button";
      btn.addEventListener("click", () => openTrackingModal(o));
      td7.appendChild(btn);
      tr.appendChild(td7);
      tbody.appendChild(tr);
    }
  }
  tbl.appendChild(tbody);
  wrap.appendChild(tbl);
}

function renderProductsTable(snap) {
  const q = state.search.trim().toLowerCase();
  const list = snap.inventory.filter(
    (p) =>
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.productCode.toLowerCase().includes(q) ||
      p.categoryName.toLowerCase().includes(q)
  );

  const wrap = document.getElementById("products-table-wrap");
  clearNode(wrap);
  const tbl = el("table");
  const thead = el("thead");
  const hr = el("tr");
  ["Produk", "Kode & Brand", "Kategori", "Harga Efektif", "Stok", "Terjual", "Status"].forEach(
    (h) => hr.appendChild(el("th", "", h))
  );
  thead.appendChild(hr);
  tbl.appendChild(thead);

  const tbody = el("tbody");
  for (const p of list) {
    const tr = el("tr");
    const td1 = el("td");
    const cell = el("div", "prod-cell");
    const img = el("img", "thumb");
    img.src = p.imageUrl;
    img.alt = p.name;
    cell.appendChild(img);
    cell.appendChild(el("span", "bold", p.name));
    td1.appendChild(cell);
    tr.appendChild(td1);

    const td2 = el("td");
    td2.appendChild(el("div", "mono bold", p.productCode));
    td2.appendChild(el("div", "muted", p.brandName));
    tr.appendChild(td2);

    tr.appendChild(el("td", "", p.categoryName));
    tr.appendChild(el("td", "bold", formatRupiah(p.effectivePrice)));
    const td5 = el("td");
    td5.appendChild(
      el(
        "span",
        `status-pill ${p.totalStock <= 5 ? "tone-rose" : "tone-emerald"}`,
        `${p.totalStock} pcs`
      )
    );
    tr.appendChild(td5);
    tr.appendChild(el("td", "bold", `${p.unitsSold} pcs`));
    const td7 = el("td");
    td7.appendChild(el("span", "status-pill tone-gray", p.status));
    tr.appendChild(td7);
    tbody.appendChild(tr);
  }
  tbl.appendChild(tbody);
  wrap.appendChild(tbl);
}

function renderCustomersTable(snap) {
  const q = state.search.trim().toLowerCase();
  const list = snap.customers.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.province.toLowerCase().includes(q)
  );

  const wrap = document.getElementById("customers-table-wrap");
  clearNode(wrap);
  const tbl = el("table");
  const thead = el("thead");
  const hr = el("tr");
  ["Pelanggan", "Gmail & No HP", "Wilayah", "Order", "Total Belanja", "Status"].forEach((h) =>
    hr.appendChild(el("th", "", h))
  );
  thead.appendChild(hr);
  tbl.appendChild(thead);

  const tbody = el("tbody");
  for (const c of list) {
    const tr = el("tr");
    const td1 = el("td");
    const cell = el("div", "prod-cell");
    cell.appendChild(el("div", "cust-badge", getInitials(c.name)));
    const info = el("div");
    info.appendChild(el("div", "bold", c.name));
    info.appendChild(
      el("div", "muted", `Gabung ${new Date(c.createdAtIso).toLocaleDateString("id-ID")}`)
    );
    cell.appendChild(info);
    td1.appendChild(cell);
    tr.appendChild(td1);

    const td2 = el("td");
    td2.appendChild(el("div", "", c.email));
    td2.appendChild(el("div", "muted", c.phone || "-"));
    tr.appendChild(td2);

    tr.appendChild(el("td", "", `${c.city}, ${c.province}`));
    tr.appendChild(el("td", "bold", c.totalOrders));
    tr.appendChild(el("td", "bold", formatRupiah(c.totalSpent)));
    const td6 = el("td");
    td6.appendChild(
      el(
        "span",
        `status-pill ${c.verified ? "tone-emerald" : "tone-amber"}`,
        c.verified ? "Terverifikasi" : "Belum Aktivasi"
      )
    );
    tr.appendChild(td6);
    tbody.appendChild(tr);
  }
  tbl.appendChild(tbody);
  wrap.appendChild(tbl);
}

function renderAll() {
  const snap = state.snapshot;
  if (!snap) return;

  document.getElementById("badge-orders").textContent = snap.orders.length;
  document.getElementById("badge-products").textContent = snap.inventory.length;
  document.getElementById("badge-customers").textContent = snap.customers.length;

  const pendingAction = snap.orders.filter(
    (o) => o.status === "PAID" || o.status === "PACKING"
  ).length;
  document.getElementById("sidebar-pending-text").textContent =
    pendingAction > 0
      ? `${pendingAction} pesanan perlu dikemas/dikirim.`
      : "Semua pesanan terbayar sudah diproses.";
  const bell = document.getElementById("bell-count");
  bell.textContent = pendingAction;
  bell.classList.toggle("hidden", pendingAction === 0);

  renderKpis(snap);
  renderRevenueChart(snap);
  renderDonut(snap);
  renderTopProducts(snap);
  renderRecentOrders(snap);
  renderLocations(snap);
  renderOrdersTable(snap);
  renderProductsTable(snap);
  renderCustomersTable(snap);
}

function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  document.querySelectorAll(".tab-view").forEach((view) => {
    view.classList.toggle("hidden", view.id !== `view-${tab}`);
  });
  document.getElementById("page-title").textContent = TAB_TITLES[tab].title;
  document.getElementById("page-subtitle").textContent = TAB_TITLES[tab].subtitle;
  document.getElementById("sidebar").classList.remove("open");
}

function openTrackingModal(order) {
  state.selectedOrder = order;
  document.getElementById("modal-order-title").textContent = `Kelola Tracking • ${order.orderNumber}`;
  document.getElementById("modal-order-sub").textContent =
    `${order.customerName} (${order.customerPhone})`;

  const summary = document.getElementById("modal-order-summary");
  clearNode(summary);
  summary.appendChild(
    el("div", "bold", `${order.shippingAddress}, ${order.city}, ${order.province}`)
  );
  summary.appendChild(
    el(
      "div",
      "muted",
      `Total: ${formatRupiah(order.totalAmount)} • Kurir: ${order.courierCode.toUpperCase()}`
    )
  );
  order.items.forEach((it) => {
    summary.appendChild(
      el("div", "", `• ${it.productName} (${it.variant}) × ${it.quantity}`)
    );
  });

  document.getElementById("input-status").value = order.status;
  document.getElementById("input-resi").value = order.trackingNumber || "";
  document.getElementById("input-location").value = "Kab. Situbondo";
  document.getElementById("input-title").value = "";
  document.getElementById("input-description").value = "";
  document.getElementById("modal-error").classList.add("hidden");
  document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.preset === order.status);
  });

  const list = document.getElementById("modal-timeline-list");
  clearNode(list);
  const events = [...(order.trackingEvents || [])].reverse();
  if (!events.length) {
    list.appendChild(el("li", "muted", "Belum ada riwayat tracking."));
  } else {
    events.forEach((ev) => {
      const li = el("li");
      li.appendChild(
        el(
          "div",
          "bold",
          `${ev.title} (${new Date(ev.createdAtIso).toLocaleString("id-ID")})`
        )
      );
      li.appendChild(el("div", "muted", `${ev.description} • ${ev.location || "-"}`));
      list.appendChild(li);
    });
  }

  document.getElementById("tracking-modal").classList.remove("hidden");
}

function closeTrackingModal() {
  state.selectedOrder = null;
  document.getElementById("tracking-modal").classList.add("hidden");
}

function exportCsv() {
  if (!state.snapshot) return;
  const esc = (v) => {
    const s = String(v ?? "");
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const headers = [
    "Order Number",
    "Tanggal",
    "Pelanggan",
    "Email",
    "No HP",
    "Kota",
    "Provinsi",
    "Kurir",
    "No Resi",
    "Status",
    "Item",
    "Total (IDR)",
  ];
  const rows = state.snapshot.orders.map((o) => [
    o.orderNumber,
    new Date(o.createdAtIso).toLocaleString("id-ID"),
    o.customerName,
    o.customerEmail,
    o.customerPhone,
    o.city,
    o.province,
    o.courierCode.toUpperCase(),
    o.trackingNumber || "-",
    o.status,
    o.items.map((i) => `${i.productName} (${i.variant}) x${i.quantity}`).join("; "),
    o.totalAmount,
  ]);
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `kanza-report-lokal-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Laporan CSV berhasil diekspor.");
}

async function fetchOverview(showFeedback = false) {
  const errBanner = document.getElementById("banner-error");
  errBanner.classList.add("hidden");
  try {
    const res = await fetch("/api/overview", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal memuat data database.");
    state.snapshot = data.snapshot;
    renderAll();
    const syncEl = document.getElementById("last-sync-pill");
    if (syncEl) {
      syncEl.textContent = `Sync: ${new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })}`;
    }
    if (showFeedback) {
      showToast("Data PostgreSQL berhasil disinkronkan.");
    }
  } catch (err) {
    errBanner.textContent = err instanceof Error ? err.message : "Gagal memuat data.";
    errBanner.classList.remove("hidden");
    if (showFeedback) showToast("Gagal menyinkronkan database.", true);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.jump));
  });
  document.getElementById("btn-bell").addEventListener("click", () => switchTab("orders"));
  document.getElementById("btn-refresh").addEventListener("click", () => fetchOverview(true));
  document.getElementById("btn-sidebar-sync").addEventListener("click", () => fetchOverview(true));
  document.getElementById("btn-export").addEventListener("click", exportCsv);

  document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const preset = chip.dataset.preset;
      const tpl = PRESET_TEMPLATES[preset];
      if (!tpl) return;
      document.getElementById("input-status").value = preset;
      document.getElementById("input-title").value = tpl.title;
      document.getElementById("input-description").value = tpl.description;
      document.querySelectorAll(".preset-chip").forEach((c) => {
        c.classList.toggle("active", c === chip);
      });
    });
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      document.getElementById("global-search").focus();
    } else if (e.key === "Escape" && state.selectedOrder) {
      closeTrackingModal();
    }
  });
  document.getElementById("btn-mobile-menu").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  document.getElementById("global-search").addEventListener("input", (e) => {
    state.search = e.target.value;
    if (state.snapshot) {
      renderOrdersTable(state.snapshot);
      renderProductsTable(state.snapshot);
      renderCustomersTable(state.snapshot);
    }
  });

  document.getElementById("metric-revenue").addEventListener("click", () => {
    state.chartMetric = "revenue";
    document.getElementById("metric-revenue").classList.add("active");
    document.getElementById("metric-orders").classList.remove("active");
    if (state.snapshot) renderRevenueChart(state.snapshot);
  });
  document.getElementById("metric-orders").addEventListener("click", () => {
    state.chartMetric = "orders";
    document.getElementById("metric-orders").classList.add("active");
    document.getElementById("metric-revenue").classList.remove("active");
    if (state.snapshot) renderRevenueChart(state.snapshot);
  });

  document.getElementById("btn-close-modal").addEventListener("click", closeTrackingModal);
  document.getElementById("btn-cancel-modal").addEventListener("click", closeTrackingModal);

  document.getElementById("tracking-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.selectedOrder) return;
    const errEl = document.getElementById("modal-error");
    const saveBtn = document.getElementById("btn-save-tracking");
    errEl.classList.add("hidden");
    saveBtn.disabled = true;
    saveBtn.textContent = "Menyimpan...";

    try {
      const payload = {
        status: document.getElementById("input-status").value,
        trackingNumber: document.getElementById("input-resi").value.trim() || undefined,
        location: document.getElementById("input-location").value.trim() || undefined,
        title: document.getElementById("input-title").value.trim() || undefined,
        description: document.getElementById("input-description").value.trim() || undefined,
      };
      const res = await fetch(
        `/api/orders/${encodeURIComponent(state.selectedOrder.orderNumber)}/tracking`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan tracking.");
      closeTrackingModal();
      showToast("Status tracking diperbarui & tersinkron ke akun pembeli.");
      await fetchOverview(false);
    } catch (err) {
      errEl.textContent = err instanceof Error ? err.message : "Gagal menyimpan.";
      errEl.classList.remove("hidden");
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Simpan & Sinkronkan ke Akun Pembeli";
    }
  });

  fetchOverview();
});
