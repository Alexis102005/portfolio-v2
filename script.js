/* ============================================================
   script.js — Portfolio Alexis
   1. Stats GitHub réelles (logique d'origine du dépôt portfolio-v2)
   2. Prologue : fondu des lignes de texte au scroll
   3. Hero : ouverture (boule → éclat → photo → texte tapé → dock)
   4. Coffre aux projets + parchemins (modale)
   5. Révélations au scroll, menu mobile
   ============================================================ */

/* ------------------------------------------------------------
   1. STATS GITHUB — logique d'origine, rendue en cartes
   ------------------------------------------------------------ */
const USERNAME = "Alexis102005";
const statsList = document.querySelector("#stats");
const statsTotal = document.querySelector("#stats-total-text");

const LANG_META = {
  JavaScript: { icon: "i-terminal", desc: "Cœur de mes projets web" },
  HTML: { icon: "i-layout", desc: "Structure des pages" },
  CSS: { icon: "i-layers", desc: "Mise en forme et styles" },
  C: { icon: "i-code", desc: "Bases et exercices système" },
  TypeScript: { icon: "i-layers", desc: "Typage et fiabilité" },
  Python: { icon: "i-terminal", desc: "Scripts et automatisation" }
};

function renderMessage(message) {
  const ligne = document.createElement("li");
  ligne.className = "stats-loading";
  ligne.textContent = message;
  statsList.append(ligne);
}

async function getRepos() {
  try {
    const response = await fetch(`https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner`);
    if (!response.ok) {
      renderMessage("Limite de requêtes GitHub atteinte pour cette heure. Recharge la page un peu plus tard.");
      if (statsTotal) statsTotal.textContent = "Stats indisponibles pour le moment";
      console.log("Github number limit request by hour reached");
      return;
    }
    const repos = await response.json();
    const totals = {};
    let somme = 0;
    let pourcentage = 0;

    for (const repo of repos) {
      const res = await fetch(repo.languages_url);
      const languages = await res.json();
      console.log(repo.name, languages);
      for (const language in languages) {
        totals[language] = (totals[language] || 0) + languages[language];
      }
    }
    console.log(totals);
    for (const language in totals) {
      somme = somme + totals[language];
    }
    console.log("total d'octects de code:", somme);

    statsList.innerHTML = "";
    const classement = Object.entries(totals);
    classement.sort((a, b) => b[1] - a[1]);
    let nbLangages = 0;

    for (const paire of classement) {
      const language = paire[0];
      pourcentage = (totals[language] / somme) * 100;
      console.log("le pourcentage de", language, "est de", pourcentage.toFixed(1), "%");
      if (pourcentage >= 1) {
        nbLangages++;
        const meta = LANG_META[language] || { icon: "i-code", desc: "Langage de mes dépôts" };
        const card = document.createElement("li");
        card.className = "stat-card";
        card.style.animationDelay = `${nbLangages * 60}ms`;
        card.innerHTML = `
          <div class="stat-top">
            <span class="stat-chip"><svg class="ic"><use href="#${meta.icon}"/></svg></span>
            <span class="stat-tag">LANGAGE</span>
          </div>
          <h3 class="stat-name"></h3>
          <p class="stat-pct"></p>
          <div class="stat-bar"><div class="stat-bar-fill"></div></div>
          <p class="stat-desc"></p>`;
        card.querySelector(".stat-name").textContent = language;
        card.querySelector(".stat-pct").textContent =
          pourcentage.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";
        card.querySelector(".stat-bar-fill").style.width = Math.min(100, pourcentage) + "%";
        card.querySelector(".stat-desc").textContent = meta.desc;
        statsList.append(card);
      }
    }

    if (statsTotal) {
      statsTotal.textContent =
        `${repos.length} dépôts publics · ${nbLangages} langages · ` +
        `${somme.toLocaleString("fr-FR")} octets de code`;
    }
  } catch (err) {
    console.error(err);
    statsList.innerHTML = "";
    renderMessage("Impossible de charger les stats GitHub pour le moment.");
    if (statsTotal) statsTotal.textContent = "Stats indisponibles pour le moment";
  }
}
if (statsList) getRepos();

/* ------------------------------------------------------------
   2. PROLOGUE — les lignes s'allument au fil du scroll
   ------------------------------------------------------------ */
