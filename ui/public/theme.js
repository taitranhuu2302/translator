/*
 * Chooses the effective theme before first paint.
 *
 * The shell forces the saved preference into the native app appearance, so the
 * webview's `prefers-color-scheme` is already the effective theme. This script
 * mirrors that into the `.dark` class the generated shadcn components read, and
 * follows the system while the app is running in System mode.
 */
(function () {
  var root = document.documentElement;
  var media = window.matchMedia("(prefers-color-scheme: dark)");

  function apply() {
    var dark = media.matches;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    root.dataset.theme = dark ? "dark" : "light";
  }

  apply();
  if (media.addEventListener) {
    media.addEventListener("change", apply);
  } else if (media.addListener) {
    media.addListener(apply);
  }
})();
