const API_KEY = "9ccbbfea";
const API_URL = "https://www.omdbapi.com/";

const searchBox = document.getElementById("searchBox");
const resultsList = document.getElementById("resultsList");
const infoLine = document.getElementById("infoLine");
const cardTpl = document.getElementById("movieCardTemplate");
const FALLBACK_POSTER =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 450'>
      <rect width='100%' height='100%' fill='#e6e8ef'/>
      <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle'
        fill='#6c7280' font-family='system-ui' font-size='18'>Без постера</text>
    </svg>
  `);

let lastController = null;

function showMessage(text, kind = "info") {
    infoLine.textContent = text || "";
    infoLine.classList.remove("error-line", "empty-line");
}

function clearResults() {
    resultsList.innerHTML = "";
}

function makeCard({ Poster, Type, Title, Year, imdbID}) {
    const node = cardTpl.content.firstElementChild.cloneNode(true);
    const poster = node.querySelector(".movie__poster");
    const type = node.querySelector("[data-type]");
    const title = node.querySelector("[data-title]");
    const year = node.querySelector("[data-year]");
    const link = node.querySelector("[data-link]");
    const fallback = FALLBACK_POSTER;

    poster.src = (Poster && Poster !== 'N/A') ? Poster : fallback;
    poster.alt = Title || 'Без назви';
    poster.onerror = () => (poster.src = fallback);

    type.textContent = Type || 'title';
    title.textContent = Title || 'Без назви';
    year.textContent = Year ? `Рік: ${Year}` : 'Рік невідомий';
    link.href = `https://www.imdb.com/title/${imdbID}/`;

    return node;
}

function renderResults(list) {
    clearResults();
    const frag = document.createDocumentFragment();
    list.forEach((item) => frag.appendChild(makeCard(item)));
    resultsList.appendChild(frag);
}

function getUrl(query) {
    const params = new URLSearchParams({
        apikey: API_KEY,
        s: query.trim(),
    });
    return `${API_URL}?${params.toString()}`;
}

async function fetchMovies(query) {
    if (!/^[a-z0-9]+$/i.test(API_KEY)) throw new Error('invalid-api-key-format');
    lastController?.abort();
    lastController = new AbortController();

    const res = await fetch(getUrl(query), { signal: lastController.signal });
    if (!res.ok) throw Object.assign(new Error('http-error'), { status: res.status });

    return res.json();
}

async function doSearch(query) {
  query = query.trim();
  if (query.length < 2) {
    clearResults();
    showMessage("Введіть щонайменше 2 символи для пошуку...", "empty");
    return;
  }

  showMessage("Шукаю...");

  try {
    const data = await fetchMovies(query);

    if (data.Response === "False") {
      showMessage(
        /invalid api key/i.test(data.Error)
          ? "Невірний API-ключ!"
          : data.Error || "Нічого не знайдено.",
        /invalid api key/i.test(data.Error) ? "error" : "empty"
      );
      clearResults();
      return;
    }

    renderResults(data.Search);
    showMessage(`Знайдено ${data.totalResults} результатів`);
  } catch (err) {
    if (err.name === "AbortError") return;

    const messages = {
      "invalid-api-key-format": "API-ключ вказано некоректно. Вкажіть лише сам ключ.",
      "http-error": err.status === 401
        ? "HTTP 401 — доступ заборонено. Перевірте API-ключ."
        : `HTTP ${err.status} — помилка сервера.`,
    };

    showMessage(messages[err.message] || "Сталася помилка під час запиту.", "error");
    console.error(err);
  }
}

function debounce(fn, ms = 1000) {
    let timer;
    return(...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), ms);
    }
}

searchBox.addEventListener(
    'input',
    debounce((e) => {
        doSearch(e.target.value);
    })
);