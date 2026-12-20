/* ==========================================================
   TRAVEL PAGE: interactive globe, legend and country list
   All of it is built from the TRIPS list below. Edit it, save, refresh.
   ========================================================== */
(function () {
  "use strict";

  /* EDIT: your trips. These are samples.
     country: must match the country name on a map, for example "Kenya", "Tanzania",
              "United States of America", "United Kingdom".
     code:    the short country code shown in the list, for example "KE".
     period:  a year or a range, for example "2024" or "2023–2024".
     color:   optional. Leave it out and a color is picked for you.
     places:  name, lat (north is positive) and lng (east is positive).
              To find coordinates, right-click a place in Google Maps and click the numbers.
              Optional: label is a shorter name for the globe, and labelDy moves that label
              down, for places too close together to label side by side. */
  var TRIPS = [
    {
      country: "Kenya", code: "KE", period: "Home", places: [
      ]
    },
    {
      country: "Sweden", code: "SE", period: "2024", places: [
        { name: "Stockholm", lat: 59.3293, lng: 18.0686 },
        { name: "Uppsala", lat: 59.8586, lng: 17.6389 }
      ]
    },
    {
      country: "France", code: "FR", period: "2024", places: [
        { name: "Paris", lat: 48.8566, lng: 2.3522 },
        { name: "Palace of Versailles (Château de Versailles)", label: "Palace of Versailles", labelDy: 16, lat: 48.8049, lng: 2.1204 }
      ]
    },
    {
      country: "Latvia", code: "LV", period: "2024", places: [
        { name: "Riga", lat: 56.9496, lng: 24.1052 }
      ]
    },
    {
      country: "Uganda", code: "UG", period: "2013", places: [
        { name: "Kampala", lat: 0.3476, lng: 32.5825 },
        { name: "Entebbe", lat: 0.0512, lng: 32.4637 }
      ]
    }
  ];

  /* Colors given to countries in order, when a trip has no color of its own */
  var PALETTE = ["#0E9F6E", "#3B7DD8", "#D64545", "#E8930C", "#8B5CF6", "#0EA5B7", "#DB4F9A"];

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

  TRIPS.forEach(function (t, i) { t.color = t.color || PALETTE[i % PALETTE.length]; });

  var allPlaces = [];
  TRIPS.forEach(function (t) {
    t.places.forEach(function (p) { allPlaces.push({ trip: t, place: p }); });
  });
  function coordsOf(list) { return list.map(function (d) { return [d.place.lng, d.place.lat]; }); }

  var W = 500, H = 500, R = 218;
  var start = allPlaces.length ? d3.geoCentroid({ type: "MultiPoint", coordinates: coordsOf(allPlaces) }) : [20, 10];
  var home = [-start[0], -Math.max(-35, Math.min(35, start[1]))];
  var rot = home.slice();     /* rotation: [longitude, latitude] of the view centre, negated */
  var k = 1;                  /* zoom factor */
  var active = "All";         /* the country picked */
  var hover = null;           /* the country under the mouse in the list or legend */
  var spinning = !reduceMotion;
  var featureByName = {};

  var projection = d3.geoOrthographic().translate([W / 2, H / 2]).clipAngle(90).precision(0.5);
  var path = d3.geoPath(projection);
  var svg = d3.select(svgEl);

  /* Ocean shading and the soft glow behind pins */
  var defs = svg.append("defs");
  var grad = defs.append("radialGradient").attr("id", "ocean-fill").attr("cx", "36%").attr("cy", "30%").attr("r", "80%");
  grad.append("stop").attr("offset", "0%").attr("class", "ocean-hi");
  grad.append("stop").attr("offset", "100%").attr("class", "ocean-lo");
  defs.append("filter").attr("id", "pin-glow").attr("x", "-200%").attr("y", "-200%").attr("width", "500%").attr("height", "500%")
    .append("feGaussianBlur").attr("stdDeviation", 4);
  defs.append("filter").attr("id", "atmo-blur").attr("x", "-20%").attr("y", "-20%").attr("width", "140%").attr("height", "140%")
    .append("feGaussianBlur").attr("stdDeviation", 10);

  /* Layers, drawn from back to front */
  var atmo = svg.append("circle").attr("class", "atmo").attr("cx", W / 2).attr("cy", H / 2).attr("filter", "url(#atmo-blur)");
  var sphere = svg.append("path").attr("class", "sphere").datum({ type: "Sphere" });
  var grat = svg.append("path").attr("class", "graticule").datum(d3.geoGraticule10());
  var landG = svg.append("g");
  var halosG = svg.append("g");
  var pinsG = svg.append("g");
  var labelsG = svg.append("g");
  var rim = svg.append("path").attr("class", "rim").datum({ type: "Sphere" });

  var halos = halosG.selectAll("circle").data(allPlaces).enter().append("circle")
    .attr("class", "halo").attr("r", 11).attr("fill", function (d) { return d.trip.color; })
    .attr("filter", "url(#pin-glow)");

  var pins = pinsG.selectAll("circle").data(allPlaces).enter().append("circle")
    .attr("class", "pin").attr("fill", function (d) { return d.trip.color; })
    .on("click", function (event, d) { flyToPlace(d); });
  pins.append("title").text(function (d) { return d.place.name + ", " + d.trip.country; });

  var labels = labelsG.selectAll("text").data(allPlaces).enter().append("text")
    .attr("class", "pin-label").text(function (d) { return d.place.label || d.place.name; });

  function facing(lng, lat) {
    return d3.geoDistance([lng, lat], [-rot[0], -rot[1]]) < Math.PI / 2 - 0.03;
  }

  function render() {
    projection.rotate(rot).scale(R * k);
    atmo.attr("r", R * k + 2);
    sphere.attr("d", path);
    rim.attr("d", path);
    grat.attr("d", path);
    landG.selectAll("path").attr("d", path);

    allPlaces.forEach(function (d) {
      d.xy = projection([d.place.lng, d.place.lat]);
      d.front = facing(d.place.lng, d.place.lat);
    });
    function show(d) { return d.front ? null : "none"; }
    halos.attr("display", show).attr("cx", function (d) { return d.xy[0]; }).attr("cy", function (d) { return d.xy[1]; });
    pins.attr("display", show).attr("cx", function (d) { return d.xy[0]; }).attr("cy", function (d) { return d.xy[1]; });
    labels
      .attr("display", function (d) { return d.front && active !== "All" && d.trip.country === active ? null : "none"; })
      .attr("x", function (d) { return d.xy[0] + 10; })
      .attr("y", function (d) { return d.xy[1] + 4 + (d.place.labelDy || 0); });
  }

  /* Highlights the picked (or hovered) country everywhere: globe, legend and list */
  function applyFocus() {
    var f = hover || active;
    function isDim(d) { return f !== "All" && d.trip.country !== f; }
    function isOn(d) { return f !== "All" && d.trip.country === f; }
    halos.classed("is-dim", isDim);
    pins.classed("is-dim", isDim).attr("r", function (d) { return isOn(d) ? 6 : 4.5; });
    landG.selectAll("path").classed("is-focus", function (feat) { return f !== "All" && feat.properties.name === f; });

    document.querySelectorAll("[data-country]").forEach(function (el) {
      var c = el.getAttribute("data-country");
      if (el.tagName === "BUTTON") { el.setAttribute("aria-pressed", c === active ? "true" : "false"); }
      else { el.classList.toggle("is-active", c === active); el.classList.toggle("is-hover", c === hover); }
    });
    render();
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
    var tripByName = {};
    TRIPS.forEach(function (t) { tripByName[t.country] = t; });
    features.forEach(function (f) { featureByName[f.properties.name] = f; });
    landG.selectAll("path").data(features).enter().append("path")
      .attr("class", function (f) { return "country" + (tripByName[f.properties.name] ? " visited" : ""); })
      .style("--c", function (f) { var t = tripByName[f.properties.name]; return t ? t.color : null; })
      .append("title").text(function (f) { return f.properties.name || ""; });
    applyFocus();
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

  function turnTo(center, targetK) {
    spinning = false;
    var target = [-center[0], -center[1]];
    /* Take the short way round the globe */
    target[0] = rot[0] + (((target[0] - rot[0] + 540) % 360) - 180);

    svg.interrupt("fly");
    svg.transition("fly").duration(reduceMotion ? 0 : 1000).ease(d3.easeCubicInOut)
      .tween("fly", function () {
        var ir = d3.interpolate(rot, target), ik = d3.interpolate(k, targetK);
        return function (t) { rot = ir(t); k = ik(t); render(); };
      });
  }

  function flyTo(name) {
    /* Picking the country that is already picked goes back to the whole globe */
    if (name !== "All" && name === active) { name = "All"; }
    active = name;
    applyFocus();

    if (name === "All") { turnTo([-home[0], -home[1]], 1); return; }

    var pts = coordsOf(allPlaces.filter(function (d) { return d.trip.country === name; }));
    if (pts.length) {
      var c = d3.geoCentroid({ type: "MultiPoint", coordinates: pts });
      var spread = d3.max(pts, function (p) { return d3.geoDistance(p, c); });
      turnTo(c, Math.max(1.2, Math.min(3.2, 0.45 / Math.max(spread, 0.08))));
    } else if (featureByName[name]) {
      turnTo(d3.geoCentroid(featureByName[name]), 2.4);
    }
  }

  function flyToPlace(d) {
    active = d.trip.country;
    applyFocus();
    turnTo([d.place.lng, d.place.lat], 3.6);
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

  /* ---------- Legend and list ---------- */

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text) { e.textContent = text; }
    return e;
  }
  function hoverable(node, name) {
    node.addEventListener("mouseenter", function () { hover = name; applyFocus(); });
    node.addEventListener("mouseleave", function () { hover = null; applyFocus(); });
  }

  function buildUI() {
    var legendEl = document.getElementById("globe-legend");
    if (legendEl) {
      legendEl.innerHTML = "";
      TRIPS.forEach(function (t) {
        var li = el("li");
        var b = el("button", null, t.country);
        b.type = "button";
        b.setAttribute("data-country", t.country);
        b.style.setProperty("--c", t.color);
        b.addEventListener("click", function () { flyTo(t.country); });
        hoverable(b, t.country);
        li.appendChild(b); legendEl.appendChild(li);
      });
    }

    var tripsEl = document.getElementById("trips");
    if (tripsEl) {
      tripsEl.innerHTML = "";
      TRIPS.forEach(function (t) {
        var li = el("li", "trip");
        li.setAttribute("data-country", t.country);
        li.style.setProperty("--c", t.color);
        hoverable(li, t.country);

        var h = el("h3");
        var head = el("button", "trip-head");
        head.type = "button";
        head.setAttribute("data-country", t.country);
        head.appendChild(el("span", "trip-code", t.code || ""));
        head.appendChild(el("span", "trip-name", t.country));
        if (t.period) { head.appendChild(el("span", "trip-when", t.period)); }
        head.addEventListener("click", function () { flyTo(t.country); });
        h.appendChild(head); li.appendChild(h);

        if (t.places.length) {
          var ul = el("ul", "places");
          t.places.forEach(function (p) {
            var pl = el("li");
            var pb = el("button", "place", p.name);
            pb.type = "button";
            pb.setAttribute("aria-label", "Show " + p.name + " on the globe");
            pb.addEventListener("click", function () { flyToPlace({ trip: t, place: p }); });
            pl.appendChild(pb); ul.appendChild(pl);
          });
          li.appendChild(ul);
        }
        tripsEl.appendChild(li);
      });
    }
  }

  function bind(id, fn) { var e = document.getElementById(id); if (e) { e.addEventListener("click", fn); } }
  bind("zoom-in", function () { spinning = false; k = Math.min(6, k * 1.3); render(); });
  bind("zoom-out", function () { spinning = false; k = Math.max(0.7, k / 1.3); render(); });
  bind("zoom-reset", function () { active = "All"; hover = null; applyFocus(); turnTo([-home[0], -home[1]], 1); });

  /* ---------- Start ---------- */
  buildUI();
  applyFocus();
  loadWorld(0);

  /* A link such as travel.html#Kenya opens with that country selected */
  var wanted = decodeURIComponent(location.hash.slice(1));
  if (wanted && TRIPS.some(function (t) { return t.country === wanted; })) { flyTo(wanted); }
})();
