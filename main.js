const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const behind = document.querySelectorAll("main, footer, .jump, .sound, .down");

// The invitation gate. Everything behind it waits until the guest enters.
history.scrollRestoration = "manual";
scrollTo(0, 0);
for (const el of behind) el.inert = true;
const showHero = () => root.classList.add("ready");
const arenaReady = new Promise((done) => addEventListener("scene-ready", () => { root.classList.add("has3d"); done(); }, { once: true }));
addEventListener("badge-landed", showHero);

// The guide goes away as soon as the guest scrolls, and returns at the top.
// On narrow screens the music button steps aside when the RSVP form slides under it.
addEventListener("scroll", () => {
  document.querySelector(".down").classList.toggle("gone", scrollY > 60);
  const box = form.getBoundingClientRect();
  $("sound").classList.toggle("aside", box.top < 76 && box.bottom > 10);
}, { passive: true });

// Music starts with the guest's tap, because browsers block it before one. It rests while the page is in the background.
let music = false;
function playMusic() {
  if (music && !document.hidden) $("music").play().catch((e) => { if (e.name !== "AbortError") { music = false; playMusic(); } });
  else $("music").pause();
  $("sound").textContent = music ? "Mute music" : "Play music";
}
$("sound").onclick = () => { music = !music; playMusic(); };
document.addEventListener("visibilitychange", playMusic);

async function enter() {
  music = true;
  playMusic();
  let calm = false; // only a guest who turned motion off in the footer gets the still page
  try { calm = localStorage.getItem("motion") === "off"; } catch {}
  $("enter").disabled = true;
  $("enter").textContent = "Loading…";
  root.classList.toggle("calm", calm);
  // A phone that cannot load the 3D arena still gets the invitation
  await Promise.race([arenaReady, new Promise((done) => setTimeout(done, 8000))]);
  root.classList.add("open");
  for (const el of behind) el.inert = false;
  document.querySelector("main").focus({ preventScroll: true });
  dispatchEvent(new Event("gates-open"));
  if (calm || !root.classList.contains("has3d")) showHero();
  if (!calm) startMotion();
  $("motion").textContent = calm ? "Turn motion on" : "Turn motion off";
  $("motion").onclick = () => {
    try { calm ? localStorage.removeItem("motion") : localStorage.setItem("motion", "off"); } catch {}
    location.replace(location.pathname);
  };
}
$("enter").onclick = enter;

// Countdown, always in Philippine time
const start = new Date("2027-01-27T16:00:00+08:00");
function tick() {
  const left = Math.max(0, Math.floor((start - Date.now()) / 1000));
  const parts = { d: Math.floor(left / 86400), h: Math.floor(left / 3600) % 24, m: Math.floor(left / 60) % 60, s: left % 60 };
  for (const [id, n] of Object.entries(parts)) {
    const text = id === "d" ? String(n) : String(n).padStart(2, "0");
    if ($(id).textContent === text) continue;
    $(id).textContent = text;
    $(id).classList.remove("tick");
    void $(id).offsetWidth;
    $(id).classList.add("tick");
  }
  if (!left) document.querySelector("#countdown h2").textContent = "It’s party time!";
}
tick();
setInterval(tick, 1000);

function startMotion() {
  // The clips are animated pictures, not videos: two videos on the page made Chrome drop the match to 30 fps and stutter.
  // A browser that cannot show one keeps the still photo.
  for (const photo of document.querySelectorAll("[data-clip]")) {
    const still = photo.src;
    photo.onerror = () => { photo.onerror = null; photo.src = still; };
    photo.src = photo.dataset.clip;
  }

  // Mouse-wheel steps become one glide. Touch keeps the phone's own scrolling.
  if (window.Lenis) {
    const lenis = new Lenis({ autoRaf: true, lerp: 0.12 });
    for (const link of document.querySelectorAll('a[href="#rsvp"], .down')) link.onclick = (e) => {
      e.preventDefault();
      lenis.scrollTo(link.getAttribute("href"), { duration: link.className === "down" ? 1.2 : 2.4, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2) });
    };
  }

  // Pieces fly in from both sides and lock together as you scroll
  {
    const pieces = [...document.querySelectorAll("[data-from]")].map((el) => ({ el, top: 0, room: 1, to: 1, at: -1 }));
    const jump = document.querySelector(".jump");
    let rsvpTop = 0, moving = 0, before = 0;
    const glide = (now) => {
      const ease = 1 - Math.exp(-Math.min(50, now - before) / 70);
      before = now;
      let busy = false;
      for (const p of pieces) {
        if (p.at === p.to) continue;
        p.at = Math.abs(p.to - p.at) < 0.001 ? p.to : p.at + (p.to - p.at) * ease;
        p.el.style.setProperty("--q", (1 - p.at) ** 3);
        busy = true;
      }
      moving = busy ? requestAnimationFrame(glide) : 0;
    };
    const place = () => {
      const end = scrollY + innerHeight;
      for (const p of pieces) p.to = Math.min(1, Math.max(0, (end - p.top) / p.room));
      jump.classList.toggle("show", scrollY > innerHeight * 0.7 && end < rsvpTop + 200);
      if (!moving) { before = performance.now(); moving = requestAnimationFrame(glide); }
    };
    const measure = () => {
      const page = root.scrollHeight;
      for (const p of pieces) {
        p.top = 0;
        for (let n = p.el; n; n = n.offsetParent) p.top += n.offsetTop;
        p.room = Math.min(innerHeight * 0.55, page - p.top);
      }
      rsvpTop = $("rsvp").offsetTop;
      place();
    };
    new ResizeObserver(measure).observe(document.body);
    addEventListener("resize", measure);
    addEventListener("scroll", place, { passive: true });
  }
}

