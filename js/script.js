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

  function showMessage(text, kind = 'info') {
    infoLine.textContent = text || '';
    infoLine.classList.remove('error-line', 'empty-line');
  }

  function clearResults() {
    resultsList.innerHTML = '';
  }