// Azymute — scripts communs

// 1. Mise à l'échelle : la maquette fait 1440 px de large,
//    on l'adapte à la largeur de la fenêtre.
(function () {
  const canvas = document.querySelector(".canvas");
  if (!canvas) return;
  function ajuster() {
    canvas.style.zoom = document.documentElement.clientWidth / 1440;
  }
  ajuster();
  window.addEventListener("resize", ajuster);
})();

// 2. Page Cours : filtres de catégories et de discipline
(function () {
  const filtresCat = document.querySelectorAll("[data-filtre-cat]");
  const filtresDisc = document.querySelectorAll("[data-filtre-disc]");
  if (!filtresCat.length) return;

  let categorie = "tout";
  // Au chargement : tout est affiché, comme dans la maquette
  // (la puce « Skate » y est en bleu mais les lignes longboard restent visibles).
  let discipline = "";

  function appliquer() {
    document.querySelectorAll("[data-section]").forEach((section) => {
      const visibleCat = categorie === "tout" || section.dataset.section === categorie;
      let lignesVisibles = 0;
      section.querySelectorAll("[data-disc]").forEach((ligne) => {
        const d = ligne.dataset.disc;
        const ok = !discipline || d === "" || d === discipline;
        ligne.hidden = !ok;
        if (ok) lignesVisibles++;
      });
      section.hidden = !visibleCat || lignesVisibles === 0;
    });
  }

  filtresCat.forEach((chip) =>
    chip.addEventListener("click", () => {
      categorie = chip.dataset.filtreCat;
      filtresCat.forEach((c) => c.classList.toggle("is-active", c === chip));
      appliquer();
    })
  );

  filtresDisc.forEach((chip) =>
    chip.addEventListener("click", () => {
      // Cliquer sur la discipline active la désélectionne (toutes les disciplines)
      discipline = discipline === chip.dataset.filtreDisc ? "" : chip.dataset.filtreDisc;
      filtresDisc.forEach((c) => c.classList.toggle("is-active", c.dataset.filtreDisc === discipline));
      appliquer();
    })
  );

  appliquer();
})();

