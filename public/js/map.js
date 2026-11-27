(() => {
  const el = document.getElementById("map");
  if (!el || typeof mapboxgl === "undefined") return;

  const lng = parseFloat(el.dataset.lng);
  const lat = parseFloat(el.dataset.lat);
  if (Number.isNaN(lng) || Number.isNaN(lat)) return;

  mapboxgl.accessToken = el.dataset.token;
  const map = new mapboxgl.Map({
    container: "map",
    style: "mapbox://styles/mapbox/streets-v12", // note: "styles" (plural) - the old "style" URL does not load
    center: [lng, lat],
    zoom: 9,
  });
  map.addControl(new mapboxgl.NavigationControl(), "top-right");

  // Build the popup with text nodes (never innerHTML) so user-entered place names can't inject HTML
  const popupContent = document.createElement("div");
  const title = document.createElement("h6");
  title.textContent = el.dataset.place;
  const note = document.createElement("p");
  note.className = "mb-0 small";
  note.textContent = "Exact location will be provided after booking";
  popupContent.append(title, note);

  new mapboxgl.Marker({ color: "#fe424d" })
    .setLngLat([lng, lat])
    .setPopup(new mapboxgl.Popup({ offset: 25 }).setDOMContent(popupContent))
    .addTo(map);
})();
