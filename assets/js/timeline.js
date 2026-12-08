/* Filtre de la frise par période */
(function () {
  "use strict";
  var buttons = document.querySelectorAll(".eras button");
  var items = document.querySelectorAll("#timeline [data-era]");
  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var era = btn.getAttribute("data-era");
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      items.forEach(function (it) {
        it.hidden = !(era === "all" || it.getAttribute("data-era") === era);
      });
    });
  });
})();