(function prologueText() {
  const prologue = document.getElementById("prologue");
  const quote = document.getElementById("prologue-quote");
  const label = document.getElementById("prologue-label");
  const hint = document.getElementById("prologue-hint");
  if (!prologue || !quote) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lines = Array.from(quote.querySelectorAll("p"));

  // Découpe chaque ligne en mots : chaque mot monte et s'allume au fil du scroll
  const words = [];
  lines.forEach((line) => {
    const host = line.querySelector("span") || line;
    const parts = host.textContent.trim().split(/\s+/);
    host.textContent = "";
    parts.forEach((word, i) => {
      const s = document.createElement("span");
      s.className = "pw";
      s.textContent = word;
      host.append(s);
      if (i < parts.length - 1) host.append(document.createTextNode(" "));
      words.push(s);
    });
  });
  if (reduceMotion) words.forEach((w) => (w.style.opacity = 1));

  let ticking = false;

  function update() {
    ticking = false;
    const total = prologue.offsetHeight - window.innerHeight;
    const p = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;

    if (label) label.style.opacity = (0.95 - p * 0.85).toFixed(3);
    if (hint) hint.style.opacity = Math.max(0, 0.9 - p * 2.4).toFixed(3);
    if (reduceMotion) return;

    // La citation glisse vers le haut quand on descend
    quote.style.transform = `translate3d(0, ${(-p * 56).toFixed(1)}px, 0)`;

    // Les mots ne restent pas fixes : ils montent et s'allument un par un
    const n = words.length || 1;
    words.forEach((w, i) => {
      const start = (i / n) * 0.72;
      const local = Math.min(1, Math.max(0, (p - start) / 0.16));
      const ease = local * local * (3 - 2 * local);
      w.style.opacity = (0.42 + 0.58 * ease).toFixed(3);
      w.style.transform = `translate3d(0, ${((1 - ease) * 20).toFixed(1)}px, 0)`;
    });
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  window.addEventListener("resize", update);
  update();

  if (hint) {
    hint.addEventListener("click", () => {
      const hero = document.getElementById("hero");
      if (hero) hero.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    });
  }
})();

/* ------------------------------------------------------------
   3. HERO — séquence d'ouverture + texte tapé
   ------------------------------------------------------------ */
(function heroIntro() {
  const hero = document.getElementById("hero");
  const typedEl = document.getElementById("typed");
  const caret = document.getElementById("caret");
  if (!hero || !typedEl) return;

  const fullText = "Développeur fullstack à Dakar";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let started = false;

  function typeText() {
    if (reduceMotion) {
      typedEl.textContent = fullText;
      if (caret) caret.classList.add("off");
      return;
    }
    let i = 0;
    typedEl.textContent = "";
    const tick = () => {
      i++;
      typedEl.textContent = fullText.slice(0, i);
      if (i < fullText.length) {
        // Petite pause sur les espaces, pour un rythme naturel
        setTimeout(tick, fullText[i] === " " ? 110 : 45);
      } else if (caret) {
        setTimeout(() => caret.classList.add("off"), 1600);
      }
    };
    setTimeout(tick, 1250);
  }

  function start() {
    if (started) return;
    started = true;
    hero.classList.add("play");
    typeText();
  }

  if (reduceMotion) {
    start();
    return;
  }

  // La séquence démarre quand le hero est bien visible (après le prologue)
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
          start();
          io.disconnect();
        }
      });
    }, { threshold: [0.35] });
    io.observe(hero);
  } else {
    start();
  }
})();

/* ------------------------------------------------------------
   4. PROJETS — données, coffre, parchemins
   ------------------------------------------------------------ */
const PROJECTS = [
  {
    num: "01", name: "Waxit", category: "E-COMMERCE", icon: "i-cart",
    desc: "Boutique en ligne pensée pour les vendeurs de Dakar : catalogue, panier et paiement mobile.",
    difficulties: [
      "Paiement mobile et confirmations fiables",
      "Catalogue rapide même en 3G",
      "Suivi des commandes côté vendeur"
    ],
    stack: ["React", "Node.js", "TypeScript", "PostgreSQL", "Wave API"],
    links: [
      { icon: "i-code", label: "GitHub — voir le dépôt", href: "#" },
      { icon: "i-globe", label: "Site — waxit.sn", href: "#" }
    ]
  },
  {
    num: "02", name: "Teranga Pay", category: "FINTECH", icon: "i-credit-card",
    desc: "Portefeuille virtuel pour envoyer et recevoir de l’argent entre proches, sans friction.",
    difficulties: [
      "Sécuriser les transactions et les soldes",
      "Webhooks de paiement sans doublons",
      "Interface lisible pour tous les âges"
    ],
    stack: ["React", "Node.js", "PostgreSQL", "Redis", "Stripe"],
    links: [
      { icon: "i-code", label: "GitHub — voir le dépôt", href: "#" },
      { icon: "i-globe", label: "Site — app.terangapay.sn", href: "#" }
    ]
  },
  {
    num: "03", name: "Ndiago", category: "DASHBOARD", icon: "i-chart",
    desc: "Tableau de bord qui transforme les ventes et la livraison en décisions claires.",
    difficulties: [
      "Agréger des données de sources différentes",
      "Graphiques rapides sur gros volumes",
      "Droits et rôles par équipe"
    ],
    stack: ["React", "TypeScript", "Node.js", "PostgreSQL", "Recharts"],
    links: [
      { icon: "i-code", label: "GitHub — voir le dépôt", href: "#" },
      { icon: "i-globe", label: "Site — ndiago.sn", href: "#" }
    ]
  },
  {
    num: "04", name: "Sunu Learn", category: "EDTECH", icon: "i-bookmark",
    desc: "Plateforme de cours courts pour apprendre le code depuis son téléphone, même hors ligne.",
    difficulties: [
      "Mode hors-ligne et reprise de cours",
      "Suivi de progression sans friction",
      "Contenus légers pour mobile"
    ],
    stack: ["React", "Node.js", "TypeScript", "PostgreSQL", "PWA"],
    links: [
      { icon: "i-code", label: "GitHub — voir le dépôt", href: "#" },
      { icon: "i-globe", label: "Site — sunulearn.sn", href: "#" }
    ]
  }
];