// 4. Accueil : carrousel « Activités »
//    Au scroll pendant le survol du texte central (ou au clic / Entrée), l'image de droite passe au centre :
//    Longboard → BMX → Skate → Longboard. Recadrages repris des 3 états du Figma.
(function () {
  const zone = document.getElementById("activites-zone");
  if (!zone) return;
  const cadres = [...document.querySelectorAll("#activites-photos .cadre")];
  const imgs = cadres.map((c) => c.querySelector("img"));
  const titre = document.getElementById("activites-titre");
  const texte = document.getElementById("activites-texte");

  const IMG = {
    skate: { src: "assets/img/activite-1.jpg", alt: "Session de skate au Hangar" },
    longboard: { src: "assets/img/activite-2.jpg", alt: "Riders d'Azymute au skatepark" },
    bmx: { src: "assets/img/activite-3.jpg", alt: "Pratique du BMX" },
  };
  // Pour chaque état : [image, left, top, largeur, hauteur] des cadres gauche / centre / droite
  const ETATS = [
    {
      titre: "Long board",
      texte: "Le longboard (ou longskate) est une forme de skateboard pratiquée sur une planche plus longue et plus stable que celle d’un skateboard classique, équipée de roues plus grandes et souvent de trucks différents pour favoriser la stabilité, le roulage fluide et les virages amples.",
      photos: [["skate", -109, 0, 480, 278], ["longboard", 0, -9, 511, 296], ["bmx", 0, -22, 321, 321]],
    },
    {
      titre: "BMX",
      texte: "Le BMX (« Bicycle Motocross ») est un sport cycliste pratiqué principalement en course sur piste ou en freestyle, avec un vélo compact généralement équipé de roues de 20 pouces. Il est devenu olympique en 2008 pour la Race et en 2020 pour le Freestyle.",
      photos: [["longboard", -66, -9, 511, 296], ["bmx", 0, -117, 511, 511], ["skate", -110, 0, 480, 278]],
    },
    {
      titre: "Skate",
      texte: "Le skateboard est un sport de glisse pratiqué debout sur une planche à quatre roues, utilisée pour se déplacer, franchir des obstacles, réaliser des figures ou descendre une pente. Il est à la fois activité sportive, loisir, art urbain et moyen de déplacement, intégrées aux JO de Tokyo 2020 et Paris 2024.",
      photos: [["bmx", -9, -22, 321, 321], ["skate", 0, -9, 511, 296], ["longboard", -80, 0, 481, 278]],
    },
  ];

  let etat = 0;
  let occupe = false;
  let verrou = 0; // absorbe l'inertie du trackpad juste après un changement
  const DUREE = 450;
  const elements = [...cadres, titre, texte];

  function afficher(e) {
    e.photos.forEach(([nom, l, t, w, h], i) => {
      Object.assign(cadres[i].style, { left: l + "px", top: t + "px", width: w + "px", height: h + "px" });
      imgs[i].src = IMG[nom].src;
      imgs[i].alt = IMG[nom].alt;
    });
    titre.textContent = e.titre;
    texte.textContent = e.texte;
  }

  // sens = 1 : activité suivante (glisse vers la gauche) ; -1 : précédente (vers la droite)
  function aller(sens) {
    if (occupe) return;
    occupe = true;
    etat = (etat + sens + ETATS.length) % ETATS.length;
    const sortie = sens > 0 ? "is-sortie" : "is-sortie-d";
    const entree = sens > 0 ? "is-entree" : "is-entree-g";
    // 1. tout glisse légèrement en s'effaçant (léger décalage entre les éléments)
    elements.forEach((el, i) => { el.style.transitionDelay = i * 40 + "ms"; el.classList.add(sortie); });
    setTimeout(() => {
      // 2. on change le contenu, qui revient depuis l'autre côté
      afficher(ETATS[etat]);
      elements.forEach((el) => { el.classList.remove(sortie); el.classList.add(entree); });
      void zone.offsetWidth; // force le navigateur à prendre en compte la position de départ
      elements.forEach((el) => el.classList.remove(entree));
      setTimeout(() => {
        elements.forEach((el) => (el.style.transitionDelay = ""));
        occupe = false;
        verrou = Date.now() + 350;
      }, DUREE + 200);
    }, DUREE + 120);
  }

  // Souris dans la zone (photo centrale + texte) : la page ne défile jamais.
  // Molette vers le bas = activité suivante, en boucle (Longboard → BMX → Skate → Longboard) ;
  // vers le haut = activité précédente.
  const surMolette = (e) => {
    e.preventDefault();
    if (Math.abs(e.deltaY) < 2 || occupe || Date.now() < verrou) return;
    aller(e.deltaY > 0 ? 1 : -1);
  };
  // zones actives : le texte central et la photo centrale
  zone.addEventListener("wheel", surMolette, { passive: false });
  cadres[1].parentElement.addEventListener("wheel", surMolette, { passive: false });

  // Écrans tactiles et clavier : un toucher / Entrée passe à l'activité suivante
  zone.addEventListener("click", () => aller(1));
  zone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aller(1); }
    if (e.key === "ArrowRight") aller(1);
    if (e.key === "ArrowLeft") aller(-1);
  });
})();

