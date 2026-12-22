import { seasonImageUrl } from "../../shared/rankSeasonCosmetics.js";
import { GUARDIAN_SHEET, isRankingGuardian, RANKING_GUARDIANS, rankingGuardianArt } from "../../utils/rankingVisuals.js";

const paletteNames = { gold: "Vàng", violet: "Tím", azure: "Xanh lam" };

function guardianPreview(guardian, label, esc, extraMeta = "") {
  if (!guardian) return "";
  const { frames, columns, rows } = GUARDIAN_SHEET;
  const animated = isRankingGuardian(guardian.id);
  const sheet = animated ? `<span class="rs-admin-flight" aria-hidden="true"
    style="--rs-sheet:url('/${rankingGuardianArt(guardian.id, true)}');--rs-columns:${columns};--rs-rows:${rows};
    --rs-cycle:${frames / RANKING_GUARDIANS[guardian.id].fps}s;--rs-row-cycle:${columns / RANKING_GUARDIANS[guardian.id].fps}s"></span>` : "";
  const sub = [extraMeta, animated ? `${frames} khung hình` : "Ảnh tĩnh"].filter(Boolean).join(" · ");
  return `<div class="rs-admin-art${animated ? " is-animated" : ""}">
    <img src="${seasonImageUrl(guardian.icon_url)}" alt="">${sheet}
    <b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}
  </div>`;
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !["image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      reject(new Error("Chọn ảnh PNG/WebP tối đa 2 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Không đọc được ảnh đã chọn."));
    reader.readAsDataURL(file);
  });
}

