const HISTORY_KEY = "weatherRecentSearches";
const MAX_HISTORY = 6;

const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const statusMsg = document.getElementById("status-msg");
const weatherCard = document.getElementById("weather-card");
const historyList = document.getElementById("history-list");
const clearBtn = document.getElementById("clear-history");

const weatherDescriptions = {
  0: "صماء / صافٍ",
  1: "غائم جزئياً",
  2: "غائم جزئياً",
  3: "غائم كلياً",
  45: "ضباب",
  61: "أمطار خفيفة",
  63: "أمطار متوسطة",
  80: "زخات مطرية",
  95: "عاصفة رعدية"
};

function getHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(city) {
  const normalized = city.trim();
  const updated = [
    normalized,
    ...getHistory().filter((item) => item.toLowerCase() !== normalized.toLowerCase())
  ].slice(0, MAX_HISTORY);

  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
   
  }
  renderHistory();
}

function renderHistory() {
  const items = getHistory();
  historyList.innerHTML = "";

  items.forEach((city) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = city;
    btn.addEventListener("click", () => {
      input.value = city;
      fetchWeather(city);
    });
    li.appendChild(btn);
    historyList.appendChild(li);
  });
}

async function fetchWeather(city) {
  const query = city.trim();
  if (!query) return;

  statusMsg.textContent = "جاري جلب بيانات الطقس...";
  weatherCard.classList.add("hidden");

  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=ar`
    );
    if (!geoRes.ok) throw new Error("فشل الاتصال بخدمة تحديد المدينة");
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("لم يتم العثور على المدينة المطلوبة");
    }

    const { name, country, latitude, longitude } = geoData.results[0];

    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`
    );
    if (!wxRes.ok) throw new Error("فشل جلب بيانات الطقس");
    const wxData = await wxRes.json();

    const current = wxData.current;
    document.getElementById("city-name").textContent = `${name}، ${country}`;
    document.getElementById("temp-value").textContent = Math.round(current.temperature_2m);
    document.getElementById("condition-text").textContent =
      weatherDescriptions[current.weather_code] || `رمز الطقس: ${current.weather_code}`;
    document.getElementById("humidity-value").textContent = current.relative_humidity_2m;
    document.getElementById("wind-value").textContent = Math.round(current.wind_speed_10m);

    weatherCard.classList.remove("hidden");
    statusMsg.textContent = "";
    saveHistory(name);
  } catch (err) {
    statusMsg.textContent = err.message || "حدث خطأ غير متوقع";
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  fetchWeather(input.value);
});

clearBtn.addEventListener("click", () => {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
});

renderHistory();