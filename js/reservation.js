// =========================================================
// Azymute — parcours de réservation (étapes 2, 3 et validation)
// Démo : aucune donnée n'est envoyée, aucun paiement n'est fait.
// =========================================================
(function () {
  "use strict";

  // ---------- Données ----------
  // Horaires d'ouverture du Hangar (cf. page Cours) : jour (0 = dimanche) -> [début, fin]
  const OUVERTURE = { 1: ["18:30", "21:30"], 4: ["18:30", "21:30"] };
  const FERIES = ["12-25", "01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11"];

  // Vacances scolaires zone B (Nantes) — dates indicatives, à vérifier
  // sur le calendrier officiel de l'Éducation nationale.
  const VACANCES = [
    { nom: "Vacances de Noël", debut: "2026-12-19", fin: "2027-01-03" },
    { nom: "Vacances d'hiver", debut: "2027-02-13", fin: "2027-02-28" },
    { nom: "Vacances de printemps", debut: "2027-04-10", fin: "2027-04-25" },
    { nom: "Vacances d'été", debut: "2027-07-03", fin: "2027-07-31" },
  ];

  const GROUPES_ENFANTS = [
    { id: "n1", jour: "MER", horaire: "13h45 – 14h45", label: "Skate · Niveau 1", niveaux: ["Niveau 1"] },
    { id: "n23", jour: "MER", horaire: "15h00 – 16h00", label: "Skate · Niveaux 2 et 3", niveaux: ["Niveau 2", "Niveau 3"] },
    { id: "n4", jour: "MER", horaire: "16h15 – 17h15", label: "Skate · Niveau 4", niveaux: ["Niveau 4"] },
    { id: "n56", jour: "MER", horaire: "17h30 – 18h30", label: "Skate · Niveaux 5–6", niveaux: ["Niveaux 5–6"] },
  ];
  const GROUPES_ADULTES = [
    { id: "a1", jour: "MER", horaire: "19h30 – 20h30", label: "Skate · Niveau 1", niveaux: ["Niveau 1"] },
    { id: "a2", jour: "MER", horaire: "20h45 – 21h45", label: "Skate · Niveau 2", niveaux: ["Niveau 2"] },
  ];

  const PRESTATIONS = {
    "session-libre-skate": { nom: "Session libre skate", type: "ponctuel", disc: "skate", duree: 60, prix: 5, detail: "1h  ·  5 € en ligne (6 € sur place)", adhesion: true, aide: "En ligne, le créneau coûte 5 € au lieu de 6 € sur place." },
    "session-libre-longboard": { nom: "Session libre longboard", type: "ponctuel", disc: "longboard", duree: 60, prix: 5, detail: "1h  ·  5 € en ligne (6 € sur place)", adhesion: true, aide: "En ligne, le créneau coûte 5 € au lieu de 6 € sur place." },
    "essai-skate": { nom: "Séance d’essai skate", type: "ponctuel", disc: "skate", duree: 30, prix: null, detail: "30 min  ·  encadrée par un moniteur diplômé", aide: "Idéal pour découvrir avant de s’inscrire à l’année." },
    "essai-longboard": { nom: "Séance d’essai longboard", type: "ponctuel", disc: "longboard", duree: 30, prix: null, detail: "30 min  ·  encadrée par un moniteur diplômé", aide: "Idéal pour découvrir avant de s’inscrire à l’année." },
    "cours-enfants": { nom: "Cours enfants skate", type: "annuel", disc: "skate", prix: 290, public: "enfant", detail: "7–16 ans  ·  1h / semaine  ·  290 € / an  ·  licence incluse", niveaux: ["Niveau 1", "Niveau 2", "Niveau 3", "Niveau 4", "Niveaux 5–6"], groupes: GROUPES_ENFANTS, intro: "Les cours ont lieu chaque mercredi, hors vacances scolaires. 12 élèves maximum par groupe." },
    "cours-adultes": { nom: "Cours adultes skate", type: "annuel", disc: "skate", prix: 300, public: "adulte", detail: "+17 ans  ·  1h / semaine  ·  300 € / an  ·  licence incluse", niveaux: ["Niveau 1", "Niveau 2"], groupes: GROUPES_ADULTES, intro: "Les cours ont lieu chaque mercredi soir, hors vacances scolaires. 12 élèves maximum par groupe." },
    "cours-longboard": { nom: "Cours longboard", type: "annuel", disc: "longboard", prix: null, detail: "Public et horaires à confirmer  ·  licence incluse", niveaux: [], groupes: [], intro: "Les créneaux longboard ne sont pas encore fixés : envoyez votre pré-inscription, l’asso vous recontacte avec les horaires." },
    "stage-1": { nom: "Stage 1 matinée", type: "stage", disc: "skate", jours: 1, prix: 40, detail: "Niveau 1  ·  9h30–12h30  ·  7–17 ans" },
    "stage-2": { nom: "Stage 2 matinées", type: "stage", disc: "skate", jours: 2, prix: 80, detail: "Niveaux 2–3  ·  2 matinées consécutives  ·  7–17 ans" },
    "stage-3": { nom: "Stage 3 matinées", type: "stage", disc: "skate", jours: 3, prix: 100, detail: "Niveaux 3–4  ·  3 matinées consécutives  ·  7–17 ans" },
    "adhesion": { nom: "Adhésion annuelle", type: "produit", prix: 15, detail: "Du 1er août 2026 au 31 juillet 2027" },
    "licence": { nom: "Licence simple", type: "produit", prix: 70, detail: "1 an  ·  certificat médical à fournir", certificat: true },
  };

  const LIBELLE_ETAPE2 = { ponctuel: "Options & date", annuel: "Options & groupe", stage: "Options & dates", produit: "Options" };

  // ---------- Utilitaires dates ----------
  const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const JOURS_COURTS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
  const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const MOIS_LONGS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const depuisIso = (s) => { const [y, m, j] = s.split("-").map(Number); return new Date(y, m - 1, j); };
  const ajouterJours = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
  const minutes = (h) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
  const heure = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const dateCourte = (d) => `${JOURS_COURTS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`;
  const dateLongue = (d) => { const j = JOURS[d.getDay()]; return `${j.charAt(0).toUpperCase() + j.slice(1)} ${d.getDate()} ${MOIS[d.getMonth()]}`; };
  const euros = (n) => `${n} €`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const maintenant = new Date();
  const aujourdhui = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());

  function estFerie(d) { return FERIES.includes(`${pad(d.getMonth() + 1)}-${pad(d.getDate())}`); }
  function estOuvert(d) { return !!OUVERTURE[d.getDay()] && !estFerie(d) && d >= aujourdhui; }

  // Créneau « complet » : pseudo-aléatoire mais stable pour une date donnée
  function estComplet(d, h) {
    let x = 0; const s = iso(d) + h;
    for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) % 997;
    return x % 5 === 0;
  }

  function creneauxDuJour(d, duree) {
    const o = OUVERTURE[d.getDay()];
    if (!o || !estOuvert(d)) return null;
    const liste = [];
    for (let m = minutes(o[0]); m + duree <= minutes(o[1]); m += 30) {
      const h = heure(m);
      const passe = iso(d) === iso(aujourdhui) && m <= maintenant.getHours() * 60 + maintenant.getMinutes();
      liste.push({ h, dispo: !passe && !estComplet(d, h) });
    }
    return liste;
  }

  function aDesCreneaux(d, duree) { const l = creneauxDuJour(d, duree); return !!l && l.some((c) => c.dispo); }

  function estJourOuvre(d) { const j = d.getDay(); return j !== 0 && j !== 6 && !estFerie(d); }

  // Dates de début possibles pour un stage de N matinées consécutives
  function datesDeStage(n) {
    return VACANCES.map((v) => {
      const fin = depuisIso(v.fin); const dates = [];
      for (let d = depuisIso(v.debut); d <= fin; d = ajouterJours(d, 1)) {
        if (d <= aujourdhui || !estJourOuvre(d)) continue;
        const jours = [d];
        let c = d;
        while (jours.length < n) { c = ajouterJours(c, 1); if (c > fin || !estJourOuvre(c)) break; jours.push(c); }
        if (jours.length === n) dates.push(jours);
      }
      return { nom: v.nom, dates };
    }).filter((p) => p.dates.length);
  }

  // ---------- État ----------
  const id = new URLSearchParams(location.search).get("p");
  const P = PRESTATIONS[id];
  const etat = {
    etape: 2,
    options: {},           // id option -> true/false
    adhesion: "deja",      // radio adhésion
    date: null, heure: null,
    debutSemaine: aujourdhui,
    calOuvert: false, calMois: new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), 1),
    niveau: null,
    stage: null,           // index "periode-date"
    certificat: null,      // nom du fichier
    infos: null,
  };

  const $vue = document.getElementById("vue");
  const $recap = document.getElementById("recap");
  const $etapes = document.getElementById("etapes");

  // ---------- Options par type de prestation ----------
  function groupesOptions() {
    const planche = P && P.disc === "longboard" ? "Longboard complet" : "Skateboard complet";
    const location = (contexte) => ({
      titre: "Location de matériel", type: "checkbox",
      items: [
        { id: "loc-planche", nom: planche, desc: contexte, prix: null, recap: `Location ${P.disc === "longboard" ? "longboard" : "skateboard"}` },
        { id: "loc-casque", nom: "Casque", desc: "Obligatoire pour les moins de 18 ans (à confirmer)", prix: null, recap: "Location casque" },
        { id: "loc-protections", nom: "Protections", desc: "Genouillères, coudières, poignets", prix: null, recap: "Location protections" },
      ],
    });
    const adhesionRadio = {
      titre: "Adhésion annuelle", type: "radio", name: "adhesion",
      items: [
        { id: "deja", nom: "J’ai déjà une adhésion à jour", desc: "Vérifiée à l’accueil", prix: "" },
        { id: "ajout", nom: "Ajouter l’adhésion 2026–2027", desc: "Valable du 1er août 2026 au 31 juillet 2027", prix: 15, recap: "Adhésion annuelle" },
      ],
    };
    if (P.type === "ponctuel") {
      const g = [location("Pour la durée de la séance")];
      g.push({
        titre: "À la suite", type: "checkbox",
        items: [P.adhesion
          ? { id: "suite-session", nom: "Ajouter une 2e heure de session libre", desc: "Enchaînez directement sur le créneau suivant", prix: 5, recap: "Session libre (2e heure)" }
          : { id: "suite-session", nom: "Ajouter une session libre à la suite", desc: `1h de ${P.disc} en autonomie après la séance · adhésion requise`, prix: 5, recap: "Session libre à la suite" }],
      });
      if (P.adhesion) g.push(adhesionRadio);
      return g;
    }
    if (P.type === "stage") return [location("Pour toute la durée du stage"), adhesionRadio];
    if (P.type === "annuel") return [{
      titre: null, type: "checkbox",
      items: [
        { id: "licence", nom: "Licence", desc: "Incluse dans le forfait", prix: "Incluse", fixe: true, recap: "Licence" },
        { id: "adhesion-an", nom: "Adhésion annuelle 2026–2027", desc: "Obligatoire pour accéder au Hangar (à confirmer si incluse)", prix: 15, defaut: true, recap: "Adhésion annuelle" },
        { id: "loc-annee", nom: "Location de matériel à l’année", desc: "Skateboard + casque", prix: null, recap: "Location à l’année" },
      ],
    }];
    if (id === "adhesion") return [{
      titre: "Compléter ma commande", type: "checkbox",
      items: [{ id: "plus-licence", nom: "Ajouter la licence simple", desc: "1 an · certificat médical à fournir", prix: 70, recap: "Licence simple" }],
    }];
    return [{
      titre: "Compléter ma commande", type: "checkbox",
      items: [{ id: "plus-adhesion", nom: "Ajouter l’adhésion annuelle 2026–2027", desc: "Obligatoire pour rouler au Hangar et accéder aux stages", prix: 15, recap: "Adhésion annuelle" }],
    }];
  }

  // Valeurs par défaut (cases cochées d'office)
  function initOptions() {
    groupesOptions().forEach((g) => g.items.forEach((it) => { if (it.fixe || it.defaut) etat.options[it.id] = true; }));
  }

  function besoinCertificat() { return P.type === "annuel" || P.certificat || etat.options["plus-licence"]; }

  // ---------- Récapitulatif ----------
  function groupeChoisi() {
    if (!P.groupes || !etat.niveau) return null;
    return P.groupes.find((g) => g.niveaux.includes(etat.niveau)) || null;
  }

  function lignesRecap() {
    const lignes = [];
    let nom = P.nom; if (P.type === "annuel" && etat.niveau) nom += ` · ${etat.niveau.replace("Niveau ", "Niv. ").replace("Niveaux ", "Niv. ")}`;
    lignes.push({ label: nom, prix: P.prix });
    // Date / créneau
    if (P.type === "ponctuel" && etat.date) {
      const d = depuisIso(etat.date);
      const duree = P.duree + (etat.options["suite-session"] ? 60 : 0);
      lignes.push({ label: etat.heure ? `${dateLongue(d)} · ${etat.heure} – ${heure(minutes(etat.heure) + duree)}` : `${dateLongue(d)} · choisissez un horaire`, doux: true });
    }
    if (P.type === "annuel" && groupeChoisi()) lignes.push({ label: `Mercredi ${groupeChoisi().horaire.replace(" – ", " – ")}`, doux: true });
    if (P.type === "stage" && etat.stage) {
      const j = stageChoisi();
      lignes.push({ label: j.length > 1 ? `Du ${dateCourte(j[0])} au ${dateCourte(j[j.length - 1])} · 9h30–12h30` : `${dateLongue(j[0])} · 9h30–12h30`, doux: true });
    }
    // Options
    groupesOptions().forEach((g) => g.items.forEach((it) => {
      const coche = g.type === "radio" ? etat.adhesion === it.id : etat.options[it.id];
      if (coche && it.recap) lignes.push({ label: it.recap, prix: it.prix });
    }));
    return lignes;
  }

  function total(lignes) {
    let somme = 0, inconnu = false;
    lignes.forEach((l) => { if (!("prix" in l)) return; if (typeof l.prix === "number") somme += l.prix; else if (l.prix === null) inconnu = true; });
    return { somme, inconnu };
  }

  function affichePrix(p) { return p === null ? "— €" : typeof p === "number" ? euros(p) : p; }

  function etapeValide() {
    if (P.type === "ponctuel") return !!(etat.date && etat.heure);
    if (P.type === "annuel") return P.niveaux.length === 0 || !!etat.niveau;
    if (P.type === "stage") return !!etat.stage;
    return true;
  }

  function messageAide() {
    if (etapeValide()) return P.type === "annuel"
      ? "Saison de septembre à juin. Votre place est confirmée par l’asso après réception du certificat médical."
      : (P.aide || "Vous pourrez vérifier votre commande à l’étape suivante.");
    if (P.type === "ponctuel") return etat.date ? "Choisissez un horaire pour continuer." : "Choisissez une date et un horaire pour continuer.";
    if (P.type === "annuel") return "Choisissez le niveau du rider pour continuer.";
    return "Choisissez vos dates de stage pour continuer.";
  }

  function renderRecap() {
    const lignes = lignesRecap();
    const t = total(lignes);
    const libelleTotal = P.type === "annuel" ? "Total annuel" : "Total";
    const valeurTotal = t.inconnu ? (t.somme ? `${euros(t.somme)} + options` : "À définir") : euros(t.somme);
    const cta = etat.etape === 2 ? "Continuer" : P.type === "annuel" ? "Envoyer ma pré-inscription" : P.type === "produit" ? "Valider ma commande" : "Confirmer la réservation";
    const valide = etat.etape === 3 || etapeValide();
    $recap.innerHTML = `
      <h2>Récapitulatif</h2>
      ${lignes.map((l) => `<div class="recap__ligne${l.doux ? " is-doux" : ""}"><span>${esc(l.label)}</span>${"prix" in l ? `<b>${affichePrix(l.prix)}</b>` : ""}</div>`).join("")}
      <div class="trait"></div>
      <div class="recap__total"><span>${libelleTotal}</span><span>${valeurTotal}</span></div>
      <button class="btn-plein" id="cta" ${valide ? "" : "disabled"}>${cta}</button>
      <p class="recap__aide${valide ? "" : " is-alerte"}">${etat.etape === 3 ? "Vérifiez vos informations avant de valider." : messageAide()}</p>`;
    document.getElementById("cta").addEventListener("click", () => {
      if (etat.etape === 2) allerEtape(3);
      else document.getElementById("form-infos").requestSubmit();
    });
  }

  // ---------- Étapes ----------
  function renderEtapes() {
    const lib2 = LIBELLE_ETAPE2[P.type];
    const e = etat.etape;
    $etapes.innerHTML = `
      <li class="is-fait"><a href="cours.html#reserver" class="etapes__num" aria-label="Revenir au choix de la prestation">✓</a><a href="cours.html#reserver">Prestation</a></li>
      <li class="etapes__trait" aria-hidden="true"></li>
      <li class="${e === 2 ? "is-active" : "is-fait"}">${e > 2 ? `<button class="etapes__num" data-action="etape2" aria-label="Revenir à l’étape 2" style="border:0;cursor:pointer">✓</button><button class="lien" data-action="etape2" style="font-size:14px;color:inherit;font-weight:inherit">${lib2}</button>` : `<span class="etapes__num">2</span>${lib2}`}</li>
      <li class="etapes__trait" aria-hidden="true"></li>
      <li class="${e === 3 ? "is-active" : ""}"><span class="etapes__num">3</span>Confirmation</li>`;
  }

  function blocPrestation(numero) {
    let contenu = `
      <div class="presta-choisie">
        <div><strong>${esc(P.nom)}</strong><small>${esc(P.detail)}</small></div>
        <a class="lien" href="cours.html#reserver">Modifier</a>
      </div>`;
    if (P.type === "annuel" && P.niveaux.length) {
      contenu += `
        <div class="trait"></div>
        <p class="sous-titre">Niveau du rider</p>
        <div class="puces">${P.niveaux.map((n) => `<button class="puce${etat.niveau === n ? " is-active" : ""}" data-action="niveau" data-valeur="${n}">${n}</button>`).join("")}</div>
        <p class="note">Pas sûr du niveau ? <a class="lien" href="reservation.html?p=essai-${P.disc}">Réserver une séance d’essai</a></p>`;
    }
    return `<section class="bloc"><div class="bloc__titre"><h2><span>${numero}.</span>Prestation sélectionnée</h2></div><div class="carte-blanche">${contenu}</div></section>`;
  }

  function blocOptions(numero, titre) {
    const groupes = groupesOptions();
    let html = "";
    groupes.forEach((g, i) => {
      if (i > 0) html += `<div class="trait"></div>`;
      if (g.titre) html += `<p class="sous-titre">${g.titre}</p>`;
      g.items.forEach((it) => {
        const coche = g.type === "radio" ? etat.adhesion === it.id : !!etat.options[it.id];
        const prix = it.prix === "" ? "" : typeof it.prix === "number" ? `+ ${euros(it.prix)}` : it.prix === null ? "+ — €" : it.prix;
        html += `
          <label class="option${it.fixe ? " is-disabled" : ""}">
            <input type="${g.type}" ${g.type === "radio" ? `name="${g.name}" value="${it.id}"` : `data-option="${it.id}"`} ${coche ? "checked" : ""} ${it.fixe ? "disabled" : ""}>
            <span class="option__case" aria-hidden="true"></span>
            <span class="option__texte"><strong>${it.nom}</strong><small>${it.desc}</small></span>
            <span class="option__prix">${prix}</span>
          </label>`;
      });
    });
    if (besoinCertificat()) {
      html += `<div class="trait"></div>
        <div class="depot${etat.certificat ? " is-ok" : ""}">
          <div><strong>Certificat médical</strong><small>${etat.certificat ? `✓ ${esc(etat.certificat)}` : "Obligatoire · PDF ou photo, peut être envoyé plus tard"}</small></div>
          <label class="btn-blanc">${etat.certificat ? "Remplacer" : "Ajouter"}<input type="file" accept=".pdf,image/*" data-action="certificat"></label>
        </div>`;
    }
    return `<section class="bloc"><div class="bloc__titre"><h2><span>${numero}.</span>${titre}</h2></div><div class="carte-blanche">${html}</div></section>`;
  }

  function blocAgenda(numero) {
    const jours = [];
    for (let i = 0; i < 7; i++) jours.push(ajouterJours(etat.debutSemaine, i));
    const colonnes = jours.map((d) => {
      const cr = creneauxDuJour(d, P.duree);
      const choisi = etat.date === iso(d);
      const corps = cr
        ? cr.map((c) => `<button class="creneau${choisi && etat.heure === c.h ? " is-actif" : ""}" data-action="creneau" data-date="${iso(d)}" data-heure="${c.h}" ${c.dispo ? "" : "disabled"} aria-label="${dateLongue(d)} à ${c.h}${c.dispo ? "" : " (complet)"}">${c.h}</button>`).join("")
        : `<span class="jour__ferme">Fermé</span>`;
      return `<div class="jour${choisi ? " is-choisi" : ""}"><div class="jour__tete"><strong>${JOURS[d.getDay()]}</strong><small>${d.getDate()} ${MOIS[d.getMonth()]}</small></div>${corps}</div>`;
    }).join("");
    const premiere = iso(etat.debutSemaine) <= iso(aujourdhui);
    return `
      <section class="bloc">
        <div class="bloc__titre"><h2><span>${numero}.</span>Choix de la date &amp; heure</h2>
          <button class="btn-blanc" data-action="calendrier" aria-expanded="${etat.calOuvert}">📅&nbsp; Choisir une date</button></div>
        <div class="agenda">
          <div class="semaine">
            <button class="semaine__nav" data-action="semaine-prec" ${premiere ? "disabled" : ""} aria-label="Semaine précédente">‹</button>
            ${colonnes}
            <button class="semaine__nav" data-action="semaine-suiv" aria-label="Semaine suivante">›</button>
          </div>
          <p class="note">Créneaux de ${P.duree === 60 ? "1h" : P.duree + " min"} · grisé = complet · le Hangar est ouvert le lundi et le jeudi soir</p>
          ${etat.calOuvert ? calendrier() : ""}
        </div>
      </section>`;
  }

  function calendrier() {
    const m = etat.calMois;
    const premier = new Date(m.getFullYear(), m.getMonth(), 1);
    const decalage = (premier.getDay() + 6) % 7; // lundi en premier
    let cases = ["L", "M", "M", "J", "V", "S", "D"].map((j) => `<span class="jsem">${j}</span>`).join("");
    for (let i = 0; i < 42; i++) {
      const d = ajouterJours(premier, i - decalage);
      const dansMois = d.getMonth() === m.getMonth();
      if (!dansMois) { cases += `<span>${d.getDate()}</span>`; continue; }
      const dispo = aDesCreneaux(d, P.duree);
      const actif = etat.date === iso(d);
      cases += dispo
        ? `<button class="dispo${actif ? " is-actif" : ""}" data-action="jour-cal" data-date="${iso(d)}">${d.getDate()}</button>`
        : `<span class="${d >= aujourdhui ? "ouvert" : ""}">${d.getDate()}</span>`;
    }
    const moisPrecDesactive = m.getFullYear() === aujourdhui.getFullYear() && m.getMonth() === aujourdhui.getMonth();
    return `
      <div class="calendrier" role="dialog" aria-label="Choisir une date">
        <div class="calendrier__tete">
          <button class="semaine__nav" data-action="mois-prec" ${moisPrecDesactive ? "disabled" : ""} aria-label="Mois précédent">‹</button>
          <strong>${MOIS_LONGS[m.getMonth()]} ${m.getFullYear()}</strong>
          <button class="semaine__nav" data-action="mois-suiv" aria-label="Mois suivant">›</button>
        </div>
        <div class="calendrier__grille">${cases}</div>
        <p class="note" style="font-size:11px">Jours surlignés = créneaux disponibles</p>
      </div>`;
  }

  function blocGroupes(numero) {
    const g = groupeChoisi();
    const contenu = P.groupes.length
      ? P.groupes.map((gr) => `
          <div class="groupe${g && g.id === gr.id ? " is-actif" : ""}">
            <span class="groupe__jour">${gr.jour}</span>
            <span class="groupe__texte"><strong>${gr.horaire}</strong><small>${gr.label}</small></span>
            ${g && g.id === gr.id ? `<span class="groupe__badge">Votre niveau</span>` : ""}
          </div>`).join("")
      : `<p class="note" style="font-size:13px">Horaires à confirmer par l’asso.</p>`;
    return `
      <section class="bloc">
        <div class="bloc__titre"><h2><span>${numero}.</span>Votre créneau hebdomadaire</h2></div>
        <div class="carte-blanche"><p class="note" style="font-size:13px">${P.intro}</p><div class="groupes">${contenu}</div>
        ${P.groupes.length && !g ? `<p class="note">Le groupe est attribué automatiquement selon le niveau choisi.</p>` : ""}</div>
      </section>`;
  }

  function stageChoisi() {
    if (!etat.stage) return null;
    const [p, d] = etat.stage.split("-").map(Number);
    return datesDeStage(P.jours)[p].dates[d];
  }

  function blocStage(numero) {
    const periodes = datesDeStage(P.jours);
    const contenu = periodes.length ? periodes.map((p, pi) => `
        <div class="periode">
          <p class="sous-titre">${p.nom}</p>
          <div class="dates">${p.dates.map((jours, di) => `
            <button class="date-stage${etat.stage === `${pi}-${di}` ? " is-actif" : ""}" data-action="stage" data-valeur="${pi}-${di}">
              <strong>${jours.length > 1 ? `${dateCourte(jours[0])} → ${dateCourte(jours[jours.length - 1])}` : dateCourte(jours[0])}</strong>
              <small>9h30 – 12h30</small>
            </button>`).join("")}</div>
        </div>`).join("")
      : `<p class="note" style="font-size:13px">Aucune période de stage à venir pour le moment.</p>`;
    return `
      <section class="bloc">
        <div class="bloc__titre"><h2><span>${numero}.</span>Choix des dates</h2></div>
        <div class="carte-blanche">${contenu}<p class="note">Stages pendant les vacances scolaires (zone B). Dates indicatives, à confirmer par l’asso.</p></div>
      </section>`;
  }

  function renderEtape2() {
    let html = blocPrestation(1);
    if (P.type === "ponctuel") html += blocOptions(2, "Options") + blocAgenda(3);
    else if (P.type === "annuel") html += blocGroupes(2) + blocOptions(3, "Options &amp; documents");
    else if (P.type === "stage") html += blocOptions(2, "Options") + blocStage(3);
    else html += blocOptions(2, "Options");
    $vue.innerHTML = html;
  }

  // ---------- Étape 3 : informations ----------
  function renderEtape3() {
    const enfant = P.public === "enfant";
    const mineurPossible = P.type === "stage" || enfant;
    $vue.innerHTML = `
      <form id="form-infos" class="resa__col" style="width:auto" novalidate>
        <section class="bloc">
          <div class="bloc__titre"><h2><span>1.</span>${enfant || P.type === "stage" ? "Responsable légal" : "Vos coordonnées"}</h2></div>
          <div class="carte-blanche">
            <div class="champs">
              ${champ("prenom", "Prénom", "text", "given-name", true)}
              ${champ("nom", "Nom", "text", "family-name", true)}
              ${champ("email", "E-mail", "email", "email", true, "vous@exemple.fr")}
              ${champ("tel", "Téléphone", "tel", "tel", true, "06 12 34 56 78", 'pattern="^(\\+33|0)[1-9]([ .\\-]?[0-9]{2}){4}$" title="Numéro français, ex. 06 12 34 56 78"')}
            </div>
          </div>
        </section>
        <section class="bloc">
          <div class="bloc__titre"><h2><span>2.</span>${enfant ? "L’enfant inscrit" : "Le rider"}</h2></div>
          <div class="carte-blanche">
            ${enfant ? "" : `
              <label class="option"><input type="radio" name="pour" value="moi" ${mineurPossible ? "" : "checked"}><span class="option__case"></span><span class="option__texte"><strong>C’est pour moi</strong></span></label>
              <label class="option"><input type="radio" name="pour" value="autre" ${mineurPossible ? "checked" : ""}><span class="option__case"></span><span class="option__texte"><strong>C’est pour quelqu’un d’autre</strong><small>Un enfant, un proche…</small></span></label>`}
            <div class="champs" id="champs-rider" ${enfant || mineurPossible ? "" : "hidden"}>
              ${champ("rider-prenom", "Prénom du rider", "text", "off", true)}
              ${champ("rider-nom", "Nom du rider", "text", "off", true)}
              ${champ("rider-naissance", "Date de naissance", "date", "off", true)}
            </div>
            ${P.type === "ponctuel" || P.type === "stage" ? `
              <div class="champ-resa"><label for="niveau-libre">Niveau actuel <span class="note">(facultatif)</span></label>
              <input id="niveau-libre" name="niveau" placeholder="Ex. : débutant, je sais rouler et tourner…"></div>` : ""}
            <div class="champ-resa"><label for="message">Un mot pour l’équipe <span class="note">(facultatif)</span></label>
              <textarea id="message" name="message" placeholder="Allergies, besoins particuliers, questions…"></textarea></div>
          </div>
        </section>
        <section class="bloc">
          <div class="bloc__titre"><h2><span>3.</span>Validation</h2></div>
          <div class="carte-blanche">
            <label class="option"><input type="checkbox" name="cgv" required><span class="option__case"></span><span class="option__texte"><strong>J’accepte le règlement intérieur du Hangar et les conditions de réservation <em style="color:var(--bleu);font-style:normal">*</em></strong></span></label>
            <label class="option"><input type="checkbox" name="news"><span class="option__case"></span><span class="option__texte"><strong>Recevoir les actus d’Azymute</strong><small>Compétitions, stages, événements — 1 e-mail par mois maximum</small></span></label>
            <p class="demo">Démonstration : aucune donnée n’est envoyée et aucun paiement n’est effectué.</p>
          </div>
        </section>
      </form>`;

    const form = document.getElementById("form-infos");
    form.querySelectorAll('input[name="pour"]').forEach((r) => r.addEventListener("change", () => {
      const autre = form.pour.value === "autre";
      document.getElementById("champs-rider").hidden = !autre;
      document.getElementById("champs-rider").querySelectorAll("input").forEach((i) => (i.required = autre));
    }));
    if (!enfant && !mineurPossible) document.getElementById("champs-rider").querySelectorAll("input").forEach((i) => (i.required = false));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      etat.infos = Object.fromEntries(new FormData(form).entries());
      allerEtape(4);
    });
  }

  function champ(name, label, type, auto, requis, placeholder, extra) {
    return `<div class="champ-resa"><label for="f-${name}">${label}${requis ? " <em>*</em>" : ""}</label>
      <input id="f-${name}" name="${name}" type="${type}" autocomplete="${auto}" ${requis ? "required" : ""} ${placeholder ? `placeholder="${placeholder}"` : ""} ${extra || ""}></div>`;
  }

  // ---------- Écran de validation ----------
  function renderValidation() {
    const numero = "AZY-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    const lignes = lignesRecap();
    const t = total(lignes);
    const titre = P.type === "annuel" ? "Pré-inscription envoyée !" : P.type === "produit" ? "Commande enregistrée !" : "C’est réservé !";
    const i = etat.infos;
    const rider = i["rider-prenom"] ? `${i["rider-prenom"]} ${i["rider-nom"]}` : `${i.prenom} ${i.nom}`;
    const aPrevoir = P.type === "annuel"
      ? ["L’asso valide votre pré-inscription et vous confirme le groupe par e-mail.", besoinCertificat() && !etat.certificat ? "Pensez à envoyer le certificat médical : il est obligatoire." : "Certificat médical reçu ✓", "Reprise des cours en septembre, chaque mercredi hors vacances scolaires."]
      : P.type === "produit"
        ? ["Votre carte est à récupérer à l’accueil du Hangar.", besoinCertificat() && !etat.certificat ? "Pensez à fournir le certificat médical pour la licence." : "Présentez une pièce d’identité au premier passage."]
        : ["Arrivez 10 minutes avant pour passer à l’accueil.", "Casque obligatoire pour les mineurs (prêté si vous l’avez loué).", "Une tenue souple et des chaussures plates conviennent parfaitement."];

    document.getElementById("resa-inner").classList.add("is-confirme");
    document.getElementById("resa-side").hidden = true;
    document.getElementById("resa-titre").hidden = true;
    $etapes.hidden = true;
    $vue.innerHTML = `
      <div class="valide">
        <div class="valide__check" aria-hidden="true">✓</div>
        <h1>${titre}</h1>
        <p class="valide__intro">Merci <b>${esc(i.prenom)}</b> ! Un récapitulatif a été envoyé à <b>${esc(i.email)}</b>.<br><span class="note">(Démo : aucun e-mail n’est réellement envoyé.)</span></p>
        <span class="valide__numero">N° ${numero}</span>
        <div class="valide__details">
          <div class="recap__ligne is-doux"><span>Rider</span><b style="color:var(--texte-fonce)">${esc(rider)}</b></div>
          ${lignes.map((l) => `<div class="recap__ligne${l.doux ? " is-doux" : ""}"><span>${esc(l.label)}</span>${"prix" in l ? `<b>${affichePrix(l.prix)}</b>` : ""}</div>`).join("")}
          <div class="trait"></div>
          <div class="recap__total"><span>${P.type === "annuel" ? "Total annuel" : "Total"}</span><span>${t.inconnu ? (t.somme ? `${euros(t.somme)} + options` : "À définir") : euros(t.somme)}</span></div>
          <div class="recap__ligne is-doux"><span>Lieu</span><span>Le Hangar · 9 Allée des Vinaigriers, Nantes</span></div>
        </div>
        <div class="valide__a-prevoir"><h2>À prévoir</h2><ul>${aPrevoir.map((a) => `<li>${a}</li>`).join("")}</ul></div>
        <div class="valide__actions">
          ${P.type === "ponctuel" || P.type === "stage" ? `<button class="btn-blanc" data-action="ics">📅&nbsp; Ajouter à mon agenda</button>` : ""}
          <a class="btn-blanc" href="cours.html#reserver">Réserver autre chose</a>
          <a class="btn-plein" href="index.html">Retour à l’accueil</a>
        </div>
      </div>`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function telechargerIcs() {
    const evts = [];
    const f = (d, h) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${h.replace(":", "")}00`;
    if (P.type === "ponctuel") {
      const d = depuisIso(etat.date);
      const duree = P.duree + (etat.options["suite-session"] ? 60 : 0);
      evts.push([f(d, etat.heure), f(d, heure(minutes(etat.heure) + duree))]);
    } else stageChoisi().forEach((d) => evts.push([f(d, "09:30"), f(d, "12:30")]));
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Azymute//Reservation//FR"];
    evts.forEach(([debut, fin], k) => ics.push("BEGIN:VEVENT", `UID:azymute-${Date.now()}-${k}`, `DTSTAMP:${f(new Date(), "00:00")}`, `DTSTART:${debut}`, `DTEND:${fin}`, `SUMMARY:${P.nom} — Azymute`, "LOCATION:Le Hangar\\, 9 Allée des Vinaigriers\\, Nantes", "END:VEVENT"));
    ics.push("END:VCALENDAR");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics.join("\r\n")], { type: "text/calendar" }));
    a.download = "azymute-reservation.ics";
    a.click();
  }

  // ---------- Navigation ----------
  function allerEtape(n, depuisHistorique) {
    etat.etape = n;
    if (!depuisHistorique) history.pushState({ etape: n }, "", `${location.pathname}${location.search}#etape-${n}`);
    if (n === 4) { renderValidation(); return; }
    renderEtapes();
    if (n === 2) renderEtape2(); else renderEtape3();
    renderRecap();
    document.querySelector(".resa").scrollIntoView({ behavior: "smooth" });
  }

  window.addEventListener("popstate", (e) => {
    const n = (e.state && e.state.etape) || 2;
    if (etat.etape === 4) { location.reload(); return; } // après validation, on repart à zéro
    if (n !== etat.etape && n < 4) allerEtape(n, true);
  });

  // ---------- Interactions (délégation) ----------
  function rafraichir() { renderEtape2(); renderRecap(); }

  document.addEventListener("click", (e) => {
    const cible = e.target.closest("[data-action]");
    if (!cible) {
      if (etat.calOuvert && !e.target.closest(".calendrier")) { etat.calOuvert = false; rafraichir(); }
      return;
    }
    const a = cible.dataset.action;
    if (a === "certificat") return; // géré par « change »
    if (a === "etape2") { allerEtape(2); return; }
    if (a === "ics") { telechargerIcs(); return; }
    e.preventDefault();
    switch (a) {
      case "niveau": etat.niveau = cible.dataset.valeur; break;
      case "creneau": etat.date = cible.dataset.date; etat.heure = cible.dataset.heure; break;
      case "semaine-prec": { const d = ajouterJours(etat.debutSemaine, -7); etat.debutSemaine = d < aujourdhui ? aujourdhui : d; break; }
      case "semaine-suiv": etat.debutSemaine = ajouterJours(etat.debutSemaine, 7); break;
      case "calendrier": etat.calOuvert = !etat.calOuvert; if (etat.calOuvert) etat.calMois = new Date(etat.debutSemaine.getFullYear(), etat.debutSemaine.getMonth(), 1); break;
      case "mois-prec": etat.calMois = new Date(etat.calMois.getFullYear(), etat.calMois.getMonth() - 1, 1); break;
      case "mois-suiv": etat.calMois = new Date(etat.calMois.getFullYear(), etat.calMois.getMonth() + 1, 1); break;
      case "jour-cal": {
        const d = depuisIso(cible.dataset.date);
        etat.date = cible.dataset.date; etat.heure = null; etat.debutSemaine = d; etat.calOuvert = false; break;
      }
      case "stage": etat.stage = cible.dataset.valeur; break;
      default: return;
    }
    rafraichir();
  });

  document.addEventListener("change", (e) => {
    if (etat.etape !== 2) return;
    const t = e.target;
    if (t.dataset.option) etat.options[t.dataset.option] = t.checked;
    else if (t.name === "adhesion") etat.adhesion = t.value;
    else if (t.dataset.action === "certificat") etat.certificat = t.files[0] ? t.files[0].name : etat.certificat;
    else return;
    rafraichir();
  });

  // ---------- Démarrage ----------
  if (!P) {
    $etapes.hidden = true;
    document.getElementById("resa-side").hidden = true;
    $vue.innerHTML = `<div class="vide"><p>Aucune prestation sélectionnée.</p><a class="btn-plein" style="width:auto;padding:12px 22px" href="cours.html#reserver">Choisir une prestation</a></div>`;
    return;
  }
  document.title = `${P.nom} — Réserver — Azymute`;
  initOptions();
  // Première date disponible pour les séances ponctuelles
  if (P.type === "ponctuel") {
    for (let i = 0; i < 60; i++) { const d = ajouterJours(aujourdhui, i); if (aDesCreneaux(d, P.duree)) { etat.debutSemaine = d; break; } }
  }
  history.replaceState({ etape: 2 }, "", `${location.pathname}${location.search}#etape-2`);
  renderEtapes();
  renderEtape2();
  renderRecap();
})();