(function projects() {
  const stage = document.getElementById("chest-stage");
  const closed = document.getElementById("chest-closed");
  const closeBtn = document.getElementById("chest-close");
  const modal = document.getElementById("parchment");
  if (!stage || !closed) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lastTrigger = null;

  function openChest() {
    if (stage.classList.contains("open")) return;
    stage.classList.add("open");
    closed.setAttribute("aria-hidden", "true");
    closed.tabIndex = -1;
  }
  function closeChest() {
    stage.classList.remove("open", "bursting");
    closed.removeAttribute("aria-hidden");
    closed.tabIndex = 0;
  }

  closed.addEventListener("click", () => {
    if (reduceMotion) {
      openChest();
      return;
    }
    stage.classList.add("bursting");
    closed.classList.add("opening");
    setTimeout(() => {
      closed.classList.remove("opening");
      openChest();
    }, 430);
    setTimeout(() => {
      stage.classList.remove("bursting");
    }, 900);
  });
  if (closeBtn) closeBtn.addEventListener("click", closeChest);

  /* ---------- Parchemin (modale) ---------- */
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function iconUse(id) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ic");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#" + id);
    svg.appendChild(use);
    return svg;
  }

  function fillModal(project) {
    document.getElementById("p-label").textContent = `PROJET ${project.num} / ${project.category}`;
    document.getElementById("p-title").textContent = project.name;
    document.getElementById("p-desc").textContent = project.desc;
    document.getElementById("p-foot").textContent = `PROJET ${project.num} · ${project.name.toUpperCase()}`;
    const badge = document.querySelector("#p-badge-icon");
    if (badge) badge.setAttribute("href", "#" + project.icon);

    const diff = document.getElementById("p-diff");
    diff.innerHTML = "";
    project.difficulties.forEach((d) => diff.append(el("li", "", "•  " + d)));

    const chips = document.getElementById("p-chips");
    chips.innerHTML = "";
    project.stack.forEach((s) => chips.append(el("span", "chip", s)));

    const links = document.getElementById("p-links");
    links.innerHTML = "";
    project.links.forEach((l) => {
      const a = el("a", "paper-link");
      a.href = l.href;
      a.append(iconUse(l.icon), el("span", "", l.label));
      const go = iconUse("i-arrow-up-right");
      go.classList.add("go");
      a.append(go);
      links.append(a);
    });
  }

  function openModal(index, trigger) {
    const project = PROJECTS[index];
    if (!project || !modal) return;
    lastTrigger = trigger || null;
    fillModal(project);
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeEl = modal.querySelector(".paper-close");
    if (closeEl) closeEl.focus();
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    if (lastTrigger) lastTrigger.focus();
  }

  document.querySelectorAll("[data-project]").forEach((btn) => {
    btn.addEventListener("click", () => openModal(Number(btn.dataset.project), btn));
  });
  if (modal) {
    modal.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeModal));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });
  }
})();

/* ------------------------------------------------------------
   5. RÉVÉLATIONS AU SCROLL + MENU MOBILE
   ------------------------------------------------------------ */
(function reveals() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((i) => i.classList.add("visible"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach((i) => io.observe(i));
})();

(function mobileMenu() {
  const burger = document.getElementById("burger");
  const menu = document.getElementById("mobile-menu");
  if (!burger || !menu) return;
  burger.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(open));
  });
  menu.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      menu.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
    })
  );
})();
