"use strict";
(() => {
  // src/ui.ts
  function escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function el(selector) {
    const e = document.querySelector(selector);
    if (!e) throw Error("Elemen tidak ditemukan: " + selector);
    return e;
  }
  async function api(url, data) {
    const r = await fetch(url, { method: data === void 0 ? "GET" : "POST", headers: data === void 0 ? {} : { "Content-Type": "application/json" }, body: data === void 0 ? void 0 : JSON.stringify(data) });
    const b = await r.json();
    if (!r.ok) throw Error(b.error || "Koneksi gagal");
    return b;
  }
  function toast(message) {
    const t = el("#toast");
    t.textContent = message;
    t.classList.add("visible");
    setTimeout(() => t.classList.remove("visible"), 4500);
  }
  function bind(selector, handler) {
    document.querySelectorAll(selector).forEach((e) => e.addEventListener("click", async (event) => {
      try {
        await handler(event);
      } catch (error) {
        toast(error.message);
      }
    }));
  }
  var dialogSequence = 0;
  function showDialog(html) {
    const dialog = el("#dialog");
    if (dialog.open) dialog.close();
    (document.fullscreenElement || document.body).append(dialog);
    const content = el("#dialogContent");
    content.innerHTML = html;
    const title = content.querySelector("h1,h2");
    if (title) {
      title.id ||= "dialog-title-" + ++dialogSequence;
      dialog.setAttribute("aria-labelledby", title.id);
      dialog.removeAttribute("aria-label");
    } else {
      dialog.removeAttribute("aria-labelledby");
      dialog.setAttribute("aria-label", "Informasi permainan");
    }
    dialog.showModal();
  }
  function initDialog() {
    bind("#dialog .close", () => el("#dialog").close());
    el("#dialog").addEventListener("click", (e) => {
      if (e.target === e.currentTarget) el("#dialog").close();
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape") return;
      const dialog = el("#dialog");
      if (dialog.open) dialog.close();
    });
  }

  // src/admin-reservations.ts
  function bindReservationRelease(root2, snapshot, releases, refresh) {
    const count = (snapshot?.sessions.length || 0) + (snapshot?.tickets.length || 0), last = releases.at(-1);
    const section = document.createElement("div");
    section.className = "inventory-release";
    section.innerHTML = `<button class="subtle" id="releaseReservations" ${count ? "" : "disabled"}>Lepaskan reservasi (${count})</button><p class="small">Mengembalikan stok dari sesi aktif dan tiket yang masih menunggu. Riwayat tetap tersimpan.${last ? `<br>Pelepasan terakhir: ${escape(new Date(last.created).toLocaleString("id-ID"))} \xB7 ${last.sessionIds.length + last.ticketIds.length} reservasi \xB7 ${escape(last.reason)}` : ""}</p>`;
    root2.querySelector(".inventory-sync")?.after(section);
    section.querySelector("button")?.addEventListener("click", () => {
      if (!snapshot || !count) return;
      const requestId = crypto.randomUUID(), sessionIds = snapshot.sessions.map((s) => s.id), ticketIds = snapshot.tickets.map((t) => t.id);
      showDialog(`<h2>Kembalikan ${count} reservasi?</h2><p>${sessionIds.length} sesi aktif dan ${ticketIds.length} tiket menunggu akan dibatalkan. Hadiah yang sudah ditukar tetap tercatat.</p>${ticketIds.length ? `<ul>${snapshot.tickets.map((t) => `<li>${escape(t.code)} \xB7 ${escape(t.itemName)}</li>`).join("")}</ul>` : ""}<label>Alasan pelepasan<input id="releaseReason" maxlength="500" value="Reset reservasi sebelum booth dimulai" required></label><p class="small">Permainan yang tercantum akan dihentikan. Reservasi baru sesudah daftar ini dimuat tetap berlaku.</p><button class="primary" id="confirmRelease">Batalkan daftar ini & kembalikan stok</button><p role="alert" id="releaseError"></p>`);
      const confirm = document.querySelector("#confirmRelease");
      confirm.addEventListener("click", async () => {
        const reason = document.querySelector("#releaseReason").value.trim();
        if (!reason) {
          document.querySelector("#releaseError").textContent = "Isi alasan pelepasan.";
          return;
        }
        confirm.disabled = true;
        try {
          await api("/api/admin/release-reservations", { requestId, reason, sessionIds, ticketIds });
          document.querySelector("#dialog").close();
          await refresh();
          toast(`${count} reservasi dilepas. Stok dan audit diperbarui.`);
        } catch (err) {
          document.querySelector("#releaseError").textContent = err.message;
          confirm.disabled = false;
        }
      });
    });
  }

  // src/inventory-dashboard.ts
  function filterInventory(rows, filter) {
    const query = filter.search.trim().toLocaleLowerCase("id-ID");
    return rows.filter((row) => (filter.kind === "all" || row.kind === filter.kind) && (!filter.lowOnly || row.available <= Math.max(5, Math.ceil(row.allocated * 0.2))) && (!query || (row.id + " " + row.name).toLocaleLowerCase("id-ID").includes(query)));
  }
  var n = (value) => value.toLocaleString("id-ID");
  function dashboardMarkup(inventory, sync, filter = { search: "", kind: "all", lowOnly: false }) {
    if (!inventory) return '<section class="inventory-dashboard"><h2>Pelacakan persediaan</h2><p role="status">Ringkasan persediaan belum tersedia. Muat ulang setelah server tersambung.</p><button id="inventoryRefresh" class="subtle">Muat ulang</button></section>';
    const { totals } = inventory, rows = filterInventory(inventory.rows, filter);
    const metrics = [["Total alokasi", totals.allocated, "Produk + kuota momen unik"], ["Sisa tersedia", totals.available, "Dapat diberikan sekarang"], ["Ditahan", totals.reserved, "Tiket menunggu + sesi aktif"], ["Sudah ditukar", totals.redeemed, "Hadiah yang sudah diberikan"], ["Selisih", totals.adjustment, "Sisa yang belum terpetakan"]];
    return `<section class="inventory-dashboard" aria-label="Dashboard persediaan"><div class="inventory-heading"><div><p class="eyebrow">STOK & BARANG</p><h2>Satu persediaan, satu catatan</h2><p>Delapan produk, satu kuota normal gabungan, dan tiga momen spesial. Batas host tidak dijumlahkan.</p></div><div><a class="subtle" href="/api/admin/history.xlsx">Unduh Excel</a> <button id="inventoryRefresh" class="subtle">Muat ulang dari Sheet</button></div></div><div class="inventory-sync ${sync?.ready ? "ready" : "offline"}" role="status"><b>${sync?.mode === "local" ? "Data lokal" : sync?.ready ? "Tersambung Google Sheets" : "Sinkronisasi belum siap"}</b><span>${sync?.lastSync ? "Diperiksa " + escape(new Date(sync.lastSync).toLocaleString("id-ID")) : "Belum ada pemeriksaan"}</span>${sync?.error ? `<span>${escape(sync.error)}</span>` : ""}</div><div class="inventory-metrics">${metrics.map(([label, value, detail]) => `<article><span>${label}</span><b>${n(value)}</b><small>${detail}</small></article>`).join("")}</div><div class="inventory-filters"><label>Cari barang / kuota<input id="inventorySearch" type="search" value="${escape(filter.search)}" placeholder="Nama atau ID"></label><label>Kategori<select id="inventoryKind">${[["all", "Semua persediaan"], ["product", "Produk & voucher"], ["fan-pool", "Momen normal gabungan"], ["fan-special", "Momen spesial"]].map(([id, label]) => `<option value="${id}" ${filter.kind === id ? "selected" : ""}>${label}</option>`).join("")}</select></label><label class="inventory-low"><input id="inventoryLow" type="checkbox" ${filter.lowOnly ? "checked" : ""}> Stok menipis / habis</label></div><div class="table-wrap inventory-table"><table><thead><tr><th>Barang / kuota</th><th>Alokasi</th><th>Sisa</th><th>Ditahan</th><th>Ditukar</th><th>Selisih</th><th>Dibatalkan</th></tr></thead><tbody>${rows.length ? rows.map((row) => `<tr><td><b>${escape(row.name)}</b><small>${escape(row.id)} \xB7 ${row.kind === "product" ? "Produk" : row.kind === "fan-pool" ? "Kuota gabungan" : "Spesial"}</small></td><td>${n(row.allocated)}</td><td><span class="inventory-balance ${row.available === 0 ? "empty" : row.available <= Math.max(5, Math.ceil(row.allocated * 0.2)) ? "low" : ""}">${n(row.available)}</span></td><td>${n(row.reserved)}</td><td>${n(row.redeemed)}</td><td>${n(row.adjustment)}</td><td>${n(row.cancelled)}</td></tr>`).join("") : '<tr><td colspan="7">Tidak ada persediaan sesuai filter.</td></tr>'}</tbody></table></div><p class="inventory-footnote">Pembatalan mengembalikan kuota dan tetap tercatat untuk audit. Demo tidak dihitung. Selisih menunjukkan sisa yang belum terpetakan pada tiket atau sesi. Ubah alokasi melalui tab Bipy Settings.</p></section>`;
  }

  // src/admin.ts
  var state;
  var tab = "dashboard";
  var dirty = false;
  var root = el("#admin");
  async function load() {
    state = await api("/api/admin/state");
    dirty = false;
    render();
  }
  async function poll() {
    if (dirty || document.querySelector("input:focus,textarea:focus,select:focus") || el("#dialog").open) return;
    try {
      const next = await api("/api/admin/state");
      if (dirty || document.querySelector("input:focus,textarea:focus,select:focus")) return;
      state = next;
      render();
    } catch {
    }
  }
  function render() {
    const live = state.tickets.filter((t) => !t.demo), reserved = live.filter((t) => t.status === "reserved").length, redeemed = live.filter((t) => t.status === "redeemed").length;
    root.innerHTML = `<div class="admin-top"><div><div class="eyebrow">BIPY BLOOM FESTIVAL</div><h1 style="font-size:36px">Ruang Festival</h1></div><div class="admin-actions"><button id="booth" class="${state.booth ? "primary" : "subtle"}">${state.booth ? "Booth aktif \xB7 matikan" : "Aktifkan booth di browser ini"}</button><a class="subtle" href="/">Buka game</a></div></div><p class="notice">${state.sync?.mode === "local" ? "Stok lokal \xB7 Google Sheets belum dihubungkan" : state.sync?.ready ? "Google Sheets / stok: siap" : "Operasi resmi terkunci \xB7 " + escape(state.sync?.error || "Koneksi belum siap")} ${escape(state.sync?.lastSync || "")} ${state.sync?.ready ? escape(state.sync?.error || "") : ""}</p><button id="syncSheets" class="subtle">Periksa / sinkronkan Google Sheets</button><nav class="admin-tabs">${[["dashboard", "Dashboard stok"], ["products", "Hadiah & stok"], ["fans", "Fanservice"], ["hosts", "Karakter"], ["history", "Tiket & laporan"], ["settings", "Game, suara & visual"], ["purchase", "Sahkan transaksi"]].map(([id, name]) => `<button data-tab="${id}" class="${tab === id ? "selected" : ""}">${name}</button>`).join("")}</nav><section id="panel"></section>`;
    bind("#syncSheets", async () => {
      if (dirty) {
        toast("Simpan perubahan sebelum sinkronisasi.");
        return;
      }
      try {
        await api("/api/admin/sync", {});
        await load();
        toast("Sinkronisasi terverifikasi.");
      } catch (err) {
        toast(err.message);
        await load();
      }
    });
    bind("[data-tab]", async (ev) => {
      if (dirty) {
        toast("Simpan perubahan sebelum berpindah tab.");
        return;
      }
      tab = ev.currentTarget.dataset.tab;
      render();
    });
    bind("#booth", async () => {
      await api("/api/admin/booth", { enabled: !state.booth });
      await load();
      toast(state.booth ? "Browser ini siap untuk hadiah booth. Buka game lalu beralih ke booth." : "Browser kembali ke mode demo.");
    });
    if (tab === "dashboard") dashboard();
    else if (tab === "history") history();
    else if (tab === "settings") settings();
    else if (tab === "purchase") authorize();
    else editor();
  }
  var inventoryFilter = { search: "", kind: "all", lowOnly: false };
  function dashboard() {
    el("#panel").innerHTML = dashboardMarkup(state.inventory, state.sync, inventoryFilter);
    bindReservationRelease(el("#panel"), state.reservations, state.reservationReleases || [], load);
    el("#inventoryRefresh")?.addEventListener("click", async () => {
      if (dirty) return;
      try {
        await load();
        toast("Persediaan diperbarui dari catatan server.");
      } catch (err) {
        toast(err.message);
      }
    });
    const update = () => {
      inventoryFilter = { search: el("#inventorySearch").value, kind: el("#inventoryKind").value, lowOnly: el("#inventoryLow").checked };
      const focused = document.activeElement?.id, position = el("#inventorySearch").selectionStart;
      dashboard();
      if (focused === "inventorySearch") {
        const input = el("#inventorySearch");
        input.focus();
        input.setSelectionRange(position, position);
      }
    };
    document.querySelector("#inventorySearch")?.addEventListener("input", update);
    document.querySelector("#inventoryKind")?.addEventListener("change", update);
    document.querySelector("#inventoryLow")?.addEventListener("change", update);
  }
  function field(label, key, value, type = "text") {
    return `<label>${label}<input data-key="${key}" type="${type}" value="${escape(value)}" ${key === "voucherCode" ? "" : "required"} ${type === "number" ? `min="0" max="${key === "minimumPurchase" ? 1e8 : 1e5}" step="1"` : ""}></label>`;
  }
  function editor() {
    const active = state.config.products.filter((p) => p.enabled && (p.available || 0) > 0), sum = active.reduce((n2, p) => n2 + (state.config.settings?.weightMode === "stock" ? p.available || 0 : p.weight ?? 1), 0);
    const chance = (p) => sum && active.includes(p) ? 100 * (state.config.settings?.weightMode === "stock" ? p.available || 0 : p.weight ?? 1) / sum : 0;
    const list = state.config[tab];
    el("#panel").innerHTML = `<p class="notice">Total adalah persediaan awal + tambahan. Sisa otomatis berkurang oleh tiket yang dipesan dan ditukar. Tiket dibatalkan mengembalikan kuota. Demo tidak memakai stok.</p><form id="configForm"><div class="editor-grid" style="margin-top:20px">${list.map((p) => `<article class="editor-card" data-id="${escape(p.id)}">${"image" in p ? `<img src="${escape(p.image)}" alt="${escape(p.name)}">` : ""}<small>ID: ${escape(p.id)} \xB7 Sisa: ${p.available ?? 0}</small>${field("Nama", "name", p.name)}${"image" in p ? `<label class="upload-label">Ganti gambar (maks. 4 MB)<input data-upload="${escape(p.id)}" type="file" accept="image/png,image/jpeg,image/webp"></label>` : ""}${field("Jumlah total", "total", p.total, "number")}${tab === "products" ? `<p>Peluang aktif: <b>${chance(p).toFixed(2)}%</b></p>` + field("Bobot undian", "weight", p.weight ?? 1, "number") + field("Kode voucher", "voucherCode", p.voucherCode || "") + field("Minimum belanja voucher", "minimumPurchase", p.minimumPurchase || 0, "number") : ""}${"description" in p ? `<label>Aktivitas<textarea data-key="description" maxlength="500" required>${escape(p.description)}</textarea></label><label>Alternatif tanpa kontak<textarea data-key="alternative" maxlength="500" required>${escape(p.alternative)}</textarea></label>${field("Bobot roulette (0 = tidak diundi)", "weight", p.weight, "number")}` : ""}${"performer" in p ? field("Akun performer", "performer", p.performer) : ""}<label><input data-key="enabled" type="checkbox" ${p.enabled ? "checked" : ""}> Aktif</label></article>`).join("")}</div><div class="save-bar"><span id="dirtyLabel">Semua perubahan tersimpan</span><button type="button" class="subtle" id="add">Tambah ${tab === "products" ? "hadiah" : tab === "fans" ? "fanservice" : "karakter"}</button><button class="primary" type="submit">Simpan perubahan</button></div></form>`;
    el("#configForm").addEventListener("input", () => {
      dirty = true;
      el("#dirtyLabel").textContent = "Ada perubahan belum disimpan";
    });
    el("#configForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      try {
        collect();
        await save();
      } catch (err) {
        toast(err.message);
      }
    });
    document.querySelectorAll("[data-upload]").forEach((input) => input.addEventListener("change", async () => {
      try {
        const file = input.files?.[0];
        if (!file) return;
        if (file.size > 4e6) throw Error("Maksimal 4 MB");
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const r = await api("/api/admin/upload", { data });
        const card = input.closest(".editor-card");
        if (!card) return;
        const pictured = list.find((p) => p.id === card.dataset.id);
        if (pictured && "image" in pictured) pictured.image = r.image;
        const preview = card.querySelector("img");
        if (preview instanceof HTMLImageElement) preview.src = r.image;
        dirty = true;
        el("#dirtyLabel").textContent = "Gambar siap. Simpan perubahan untuk menerapkan.";
      } catch (err) {
        toast(err.message);
      }
    }));
    bind("#add", () => {
      collect();
      const id = (tab === "products" ? "hadiah" : tab === "fans" ? "momen" : "kru") + "-" + Date.now().toString(36);
      if (tab === "products") state.config.products.push({ id, name: "Hadiah baru", image: "/assets/products/bundling-1.webp", points: 1e3, total: 0, enabled: false });
      else if (tab === "fans") state.config.fans.push({ id, name: "Momen baru", description: "Pose foto bersama pilihan tamu.", alternative: "Pose berdampingan tanpa kontak.", total: 0, weight: 1, enabled: false });
      else state.config.hosts.push({ id, name: "Kru baru", performer: "bpedia", image: "/assets/original-bipy/bipy-04.webp", total: 0, enabled: false });
      dirty = true;
      editor();
      el("#dirtyLabel").textContent = "Lengkapi entri baru lalu simpan.";
      document.querySelector(".editor-card:last-child")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }
  function collect() {
    const list = state.config[tab];
    document.querySelectorAll(".editor-card").forEach((card) => {
      const item = list.find((p) => p.id === card.dataset.id);
      card.querySelectorAll("[data-key]").forEach((input) => {
        const key = input.dataset.key;
        const value = input instanceof HTMLInputElement && input.type === "checkbox" ? input.checked : input instanceof HTMLInputElement && input.type === "number" ? Number(input.value) : input.value;
        item[key] = value;
      });
    });
  }
  async function save() {
    const result = await api("/api/admin/config", { config: state.config, configFingerprint: state.configFingerprint, revision: state.revision });
    state.config = result.config;
    state.configFingerprint = result.configFingerprint;
    state.revision = result.revision;
    dirty = false;
    render();
    toast("Perubahan tersimpan.");
  }
  function walkupTable() {
    const rows = (state.plays || []).slice(1).reverse();
    return `<h2>Main Langsung</h2><p>Semua sesi resmi, termasuk belum mendapat hadiah. Demo tidak masuk catatan ini.</p><div class="table-wrap"><table><thead><tr><th>ID main / waktu</th><th>Mode</th><th>Sesi</th><th>Tiket</th><th>Status</th><th>Skor</th><th>Sumber</th></tr></thead><tbody>${rows.length ? rows.map((row) => `<tr><td>${escape(row[0])}<small>${escape(row[1])}</small></td><td>${escape(row[2])}</td><td>${escape(row[3])}</td><td>${escape(row[4])}</td><td>${escape(row[5])}</td><td>${escape(row[6])}</td><td>${escape(row[7])}</td></tr>`).join("") : '<tr><td colspan="7">Belum ada permainan langsung resmi.</td></tr>'}</tbody></table></div>`;
  }
  function history() {
    el("#panel").innerHTML = `<div class="admin-actions"><a class="subtle" href="/api/admin/history.xlsx">Unduh Excel (.xlsx)</a><a class="subtle" href="/api/admin/history.csv">Unduh CSV</a><a class="subtle" href="/api/admin/export">Backup JSON</a><label class="subtle">Impor katalog dari backup<input type="file" id="import" accept="application/json" hidden></label><button id="refresh" class="subtle">Muat ulang</button></div><div class="table-filter"><input id="search" aria-label="Cari kode tiket" placeholder="Cari kode tiket atau nama hadiah\u2026"><label><input id="showDemo" type="checkbox"> Tampilkan demo</label></div><div class="table-wrap"><table><thead><tr><th>Kode tiket</th><th>Hadiah / momen</th><th>Mode</th><th>Status</th><th>Tindakan</th></tr></thead><tbody id="tickets"></tbody></table></div>${walkupTable()}<p class="small" style="margin:18px 0">Impor hanya menerapkan katalog; riwayat tiket tetap dipertahankan agar stok tidak kembali terpakai. Backup lengkap tersedia untuk pemulihan lokal.</p>`;
    const rows = () => {
      const q = el("#search").value.toLowerCase(), demo = el("#showDemo").checked;
      const tickets = state.tickets.filter((t) => (demo || !t.demo) && (t.code + " " + t.itemName).toLowerCase().includes(q));
      el("#tickets").innerHTML = tickets.length ? tickets.map((t) => `<tr><td><b>${escape(t.code)}</b><small>${new Date(t.created).toLocaleString("id-ID")}</small></td><td>${escape(t.itemName)}<small>${escape(t.hostName || "")} ${t.alternative ? "\xB7 tanpa kontak" : ""}</small></td><td>${escape(t.kind)}${t.demo ? " \xB7 DEMO" : ""}</td><td>${t.status === "reserved" ? "Menunggu" : t.status === "redeemed" ? "Ditukar" : "Dibatalkan"}</td><td>${!t.demo && t.status === "reserved" ? `<button data-ticket="${t.id}" data-status="redeemed">Tukar</button><button data-ticket="${t.id}" data-status="cancelled">Batalkan</button>` : "\u2014"}</td></tr>`).join("") : '<tr><td colspan="5">Belum ada tiket yang cocok.</td></tr>';
      bind("[data-ticket]", (ev) => {
        const b = ev.currentTarget, t = state.tickets.find((t2) => t2.id === b.dataset.ticket);
        showDialog(`<h2>${b.dataset.status === "redeemed" ? "Tukar tiket ini?" : "Batalkan tiket ini?"}</h2><p><b>${escape(t.code)}</b><br>${escape(t.itemName)} ${escape(t.hostName || "")}</p><p>${b.dataset.status === "redeemed" ? "Pastikan produk atau fanservice sudah diberikan." : "Kuota akan dikembalikan dan tiket tidak dapat digunakan."}</p><button id="confirmTicket" class="primary">${b.dataset.status === "redeemed" ? "Sudah diberikan \xB7 tandai ditukar" : "Batalkan & kembalikan kuota"}</button>`);
        bind("#confirmTicket", async () => {
          await api("/api/admin/ticket", { id: t.id, status: b.dataset.status });
          el("#dialog").close();
          await load();
        });
      });
    };
    el("#search").addEventListener("input", rows);
    el("#showDemo").addEventListener("change", rows);
    rows();
    bind("#refresh", load);
    el("#import").addEventListener("change", async (ev) => {
      try {
        const file = ev.target.files?.[0];
        if (!file) return;
        if (file.size > 5e6) throw Error("Backup terlalu besar");
        const parsed = JSON.parse(await file.text());
        if (!parsed.config) throw Error("Backup harus memiliki katalog config");
        showDialog(`<h2>Impor katalog?</h2><p>Nama, gambar, total stok, dan bobot akan mengikuti berkas <b>${escape(file.name)}</b>. Riwayat tiket tetap disimpan.</p><button id="confirmImport" class="primary">Terapkan katalog</button>`);
        bind("#confirmImport", async () => {
          await api("/api/admin/config", { config: parsed.config, configFingerprint: state.configFingerprint, revision: state.revision });
          el("#dialog").close();
          await load();
          toast("Katalog berhasil diimpor.");
        });
      } catch (err) {
        toast(err.message);
      }
    });
  }
  function settings() {
    const s = state.config.settings || { normalPoolTotal: 100, weightMode: "manual", soundEnabled: true, soundVolume: 80, animationSpeed: 100, paused: false };
    el("#panel").innerHTML = `<form id="settingsForm" class="editor-card"><h2>Pengaturan permainan</h2><label>Distribusi hadiah<select id="weightMode"><option value="manual" ${s.weightMode === "manual" ? "selected" : ""}>Bobot manual (dinormalisasi)</option><option value="stock" ${s.weightMode === "stock" ? "selected" : ""}>Otomatis dari sisa stok</option></select></label><label><input id="paused" type="checkbox" ${s.paused ? "checked" : ""}> Jeda permainan baru</label><label><input id="soundEnabled" type="checkbox" ${s.soundEnabled ? "checked" : ""}> Suara aktif</label><label>Volume<input id="volume" type="number" min="0" max="100" value="${s.soundVolume}"></label><label>Kecepatan animasi (%)<input id="speed" type="number" min="1" max="200" value="${s.animationSpeed}"></label><label>Kuota gabungan empat momen normal<input id="normalPool" type="number" min="0" max="100000" value="${s.normalPoolTotal ?? 100}"></label><button class="primary">Simpan pengaturan</button></form><p>Bobot awal berjumlah 127. Peluang dihitung dari bobot hadiah aktif yang masih memiliki stok; stok voucher harus diisi petugas.</p>`;
    el("#settingsForm").addEventListener("input", () => {
      dirty = true;
    });
    el("#settingsForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      try {
        state.config.settings = { weightMode: el("#weightMode").value === "stock" ? "stock" : "manual", paused: el("#paused").checked, soundEnabled: el("#soundEnabled").checked, soundVolume: Number(el("#volume").value), animationSpeed: Number(el("#speed").value), normalPoolTotal: Number(el("#normalPool").value) };
        await save();
      } catch (err) {
        toast(err.message);
      }
    });
  }
  function authorize() {
    el("#panel").innerHTML = `<form id="purchaseForm" class="editor-card"><h2>Sahkan satu struk untuk satu hadiah</h2><label>Nomor struk / transaksi<input id="receipt" maxlength="100" required></label><label>Total belanja (Rp)<input id="amount" type="number" min="50000" step="1" required></label><label>Hadiah<select id="purchaseMode" disabled><option value="product">Rp50.000 \xB7 Ketapel hadiah</option><option value="roulette">Rp100.000 \xB7 Acak satu momen normal</option><option value="pick">Rp150.000 \xB7 Pilih satu momen</option></select></label><button class="primary">Sahkan dan buat kode main</button><div id="purchaseResult" role="status"></div></form><h3>Kode transaksi terakhir</h3>${(state.purchases || []).slice(-20).reverse().map((p) => `<p><b>${escape(p.code)}</b> \xB7 ${escape(p.receiptId)} \xB7 Rp${p.amount.toLocaleString("id-ID")} \xB7 ${escape(p.mode)} \xB7 ${p.ticketId ? "Sudah mendapat hadiah" : "Belum mendapat hadiah"}</p>`).join("")}`;
    el("#amount").addEventListener("input", () => {
      const amount = Number(el("#amount").value);
      el("#purchaseMode").value = amount >= 15e4 ? "pick" : amount >= 1e5 ? "roulette" : "product";
    });
    el("#purchaseForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      try {
        const r = await api("/api/admin/authorize", { receiptId: el("#receipt").value, amount: Number(el("#amount").value), mode: el("#purchaseMode").value });
        state.purchases.push(r.purchase);
        el("#purchaseResult").textContent = "Kode main: " + r.purchase.code + " \u2014 berikan kepada pemilik struk.";
      } catch (err) {
        toast(err.message);
      }
    });
  }
  function login() {
    root.innerHTML = '<form id="login" class="editor-card" style="max-width:420px;margin:50px auto"><h1>Admin booth</h1><label>PIN<input id="pin" type="password" inputmode="numeric" autocomplete="current-password" required></label><button class="primary">Masuk</button><p id="loginError" role="alert"></p></form>';
    el("#login").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      try {
        await api("/api/admin/login", { pin: el("#pin").value });
        await load();
      } catch (err) {
        el("#loginError").textContent = err.message;
      }
    });
  }
  initDialog();
  window.addEventListener("beforeunload", (ev) => {
    if (dirty) {
      ev.preventDefault();
      ev.returnValue = "";
    }
  });
  load().catch(login);
  setInterval(poll, 5e3);
})();
//# sourceMappingURL=admin.js.map
