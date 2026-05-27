/* ============================================================
   CONFIG
============================================================ */
const WEATHER_API_KEY = "157b08d5ba5e018ceb34184daa75badb"; // <-- Replace this
const WEATHER_API_URL = "https://api.openweathermap.org/data/2.5/";


/* DOM */
const mainTemp = document.getElementById("mainTemp");
const conditionEl = document.getElementById("condition");
const locationEl = document.getElementById("location");
const feelsLikeEl = document.getElementById("feelsLike");
const highLowEl = document.getElementById("highLow");
const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const forecastEl = document.getElementById("forecast");

const audioVis = document.getElementById("audioVis");
const ctxVis = audioVis.getContext("2d");

/* Resize waveform canvas */
function resizeVis() {
    audioVis.width = window.innerWidth;
    audioVis.height = 120;
}
resizeVis();
window.addEventListener("resize", resizeVis);

/* WEATHER */
async function getWeather(lat, lon) {
    const res = await fetch(`${WEATHER_API_URL}weather?lat=${lat}&lon=${lon}&units=metric&appid=${WEATHER_API_KEY}`);
    return res.json();
}

async function getForecast(lat, lon) {
    const res = await fetch(`${WEATHER_API_URL}forecast?lat=${lat}&lon=${lon}&units=metric&appid=${WEATHER_API_KEY}`);
    return res.json();
}

function renderForecast(list) {
    forecastEl.innerHTML = "";
    const daily = list.filter(i => i.dt_txt.includes("12:00:00")).slice(0, 5);

    daily.forEach(day => {
        const date = new Date(day.dt * 1000);
        const weekday = date.toLocaleDateString("en-US", { weekday: "short" });

        forecastEl.innerHTML += `
            <div class="forecast-day">
                <img src="https://openweathermap.org/img/wn/${day.weather[0].icon}.png">
                <div class="day">${weekday}</div>
                <div class="temp">${Math.round(day.main.temp)}°</div>
            </div>
        `;
    });
}

/* MUSIC PLAYER + ANALYZER */
const tracks = [
    { name: "Blue Drift", file: "music/track1.mp3" },
    { name: "Calm Horizon", file: "music/track2.mp3" },
    { name: "Night Air", file: "music/track3.mp3" },
    { name: "Alobi- Give Me More", file: "music/edit.mp3" }
];

let currentTrack = 0;
let audio = new Audio();
let audioCtx, analyzer, freqData;

function loadTrack(i) {
    audio.src = tracks[i].file;
    audio.load();
    document.getElementById("trackName").textContent = tracks[i].name;
}

function initAnalyzer() {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = audioCtx.createMediaElementSource(audio);
    analyzer = audioCtx.createAnalyser();
    analyzer.fftSize = 1024;
    freqData = new Uint8Array(analyzer.frequencyBinCount);
    src.connect(analyzer);
    analyzer.connect(audioCtx.destination);
}

document.getElementById("playPause").onclick = async () => {
    if (!audioCtx) initAnalyzer();
    if (audio.paused) {
        await audio.play();
        playPause.textContent = "⏸";
    } else {
        audio.pause();
        playPause.textContent = "▶";
    }
};

document.getElementById("nextTrack").onclick = () => {
    currentTrack = (currentTrack + 1) % tracks.length;
    loadTrack(currentTrack);
    audio.play();
};

document.getElementById("volume").oninput = e => {
    audio.volume = e.target.value;
};

loadTrack(currentTrack);

/* WAVEFORM VISUALIZER */
function drawWaveform() {
    requestAnimationFrame(drawWaveform);

    if (!analyzer) {
        ctxVis.clearRect(0, 0, audioVis.width, audioVis.height);
        return;
    }

    analyzer.getByteTimeDomainData(freqData);

    ctxVis.clearRect(0, 0, audioVis.width, audioVis.height);

    ctxVis.lineWidth = 3;
    ctxVis.strokeStyle = "rgba(255,255,255,0.9)";
    ctxVis.shadowBlur = 15;
    ctxVis.shadowColor = "white";

    ctxVis.beginPath();

    const slice = audioVis.width / freqData.length;
    let x = 0;

    for (let i = 0; i < freqData.length; i++) {
        const v = freqData[i] / 255;
        const y = v * audioVis.height * 0.8 + 20;

        if (i === 0) ctxVis.moveTo(x, y);
        else ctxVis.lineTo(x, y);

        x += slice;
    }

    ctxVis.stroke();
}
drawWaveform();

/* LOCATION + WEATHER INIT */
navigator.geolocation.getCurrentPosition(async pos => {
    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;

    const weather = await getWeather(lat, lon);
    const forecast = await getForecast(lat, lon);

    mainTemp.textContent = `${Math.round(weather.main.temp)}°`;
    conditionEl.textContent = weather.weather[0].description;
    locationEl.textContent = weather.name;

    feelsLikeEl.textContent = `${Math.round(weather.main.feels_like)}°`;
    highLowEl.textContent = `${Math.round(weather.main.temp_max)}° / ${Math.round(weather.main.temp_min)}°`;
    humidityEl.textContent = `${weather.main.humidity}%`;
    windEl.textContent = `${Math.round(weather.wind.speed)} mph`;

    renderForecast(forecast.list);
}, () => {
    locationEl.textContent = "Location blocked";
});
