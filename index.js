// ==========================
// 🗺️ MAPA (Leaflet)
// ==========================

let map = L.map("map").setView([-7.1617, -78.5128], 13);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

// 📍 Marcadores dinámicos
let searchMarkers = [];

// 🔥 cargar lugares reales según ubicación
function loadPlaces(lat, lng) {
    fetch(`/api/real-places?lat=${lat}&lng=${lng}`)
        .then(res => res.json())
        .then(data => {
            data.forEach(place => {
                L.marker([place.lat, place.lng])
                    .addTo(map)
                    .bindPopup(`${place.name} (${place.type})`);
            });
        });
}

// 📍 geolocalización automática
if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(pos => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        map.setView([lat, lng], 14);
        loadPlaces(lat, lng);

    }, () => {
        // fallback
        loadPlaces(-7.1617, -78.5128);
    });
}


// ==========================
// 🔍 BUSCADOR
// ==========================

const searchInput = document.getElementById("searchButton");

searchInput.addEventListener("keyup", (e) => {
    if (e.key === "Enter") {

        fetch(`/api/search?q=${searchInput.value}`)
            .then(res => res.json())
            .then(data => {

                if (!data || data.length === 0) return;

                // limpiar markers anteriores
                searchMarkers.forEach(m => map.removeLayer(m));
                searchMarkers = [];

                // centrar en primer resultado
                const first = data[0];
                map.setView([parseFloat(first.lat), parseFloat(first.lon)], 14);

                // agregar todos
                data.forEach(place => {
                    const marker = L.marker([
                        parseFloat(place.lat),
                        parseFloat(place.lon)
                    ])
                });
            });
    }
});


// ==========================
// 📰 NEWS (API)
// ==========================

fetch("/api/news")
    .then(res => res.json())
    .then(articles => {
        const track = document.getElementById("track");

        articles.forEach(article => {
            const div = document.createElement("div");

            div.innerHTML = `
                <img src="${article.image || "default.jpg"}" class="news">
                <a href="${article.url}" target="_blank">${article.title}</a>
            `;

            track.appendChild(div);
        });
    });


// ==========================
// 🔍 HOVER ZOOM
// ==========================

document.addEventListener("mouseover", (e) => {
    if (e.target.classList.contains("news")) {
        e.target.style.transform = "scale(1.1)";
    }
});

document.addEventListener("mouseout", (e) => {
    if (e.target.classList.contains("news")) {
        e.target.style.transform = "scale(1)";
    }
});


// ==========================
// 🎠 CARRUSEL 1 (manual)
// ==========================

const track = document.getElementById("track");
let index = 0;

function getItemWidth() {
    return track.children[0].offsetWidth + 20; // gap
}

function getMaxIndex() {
    return track.children.length - 3;
}

function updateCarousel() {
    track.style.transform = `translateX(-${index * getItemWidth()}px)`;
}

document.querySelector(".next").addEventListener("click", () => {
    index = index < getMaxIndex() ? index + 1 : 0;
    updateCarousel();
});

document.querySelector(".prev").addEventListener("click", () => {
    index = index > 0 ? index - 1 : getMaxIndex();
    updateCarousel();
});


// ==========================
// 🎠 CARRUSEL 2 (auto + loop)
// ==========================

const track2 = document.getElementById("track2");
let index2 = 0;
let autoSlide;

// clonar para infinito
const items2 = Array.from(track2.children);
items2.forEach(item => {
    track2.appendChild(item.cloneNode(true));
});

// ancho dinámico
function getWidth2() {
    return document.querySelector(".viewport2").offsetWidth / 3;
}

function update2() {
    track2.style.transform = `translateX(-${index2 * getWidth2()}px)`;
}

// autoplay
function startAuto() {
    autoSlide = setInterval(() => {
        index2++;
        update2();

        if (index2 >= items2.length) {
            setTimeout(() => {
                track2.style.transition = "none";
                index2 = 0;
                update2();
                track2.offsetHeight;
                track2.style.transition = "transform 0.5s ease";
            }, 500);
        }
    }, 3000);
}

// detener autoplay
function stopAuto() {
    clearInterval(autoSlide);
}

// botones
document.querySelector(".next2").addEventListener("click", () => {
    stopAuto();
    index2++;
    update2();
});

document.querySelector(".prev2").addEventListener("click", () => {
    stopAuto();
    index2--;
    update2();
});

// responsive
window.addEventListener("resize", update2);

// iniciar
startAuto();