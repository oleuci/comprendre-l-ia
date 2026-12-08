/* Niveau du parcours (Essentiel ou Approfondi) et thème forcé (clair ou sombre),
   appliqués avant l'affichage pour éviter tout clignotement. Chargé dans le <head> de chaque page.
   Sans thème enregistré, le site suit le réglage du système (prefers-color-scheme). */
(function () {
  var l = "e", t = null, h = document.documentElement;
  try {
    if (localStorage.getItem("iacourse.level.v1") === "a") l = "a";
    t = localStorage.getItem("iacourse.theme.v1");
  } catch (e) { /* navigation privée */ }
  h.setAttribute("data-level", l);
  if (t === "light" || t === "dark") h.setAttribute("data-theme", t);
})();
