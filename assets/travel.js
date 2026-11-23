/* ==========================================================
   TRAVEL PAGE: interactive globe, filter buttons and trip list
   All three are built from the TRIPS list below. Edit it, save, refresh.
   ========================================================== */
(function () {
  "use strict";

  /* EDIT: your trips. These are samples.
     country: must match the country name on a map, for example "Kenya", "Tanzania",
              "United States of America", "United Kingdom".
     period:  a year or a range, for example "2024" or "2023 to 2024".
     places:  name, lat (north is positive) and lng (east is positive).
              To find coordinates, right-click a place in Google Maps and click the numbers. */
  var TRIPS = [
    {
      country: "Kenya", period: "Home", places: [
      ]
    },
    {
      country: "Sweden", period: "2024", places: [
        { name: "Stockholm", lat: 59.3293, lng: 18.0686 },
        { name: "Upsala", lat: 59.8586, lng: 17.6389 }
      ]
    },
    {
      country: "France", period: "2024", places: [
        { name: "Paris", lat: 48.8566, lng: 2.3522 }
      ]
    },
    {
      country: "Latvia", period: "2024", places: [
        { name: "Riga", lat: 56.9496, lng: 24.1052 }
      ]
    },
    {
      country: "Uganda", period: "2013", places: [
        { name: "Kampala", lat: 0.3476, lng: 32.5825 },
        { name: "Entebbe", lat: 0.3476, lng: 32.5825 }
      ]
    }
  ];

  /* Where to load country outlines from. The first address that works is used.
     For a fully offline site, download countries-110m.json into the assets folder. */
  var WORLD_URLS = [
    "assets/countries-110m.json",
    "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"
  ];

  /* ---------- You do not need to edit below this line ---------- */

  var svgEl = document.getElementById("globe");
  if (!svgEl || !window.d3) { return; }

  var d3 = window.d3;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var W = 800, H = 500, R = 215;
  var rot = [-30, -8];        /* rotation: [longitude, latitude] of the view centre, negated */
  var base = window.matchMedia && window.matchMedia("(max-width: 640px)").matches ? 1.15 : 1;  /* a bigger globe on phones */
  var k = base;               /* zoom factor */
  var active = "All";
  var spinning = !reduceMotion;

  var projection = d3.geoOrthographic().translate([W / 2, H / 2]).clipAngle(90).precision(0.5);
  var path = d3.geoPath(projection);
  var svg = d3.select(svgEl);

  /* Layers, drawn from back to front */
  var sphere = svg.append("path").attr("class", "sphere").datum({ type: "Sphere" });
  var grat = svg.append("path").attr("class", "graticule").datum(d3.geoGraticule10());
  var landG = svg.append("g");
  var pinsG = svg.append("g");
  var labelsG = svg.append("g");
  var rim = svg.append("path").attr("class", "rim").datum({ type: "Sphere" });

  var allPlaces = [];
  TRIPS.forEach(function (t) {
    t.places.forEach(function (p) { allPlaces.push({ trip: t, place: p }); });
  });

  function visiblePlaces() {
    return allPlaces.filter(function (d) { return active === "All" || d.trip.country === active; });
  }

  function facing(lng, lat) {
    return d3.geoDistance([lng, lat], [-rot[0], -rot[1]]) < Math.PI / 2 - 0.06;
  }

  function render() {
    projection.rotate(rot).scale(R * k);
    sphere.attr("d", path);
    rim.attr("d", path);
    grat.attr("d", path);
    landG.selectAll("path").attr("d", path);
    pinsG.selectAll("path").attr("d", function (d) {
      return path({ type: "Point", coordinates: [d.place.lng, d.place.lat] });
    });
    labelsG.selectAll("text").each(function (d) {
      var p = projection([d.place.lng, d.place.lat]);
      d3.select(this)
        .attr("display", facing(d.place.lng, d.place.lat) ? null : "none")
        .attr("x", p[0] + 9)
        .attr("y", p[1] + 4);
    });
  }

  function drawPins() {
    var data = visiblePlaces();
    path.pointRadius(active === "All" ? 4.5 : 6);

    var pins = pinsG.selectAll("path").data(data, function (d) { return d.trip.country + d.place.name; });
    pins.exit().remove();
    pins.enter().append("path").attr("class", "pin").append("title").text(function (d) { return d.place.name + ", " + d.trip.country; });

    /* Names are shown only when you pick one country, so the globe stays clean */
    var labelData = active === "All" ? [] : data;
    var labels = labelsG.selectAll("text").data(labelData, function (d) { return d.trip.country + d.place.name; });
    labels.exit().remove();
    labels.enter().append("text").attr("class", "pin-label").text(function (d) { return d.place.name; });
  }

  /* ---------- Country outlines (optional, needs the map file) ---------- */

  /* Turns the map file (TopoJSON) into shapes the globe can draw. */
  function topoFeatures(topo, object) {
    var t = topo.transform;
    var arcs = topo.arcs.map(function (arc) {
      var x = 0, y = 0;
      return arc.map(function (pt) {
        if (t) { x += pt[0]; y += pt[1]; return [x * t.scale[0] + t.translate[0], y * t.scale[1] + t.translate[1]]; }
        return [pt[0], pt[1]];
      });
    });
    function ring(indexes) {
      var coords = [];
      indexes.forEach(function (i, n) {
        var pts = i < 0 ? arcs[~i].slice().reverse() : arcs[i].slice();
        if (n > 0) { pts.shift(); }
        coords = coords.concat(pts);
      });
      return coords;
    }
    function geometry(g) {
      if (g.type === "Polygon") { return { type: "Polygon", coordinates: g.arcs.map(ring) }; }
      if (g.type === "MultiPolygon") { return { type: "MultiPolygon", coordinates: g.arcs.map(function (poly) { return poly.map(ring); }) }; }
      return null;
    }
    var geoms = object.type === "GeometryCollection" ? object.geometries : [object];
    return geoms.map(function (g) {
      return { type: "Feature", id: g.id, properties: g.properties || {}, geometry: geometry(g) };
    }).filter(function (f) { return f.geometry; });
  }

  function drawWorld(topo) {
    var obj = topo.objects.countries || topo.objects[Object.keys(topo.objects)[0]];
    var features = topoFeatures(topo, obj);
    var visited = {};
    TRIPS.forEach(function (t) { visited[t.country] = true; });
    landG.selectAll("path").data(features).enter().append("path")
      .attr("class", function (f) { return "country" + (visited[f.properties.name] ? " visited" : ""); })
      .append("title").text(function (f) { return f.properties.name || ""; });
    render();
  }

  var noteEl = document.getElementById("globe-note");
  function showNote(msg) { if (noteEl) { noteEl.textContent = msg; noteEl.hidden = false; } }

  function loadWorld(i) {
    if (i >= WORLD_URLS.length) {
      showNote("Country outlines could not load. They need an internet connection. Your places still show on the globe.");
      return;
    }
    fetch(WORLD_URLS[i])
      .then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.json(); })
      .then(drawWorld)
      .catch(function () { loadWorld(i + 1); });
  }

  /* ---------- Moving the globe ---------- */

  function flyTo(name) {
    active = name;
    spinning = false;
    drawPins();
    updateUI();

    var places = (name === "All" ? allPlaces : allPlaces.filter(function (d) { return d.trip.country === name; }))
      .map(function (d) { return [d.place.lng, d.place.lat]; });
    var c = d3.geoCentroid({ type: "MultiPoint", coordinates: places });
    var target = [-c[0], -c[1]];
    var targetK = base * (name === "All" ? 1 : (places.length === 1 ? 2.6 : 2.2));

    /* Take the short way round the globe */
    target[0] = rot[0] + (((target[0] - rot[0] + 540) % 360) - 180);

    svg.interrupt("fly");
    svg.transition("fly").duration(reduceMotion ? 0 : 1000).ease(d3.easeCubicInOut)
      .tween("fly", function () {
        var ir = d3.interpolate(rot, target), ik = d3.interpolate(k, targetK);
        return function (t) { rot = ir(t); k = ik(t); render(); };
      });
  }

  svg.call(d3.drag()
    .on("start", function () { spinning = false; svg.interrupt("fly"); })
    .on("drag", function (event) {
      var s = 0.3 / k;
      rot = [rot[0] + event.dx * s, Math.max(-80, Math.min(80, rot[1] - event.dy * s))];
      render();
    }));

  if (!reduceMotion) {
    d3.timer(function () {
      if (!spinning) { return; }
      rot = [rot[0] + 0.12, rot[1]];
      render();
    });
  }

  /* ---------- Buttons and list ---------- */

  var filtersEl = document.getElementById("filters");
  var tripsEl = document.getElementById("trips");

  function buildUI() {
    if (filtersEl) {
      var names = ["All"].concat(TRIPS.map(function (t) { return t.country; }));
      filtersEl.innerHTML = "";
      names.forEach(function (n) {
        var li = document.createElement("li");
        var b = document.createElement("button");
        b.type = "button"; b.textContent = n; b.setAttribute("data-country", n);
        b.addEventListener("click", function () { flyTo(n); });
        li.appendChild(b); filtersEl.appendChild(li);
      });
    }
    if (tripsEl) {
      tripsEl.innerHTML = "";
      TRIPS.forEach(function (t) {
        var li = document.createElement("li");
        li.className = "trip"; li.setAttribute("data-country", t.country);
        var head = document.createElement("div");
        var h = document.createElement("h3"); h.textContent = t.country;
        var when = document.createElement("p"); when.className = "when"; when.textContent = t.period;
        head.appendChild(h); head.appendChild(when);
        var ul = document.createElement("ul");
        t.places.forEach(function (p) { var pl = document.createElement("li"); pl.textContent = p.name; ul.appendChild(pl); });
        li.appendChild(head); li.appendChild(ul);
        tripsEl.appendChild(li);
      });
    }
  }

  function updateUI() {
    if (filtersEl) {
      filtersEl.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-country") === active ? "true" : "false");
      });
    }
    if (tripsEl) {
      tripsEl.querySelectorAll(".trip").forEach(function (li) {
        li.classList.toggle("is-active", li.getAttribute("data-country") === active);
      });
    }
  }

  function bind(id, fn) { var el = document.getElementById(id); if (el) { el.addEventListener("click", fn); } }
  bind("zoom-in", function () { spinning = false; k = Math.min(4, k * 1.3); render(); });
  bind("zoom-out", function () { spinning = false; k = Math.max(0.7, k / 1.3); render(); });
  bind("zoom-reset", function () { flyTo("All"); });

  /* ---------- Start ---------- */
  buildUI();
  drawPins();
  updateUI();
  render();
  loadWorld(0);

  /* A link such as travel.html#Kenya opens with that country selected */
  var wanted = decodeURIComponent(location.hash.slice(1));
  if (wanted && TRIPS.some(function (t) { return t.country === wanted; })) { flyTo(wanted); }
})();