export async function renderRankSeasons(ctx) {
  const { api, esc, setTabHtml, showToast } = ctx;
  const data = await api("/rank-seasons");
  if (ctx.state.currentTab !== "rankSeasons") return;
  if (!data.success) throw new Error(data.message || "Không tải được mùa giải");
  const { season, settings, catalog } = data;
  const renderOptions = selected => catalog.map(guardian =>
    `<option value="${esc(guardian.id)}"${guardian.id === selected ? " selected" : ""}>${esc(guardian.name)}</option>`
  ).join("");
  setTabHtml(`
    <div id="rankSeasonsPanel" class="ops-overview">
      <section class="hud-box rs-admin-panel">
        <h3 class="section-bracket">[ ${esc(season.name.toUpperCase())} ĐANG DIỄN RA ]</h3>
        <p>Kết thúc ${new Date(Number(season.ends_ms)).toLocaleString("vi-VN")}</p>
        <div class="rs-admin-gallery">${[season.first_guardian, season.second_guardian, season.third_guardian].map((id, index) => {
          const guardian = catalog.find(item => item.id === id);
          return guardianPreview(guardian, `Hạng ${index + 1} · ${guardian?.name || ""}`, esc);
        }).join("")}</div>
      </section>
      <form id="rankNextSeasonForm" class="hud-box rs-admin-panel">
        <h3 class="section-bracket">[ CẤU HÌNH MÙA KẾ TIẾP ]</h3>
        <div class="rs-admin-fields">
          <label>Thời lượng (ngày)<input name="duration_days" type="number" min="7" max="120" required value="${Number(settings.duration_days)}"></label>
          ${["first", "second", "third"].map((position, index) =>
            `<label>Quà hạng ${index + 1}<select name="${position}_guardian">${renderOptions(settings[`${position}_guardian`])}</select></label>`).join("")}
        </div>
        <div class="rs-admin-gallery" data-rs-next-preview></div>
        <button class="btn btn-primary" type="submit">Lưu mùa kế tiếp</button>
      </form>
      <section class="hud-box rs-admin-panel">
        <h3 class="section-bracket" data-rs-catalog-title>[ DANH MỤC LINH VẬT (${catalog.length}) ]</h3>
        <p class="rs-admin-hint">Mỗi mùa giải chỉ chọn 3 linh vật cho Hạng 1–3. Danh sách dưới đây hiển thị toàn bộ linh vật hiện có trong hệ thống để chọn ở mục Cấu hình mùa kế tiếp.</p>
        <div class="rs-admin-gallery" data-rs-catalog-gallery></div>
      </section>
      <form id="rankGuardianForm" class="hud-box rs-admin-panel">
        <h3 class="section-bracket">[ THÊM LINH VẬT ]</h3>
        <div class="rs-admin-fields">
          <label>Tên<input name="name" required maxlength="80" placeholder="Tên linh vật"></label>
          <label>Màu<select name="palette">${Object.entries(paletteNames).map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}</select></label>
          <label>Ảnh avatar và emoji<input name="icon" type="file" accept="image/png,image/webp" required></label>
          <label>Nền hồ sơ<input name="background" type="file" accept="image/png,image/webp" required></label>
        </div>
        <div class="rs-admin-gallery" aria-label="Xem trước ảnh linh vật">
          <img data-rs-image="icon" alt="Xem trước avatar" hidden>
          <img data-rs-image="background" alt="Xem trước phông nền" hidden>
        </div>
        <button class="btn btn-primary" type="submit">Thêm vào danh mục</button>
      </form>
    </div>`);

  const form = document.querySelector("#rankNextSeasonForm");
  const preview = form.querySelector("[data-rs-next-preview]");
  const catalogTitle = document.querySelector("[data-rs-catalog-title]");
  const catalogGallery = document.querySelector("[data-rs-catalog-gallery]");
  const activeIds = new Set([season.first_guardian, season.second_guardian, season.third_guardian]);
  const refreshCatalog = () => {
    if (catalogTitle) catalogTitle.textContent = `[ DANH MỤC LINH VẬT (${catalog.length}) ]`;
    if (!catalogGallery) return;
    catalogGallery.innerHTML = catalog.map(guardian => {
      const colorLbl = paletteNames[guardian.palette] || guardian.palette || "";
      const tag = activeIds.has(guardian.id) ? `${colorLbl} · Đang dùng` : colorLbl;
      return guardianPreview(guardian, guardian.name, esc, tag);
    }).join("");
  };
  const refreshPreview = () => {
    preview.innerHTML = ["first", "second", "third"].map((position, index) => {
      const guardian = catalog.find(item => item.id === form.elements.namedItem(`${position}_guardian`).value);
      return guardianPreview(guardian, `Hạng ${index + 1} · ${guardian?.name || ""}`, esc);
    }).join("");
  };
  refreshPreview();
  refreshCatalog();
  form.addEventListener("change", refreshPreview);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      const body = Object.fromEntries(new FormData(form));
      body.duration_days = Number(body.duration_days);
      const result = await api("/rank-seasons/settings", { method: "PUT", body: JSON.stringify(body) });
      if (!result.success) throw new Error(result.message);
      showToast("Đã lưu cấu hình mùa kế tiếp.");
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      button.disabled = false;
    }
  });

  const uploader = document.querySelector("#rankGuardianForm");
  for (const name of ["icon", "background"]) {
    const input = uploader.elements.namedItem(name);
    const image = uploader.querySelector(`[data-rs-image="${name}"]`);
    input.addEventListener("change", async () => {
      const selected = input.files[0];
      image.hidden = true;
      if (!selected) return;
      try {
        const source = await readImage(selected);
        if (input.files[0] !== selected) return;
        image.src = source;
        image.hidden = false;
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  }
  uploader.addEventListener("submit", async event => {
    event.preventDefault();
    const button = uploader.querySelector("button");
    button.disabled = true;
    try {
      const fields = new FormData(uploader);
      const [icon, background] = await Promise.all([readImage(fields.get("icon")), readImage(fields.get("background"))]);
      const body = { name: fields.get("name"), palette: fields.get("palette"), icon, background };
      const result = await api("/rank-seasons/guardians", { method: "POST", body: JSON.stringify(body) });
      if (!result.success) throw new Error(result.message);
      showToast("Đã thêm linh vật vào danh mục.");
      const guardian = { id: result.id, name: body.name.trim(), palette: body.palette, icon_url: result.icon_url };
      catalog.push(guardian);
      for (const select of form.querySelectorAll("select")) select.add(new Option(guardian.name, guardian.id));
      refreshCatalog();
      uploader.reset();
      uploader.querySelectorAll("[data-rs-image]").forEach(image => { image.hidden = true; });
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      button.disabled = false;
    }
  });
}
