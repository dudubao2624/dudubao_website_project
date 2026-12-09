(function () {
  var form = document.querySelector("[data-catalog-form]");
  if (!form) return;
  var status = form.querySelector("[data-catalog-status]");
  var button = form.querySelector('button[type="submit"]');
  var de = document.documentElement.lang === "de";
  var busy = false;
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy) return;
    var data = new FormData(form);
    if (data.get("_honey")) return;
    data.set("_url", window.location.origin + window.location.pathname);
    busy = true;
    button.disabled = true;
    status.textContent = de ? "Wird gesendet..." : "Sending...";
    fetch("https://formsubmit.co/ajax/ryan@dudubao.net", {
      method: "POST",
      referrerPolicy: "origin",
      headers: { Accept: "application/json" },
      body: data
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        var ok = res.ok && (res.j.success === true || res.j.success === "true");
        if (!ok) throw new Error("not confirmed");
        status.textContent = de ? "Vielen Dank. Wir senden Ihnen den Katalog per E-Mail." : "Thank you. We will email you the catalog.";
        form.reset();
        if (typeof window.gtag === "function") {
          window.gtag("event", "catalog_request", { page_location: window.location.href });
        }
      })
      .catch(function () {
        status.textContent = de ? "Wir konnten den Versand nicht bestätigen. Bitte schreiben Sie uns per WhatsApp oder an ryan@dudubao.net." : "We could not confirm it was sent. Please message us on WhatsApp or email ryan@dudubao.net.";
      })
      .then(function () { busy = false; button.disabled = false; });
  });
})();
