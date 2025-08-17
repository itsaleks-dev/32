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

function makeCard(item) {
    const node = cardTpl.content.firstElementChild.cloneNode(true);
    const poster = node.querySelector(".movie__poster");
    const type = node.querySelector("[data-type]");
    const title = node.querySelector("[data-title]");
    const year = node.querySelector("[data-year]");
    const link = node.querySelector("[data-link]");

    poster.src =
        item.Poster && item.Poster !== "N/A" ? item.Poster : FALLBACK_POSTER;
    poster.alt = item.Title || "Без назви";
    poster.onerror = () => {
        poster.src = FALLBACK_POSTER;
    };

    type.textContent = item.Type || "title";
    title.textContent = item.Title || "Без назви";
    year.textContent = item.Year ? `Рік: ${item.Year}` : "Рік невідомий";
    link.href = `https://www.imdb.com/title/${item.imdbID}/`;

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
    if (!/^[a-z0-9]+$/i.test(API_KEY)) {
        throw new Error("invalid-api-key-format");
    }
    if (lastController) lastController.abort();
    lastController = new AbortController();

    const res = await fetch(getUrl(query), { signal: lastController.signal });
    if (!res.ok) {
        const err = new Error("http-error");
        err.status = res.status;
        throw err;
    }

    const data = await res.json();
    return data;
}

async function doSearch(query) {
    if (query.trim().length < 2) {
        clearResults();
        showMessage('ВВедіть щонайменше 2 символи для пошуку...', 'empty');
        return;
    }
    showMessage('Шукаю...');

    try {
        const data = await fetchMovies(query);

        if (data.Response === 'False') {
            if (/invalid api key/i.test(data.Error)) {
                showMessage('Невірнийц Api-ключ!', 'error');
            } else {
                showMessage(data.Error || 'Нічого не знайдено.', 'empty');
            }
            clearResults();
            return;
        }

        renderResults(data.Search);
        showMessage(`Знайдено ${data.totalResults} результатів`);
    } catch (err) {
        if (err.name === 'AbortError') return;

        if (err.message === 'Invalid-api-key-format') {
            showMessage('Api-ключ вказано некоретною Вкажіть лише сам ключ.', 'error');
        } else if (err.message === 'http-error') {
            if (err.status === 401) {
                showMessage('HTTP 401 - доступ заборонено. Перевірте API-ключ', 'error');
            } else {
                showMessage(`HTTP ${err.status} - помилка сервера.`, 'error');
            }
        } else {
            showMessage('Сталася помилка під час запиту', 'error');
        }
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