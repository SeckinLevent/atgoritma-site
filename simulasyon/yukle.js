// Yeni 3D sayfanın veri yükleyicisi (27 Aralık 2026): koşular canlı ana sayfadan okunur, formalar f/<gün>_<şehir>.json'dan (kod/sim_forma.py).
// Forma dosyası yoksa sayfa yine açılır: jokeyler at numarasının renginde koşar.
const AYLAR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
function cevir(V, F) {
  const L = [], gun = (V.gunler || []).slice(0, 2);
  gun.forEach((g, gi) => g.sehirler.forEach((s) => {
    const f = F[`${g.tarih}_${s.slug}`] || {}, on = !!s.on_tahmin;  // ön tahmin süresinde yüzde yazılmaz, yalnız sıra
    const kosular = Object.keys(s.kosular).map(Number).sort((a, b) => a - b).filter((n) => (s.kosular[n].atlar || []).length > 1).map((n) => {
      const k = s.kosular[n], r = (V.sonuc || {})[`${g.tarih}|${s.slug}|${n}`], e = (f.a || {})[n] || {};
      return { n, saat: k.saat, mesafe: k.mesafe, pist: k.pist, tip: k.tip, irk: (f.i || {})[n] || "I", sonuc: r ? (r.sira && r.sira.length ? r.sira : [r.no]) : null,
        atlar: k.atlar.slice().sort((a, b) => b.p - a.p || a.no - b.no).map((a) => { const [don, kapi, eq, fi] = e[a.no] || ["d", 0, "", -1]; return { no: a.no, ad: a.at, p: on ? null : a.p, st: a.st, jokey: a.jokey, don, kapi, eq, f: fi }; }) };
    });
    if (kosular.length) L.push({ sehir: s.slug, ad: s.ad, dugme: gi ? `${s.ad} ${+g.tarih.slice(8)} ${AYLAR[+g.tarih.slice(5, 7) - 1]}` : s.ad, tarih: g.tarih, on, kosular, forma: f.forma });
  }));
  return L;
}
// Adres: #gün~şehir~koşu[~sonuc] → [şehir sırası, koşu sırası, kip]; adres yoksa ilk sonuçlanmamış koşu
function secim(L, adres) {
  let h = []; try { h = decodeURIComponent(adres.slice(1)).split("~"); } catch (e) {}
  const i = L.findIndex((v) => v.tarih === h[0] && v.sehir === h[1]), j = i < 0 ? -1 : L[i].kosular.findIndex((k) => String(k.n) === h[2]);
  if (j >= 0) return [i, j, h[3] === "sonuc" && L[i].kosular[j].sonuc ? "sonuc" : "tahmin"];
  for (let a = 0; a < L.length; a++) { const b = L[a].kosular.findIndex((k) => !k.sonuc); if (b >= 0) return [a, b, "tahmin"]; }
  return [0, 0, "tahmin"];
}
const RENKLER = ["#d32f2f", "#f5f5f5", "#1e63d6", "#f2c94c", "#2e9d4f", "#1b1b1b", "#f2994a", "#ef7bb0", "#26c6da", "#8e44ad", "#9e9e9e", "#7cb342", "#8d6e63", "#b71c1c", "#d4b106", "#5c6bc0", "#00897b", "#e91e63", "#455a64", "#ffb74d"];
function yedekForma(v) {
  const c = document.createElement("canvas"); c.width = 1920; c.height = 256; const x = c.getContext("2d");
  RENKLER.forEach((r, i) => { x.fillStyle = r; x.fillRect(i % 10 * 192, (i / 10 | 0) * 128, 192, 128); });
  v.forma = c.toDataURL(); v.kosular.forEach((k) => k.atlar.forEach((a) => { a.f = (a.no - 1) % 20; }));
}
async function ac(surum) {
  const yaz = (m) => { document.getElementById("yuk").textContent = m; };
  try {
    let V = null;
    try { const m = (await (await fetch("/?t=" + Date.now(), { cache: "no-store" })).text()).match(/<script id="veri" type="application\/json">([\s\S]*?)<\/script>/); if (m) V = JSON.parse(m[1]); } catch (e) {}
    if (!V || !(V.gunler || []).length) return yaz("Veri alınamadı. Lütfen sayfayı yenileyin.");
    const F = {};
    await Promise.all(V.gunler.slice(0, 2).flatMap((g) => g.sehirler.map(async (s) => {
      const a = `${g.tarih}_${s.slug}`; try { const r = await fetch(`f/${a}.json`, { signal: AbortSignal.timeout(8000) }); if (r.ok) F[a] = await r.json(); } catch (e) {}
    })));
    const L = cevir(V, F); if (!L.length) return yaz("Bugün için koşu bulunamadı.");
    L.forEach((v) => { if (!v.forma) yedekForma(v); });
    window.VERILER = L; window.ACILIS = secim(L, location.hash); window.OTO = new URLSearchParams(location.search).has("oto");
    await import("./sahne.js" + surum);
  } catch (e) { yaz("Sahne açılamadı. Lütfen sayfayı yenileyin."); console.error(e); }
}
if (!globalThis.TEST) ac(new URL(document.currentScript.src).search);