// 5. Accueil : section équipe (inspirée de la section « Line up » de kolfest.bermet.design)
//    Souris sur le bloc central, chaque cran de molette (vers le bas) :
//    le centre affiche le portrait du haut à droite, puis les deux colonnes tournent
//    d'une photo et le centre affiche le portrait (désormais) du haut à gauche, etc.
(function () {
  const section = document.getElementById("equipe");
  if (!section) return;
  const pisteG = document.getElementById("equipe-gauche");
  const pisteD = document.getElementById("equipe-droite");
  const centre = document.getElementById("equipe-centre");
  const cadreCentre = centre.querySelector(".cadre");
  const imgCentre = cadreCentre.querySelector("img");
  const nomCentre = centre.querySelector(".equipe__js-nom");
  const presaCentre = centre.querySelector(".equipe__js-presa");

  // Présentations : seule celle de Jean-Simon existe dans la maquette,
  // les autres sont à remplacer par les vrais textes.
  const M = {
    js: { nom: "Jean-Simon Chauvet", poste: "Président", photo: "assets/img/equipe-jean-simon.png", grande: "assets/img/equipe-js-grand.png",
      presa: "Président de l’asso, pratiquant depuis 1987 j’ai été coach, secrétaire puis président. Je forme aujourd’hui les moniteurs skate du Hangar." },
    stephane: { nom: "Stéphane Duchamps", poste: "Coach", photo: "assets/img/equipe-stephane.png", presa: "Coach au Hangar. Présentation à venir." },
    samuel: { nom: "Samuel Ronnais", poste: "Équipe Azymute", photo: "assets/img/equipe-samuel.png", presa: "Membre de l’équipe Azymute. Présentation à venir." },
    martin: { nom: "Martin Pastier", poste: "Coach", photo: "assets/img/equipe-martin.png", presa: "Coach au Hangar. Présentation à venir." },
    olivier: { nom: "Olivier Tulas", poste: "Coach", photo: "assets/img/equipe-olivier.png", presa: "Coach au Hangar. Présentation à venir." },
    tete6: { nom: "Équipe Azymute", poste: "", photo: "assets/img/equipe-tete6.png", presa: "Membre de l’équipe Azymute. Présentation à venir." },
  };
  const GAUCHE = ["js", "stephane", "samuel"];
  const DROITE = ["martin", "olivier", "tete6"];
  const PAS = 286;        // hauteur d'un portrait + espace dans une colonne
  const ETAPES = 6;       // JS → Martin → (tour) Stéphane → Olivier → (tour) Samuel → tête 6 → (tour) JS

  // État affiché : nombre de tours des colonnes et personne au centre
  let tours = 0, etapeAffichee = 0, cible = 0, occupe = false;

  const etatDe = (k) => {
    const t = Math.floor(k / 2);
    return { tours: t, centre: k % 2 === 0 ? GAUCHE[t % 3] : DROITE[t % 3] };
  };

  function remplir(piste, liste, t, centreId) {
    piste.innerHTML = [0, 1, 2, 3].map((i) => {
      const id = liste[(t + i) % 3], m = M[id];
      return `<div class="membre${id === centreId ? " is-centre" : ""}">
        <div class="membre__photo"><img src="${m.photo}" alt="${m.nom}"></div>
        <span class="membre__nom">${m.nom}</span>${m.poste ? `<span class="membre__poste">${m.poste}</span>` : ""}
      </div>`;
    }).join("");
  }
  function colonnes(t, centreId) { remplir(pisteG, GAUCHE, t, centreId); remplir(pisteD, DROITE, t, centreId); }

  function afficherCentre(id) {
    const m = M[id];
    cadreCentre.classList.toggle("is-portrait", !m.grande);
    imgCentre.src = m.grande || m.photo;
    imgCentre.alt = m.nom;
    nomCentre.textContent = m.nom;
    presaCentre.textContent = m.presa;
  }

  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

  // Rotation animée des deux colonnes d'une photo (sens 1 : vers le haut)
  async function tourner(sens, centreId) {
    const pistes = [pisteG, pisteD];
    if (sens > 0) {
      pistes.forEach((p) => { p.classList.add("is-roule"); p.style.transform = `translateY(-${PAS}px)`; });
      await attendre(720);
      tours += 1;
    } else {
      tours -= 1;
      colonnes(tours, centreId);
      pistes.forEach((p) => { p.classList.remove("is-roule"); p.style.transform = `translateY(-${PAS}px)`; });
      void pisteG.offsetWidth;
      pistes.forEach((p) => { p.classList.add("is-roule"); p.style.transform = "translateY(0)"; });
      await attendre(720);
    }
    pistes.forEach((p) => { p.classList.remove("is-roule"); p.style.transform = "translateY(0)"; });
    colonnes(tours, centreId);
  }

  async function changerCentre(id) {
    centre.classList.add("is-change");
    await attendre(350);
    afficherCentre(id);
    centre.classList.remove("is-change");
    await attendre(300);
  }

  // Avance d'une étape à la fois vers l'étape voulue par le scroll
  async function avancer() {
    if (occupe) return;
    occupe = true;
    while (etapeAffichee !== cible) {
      const sens = cible > etapeAffichee ? 1 : -1;
      const suivant = etatDe(etapeAffichee + sens);
      if (suivant.tours !== tours) {
        // les colonnes tournent, puis le centre prend le portrait du haut à gauche
        await Promise.all([tourner(suivant.tours - tours, suivant.centre), changerCentre(suivant.centre)]);
      } else {
        await changerCentre(suivant.centre);
      }
      etapeAffichee += sens;
      colonnes(tours, suivant.centre);
    }
    occupe = false;
  }

  // Molette sur le bloc central : la page ne défile plus, chaque cran fait avancer
  // (ou reculer) l'animation d'une étape, en boucle.
  const zone = document.getElementById("equipe-zone");
  let verrou = 0;
  zone.addEventListener("wheel", (e) => {
    // Souris sur le bloc central : la page ne défile jamais, la molette fait tourner
    // l'animation en boucle (l'étape 6 est identique à l'étape 0).
    e.preventDefault();
    if (Math.abs(e.deltaY) < 2 || occupe || Date.now() < verrou) return;
    const sens = e.deltaY > 0 ? 1 : -1;
    if (sens > 0 && etapeAffichee === ETAPES) { etapeAffichee = cible = 0; tours = 0; }
    if (sens < 0 && etapeAffichee === 0) { etapeAffichee = cible = ETAPES; tours = ETAPES / 2; }
    cible += sens;
    avancer().then(() => (verrou = Date.now() + 300));
  }, { passive: false });
  // Clavier (flèches) et tactile (toucher = étape suivante, en boucle)
  zone.addEventListener("keydown", (e) => {
    if (occupe) return;
    if ((e.key === "ArrowDown" || e.key === "ArrowRight") && cible < ETAPES) { e.preventDefault(); cible++; avancer(); }
    if ((e.key === "ArrowUp" || e.key === "ArrowLeft") && cible > 0) { e.preventDefault(); cible--; avancer(); }
  });
  zone.addEventListener("click", () => { if (!occupe) { cible = cible < ETAPES ? cible + 1 : 0; avancer(); } });

  colonnes(0, "js");
})();
// 6. Page Histoire : les images et les textes apparaissent en douceur au fil du scroll
(function () {
  const page = document.querySelector(".canvas--histoire");
  if (!page || !("IntersectionObserver" in window)) return;
  const elements = [...page.querySelectorAll("main .date, main .recit, main .photo")];
  page.classList.add("js-apparition");

  const obs = new IntersectionObserver((entrees) => {
    // les éléments qui entrent ensemble arrivent l'un après l'autre, de haut en bas
    const nouveaux = entrees.filter((e) => e.isIntersecting).map((e) => e.target)
      .sort((a, b) => a.offsetTop - b.offsetTop || a.offsetLeft - b.offsetLeft);
    nouveaux.forEach((el, i) => {
      el.style.setProperty("--delai", i * 140 + "ms");
      el.classList.add("is-visible");
      obs.unobserve(el);
    });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });

  elements.forEach((el) => obs.observe(el));
})();

// 3. Formulaire de contact (pas encore relié à un serveur)
(function () {
  const form = document.querySelector(".contact-form");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const msg = form.querySelector(".contact-form__merci");
    msg.hidden = false;
    form.reset();
  });
})();