$("wear").innerHTML = [
  ["tankini", "2-piece tankini"], ["twopiece", "2-piece swimsuit"], ["onepiece", "1-piece swimsuit"], ["religious", "Religious swimwear"], ["swimdiaper", "Swimmers diaper"],
  ["trunks", "Swim trunks"], ["longtrunks", "Long swim trunks"], ["shorttrunks", "Short swim trunks"], ["jammers", "Swim jammers"], ["board", "Board shorts"],
  ["basketball", "Basketball shorts"], ["dryfit", "Dry fit shirt"], ["shortrash", "Short-sleeve rash guard"], ["longrash", "Long-sleeve rash guard"],
].map(([file, label]) => `<li><img src="img/wear-${file}.webp" alt="" width="104" height="104">${label}</li>`).join("");

$("see-maps").onclick = () => $("maps").showModal();
for (const d of document.querySelectorAll("dialog")) d.addEventListener("click", (e) => { if (e.target === d) d.close(); });

// RSVP. Each name keeps its own id on this device: saving a name again updates that
// answer, and a different name is always a new guest.
let ids = {};
try { ids = JSON.parse(localStorage.getItem("rsvp-ids")) || {}; } catch {}
const keyOf = (name) => name.toLowerCase().replace(/\s+/g, " ");
function idFor(name) {
  const key = keyOf(name);
  if (!Object.hasOwn(ids, key)) ids[key] = crypto.randomUUID();
  try { localStorage.setItem("rsvp-ids", JSON.stringify(ids)); } catch {}
  return ids[key];
}
// Someone a guest brings gets a line of their own, "Maria (with Juan)", so the totals count heads.
// This device remembers that name, so the line turns to Not going if the guest's answer changes.
let brought = {};
try { brought = JSON.parse(localStorage.getItem("rsvp-brought")) || {}; } catch {}
async function saveRsvp(name, going, plus) {
  const key = keyOf(name), extra = plus || brought[key];
  const asks = [askServer({ action: "rsvp", id: idFor(name), name, going })];
  if (extra) {
    brought[key] = extra;
    try { localStorage.setItem("rsvp-brought", JSON.stringify(brought)); } catch {}
    // The guest list takes names up to 60 characters
    const line = `${extra} (with ${name.slice(0, 52 - extra.length).trim()})`;
    asks.push(askServer({ action: "rsvp", id: idFor(`${name} +1`), name: line, going: Boolean(plus) }));
  }
  await Promise.all(asks);
}

const form = $("form");
function showPlus() {
  $("plus-one").hidden = form.elements.going.value === "no";
  $("plus-field").hidden = !$("bringing").checked;
}
form.onchange = showPlus;
$("bringing").onclick = () => { showPlus(); if ($("bringing").checked) $("plus").focus(); };
form.onsubmit = async (e) => {
  e.preventDefault();
  const name = $("guest").value.trim();
  const pick = form.elements.going.value;
  $("guest").setAttribute("aria-invalid", String(!name));
  if (!name) { $("error").textContent = "Type the guest’s name first."; $("guest").focus(); return; }
  if (!pick) { $("error").textContent = "Choose Going or Not going."; return; }
  const plus = pick === "yes" && $("bringing").checked ? $("plus").value.trim().replace(/\s+/g, " ") : "";
  const noPlus = pick === "yes" && $("bringing").checked && !plus;
  $("plus").setAttribute("aria-invalid", String(noPlus));
  if (noPlus) { $("error").textContent = "Type the name of the person you’re bringing."; $("plus").focus(); return; }
  $("error").textContent = "";
  $("save").disabled = true;
  $("save").textContent = "Saving…";
  try {
    const going = pick === "yes";
    await saveRsvp(name, going, plus);
    $("sent-title").textContent = going ? "You’re on the team!" : "Response sent";
    $("sent-text").textContent = going
      ? `${plus ? `${name} and ${plus}` : name}, your response was sent: Going. See you on January 27 at 4 PM.`
      : `${name}, your response was sent: Not going. We’ll miss you at the party.`;
    $("sent").returnValue = "";
    $("sent").showModal();
    if (going) dispatchEvent(new Event("celebrate"));
  } catch (err) {
    $("error").textContent = err.message;
  } finally {
    $("save").disabled = false;
    $("save").textContent = "Save";
  }
};
$("sent").onclose = () => {
  if ($("sent").returnValue !== "another") return;
  form.reset();
  showPlus();
  $("guest").focus();
};
