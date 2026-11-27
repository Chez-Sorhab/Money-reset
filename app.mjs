import { questions } from './data.mjs';
import { scoreDiagnostic } from './scoring.mjs';

const select = id => document.getElementById(id);
const form = select('question');
const options = select('options');
const results = select('results');
const layout = document.querySelector('.layout');
const progress = select('progress');
const error = select('error');
const title = select('question-title');
const introMeta = document.querySelector('.intro-meta');
const questionCount = document.createElement('span');
questionCount.textContent = '▤  ' + questions.length + ' questions';
introMeta.prepend(questionCount);
const answers = new Array(questions.length);
let current = 0;

function updateProgress() {
  progress.value = answers.filter(Number.isInteger).length;
  select('percent').textContent = Math.round(100 * progress.value / progress.max) + ' % terminé';
}

function showQuestion(moveFocus = true) {
  const question = questions[current];
  select('step').textContent = 'QUESTION ' + (current + 1) + ' SUR ' + questions.length;
  title.textContent = question.title;
  select('hint').textContent = question.hint;
  error.textContent = '';
  select('back').disabled = current === 0;
  select('next').textContent = current === questions.length - 1 ? 'Voir mes résultats' : 'Continuer';
  options.replaceChildren();
  question.options.forEach((text, index) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'answer';
    input.value = index;
    input.checked = answers[current] === index;
    const caption = document.createElement('span');
    caption.textContent = text;
    label.append(input, caption);
    options.append(label);
  });
  updateProgress();
  if (moveFocus) title.focus();
}

options.addEventListener('change', event => {
  answers[current] = Number(event.target.value);
  error.textContent = '';
  updateProgress();
});
select('back').addEventListener('click', () => {
  if (current > 0) {
    current--;
    showQuestion();
  }
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!Number.isInteger(answers[current])) {
    error.textContent = 'Choisis une réponse pour continuer.';
    options.querySelector('input').focus();
    return;
  }

  if (current < questions.length - 1) {
    current++;
    showQuestion();
    return;
  }

  const result = scoreDiagnostic(answers);
  if (result) {
    showResults(result);
  } else {
    current = questions.findIndex((_, index) => !Number.isInteger(answers[index]));
    showQuestion();
    error.textContent = 'Le diagnostic a besoin de toutes tes réponses.';
  }
});

function showResults(result) {
  const { score, profile, dimensions, strengths, priorities, income, coverage } = result;
  const incomeMessage = [
    'Sans revenu actuellement, tu peux partir de tes dépenses essentielles et des soutiens accessibles.',
    'Avec des revenus irréguliers, base tes dépenses proches sur les sommes déjà reçues.',
    'Avec des revenus réguliers, repère les dates de rentrée et les échéances proches.'
  ][income];
  const coverageMessage = [
    'Quand l’essentiel est difficile à couvrir, donne la priorité aux besoins urgents et aux soutiens disponibles.',
    'Si la marge varie d’une semaine à l’autre, ajuste tes engagements selon ce qui est disponible.',
    'Si tes essentiels sont généralement couverts, vérifie ce qui reste avant de fixer un objectif.'
  ][coverage];

  // Le contenu inséré vient uniquement du catalogue éditorial et de valeurs calculées.
  results.innerHTML = `
    <header class="result-hero">
      <div><span class="edition">TON DIAGNOSTIC MONEY RESET</span><h2 id="result-title" tabindex="-1">${profile.title}</h2><p>${profile.description}</p></div>
      <div class="score"><strong>${score}</strong><span>/ 100 · score indicatif</span></div>
    </header>
    <div class="result-grid">
      <section class="panel">
        <h3>Tes habitudes en détail</h3>
        <ul class="bars">${[...dimensions].reverse().map(item => `<li><div><span>${item.label}</span><strong>${item.score} %</strong></div><meter aria-label="${item.label}" min="0" max="100" value="${item.score}">${item.score} %</meter></li>`).join('')}</ul>
        <details><summary>Comment le score est-il calculé ?</summary><p>Chaque réponse d’habitude vaut 0, 1 ou 2 points. Chaque dimension rapporte un pourcentage calculé sur ses points possibles. Le score est la moyenne des huit dimensions, arrondie à l’unité. Les deux questions de contexte ne changent pas la note. Les profils commencent à 0, 40 et 70 points. À égalité entre dimensions, l’ordre de présentation des thèmes départage les priorités.</p></details>
      </section>
      <div class="result-stack">
        <section class="panel"><h3>Tes points forts</h3>${strengths.length ? `<ul>${strengths.map(item => `<li>${item.label}</li>`).join('')}</ul>` : '<p>Aucune dimension n’atteint encore 75 %. Les résultats par thème te montrent les habitudes que tu as déjà commencé à adopter.</p>'}</section>
        <section class="panel"><h3>Ton contexte</h3><p>${incomeMessage}</p><p>${coverageMessage}</p></section>
        <section class="panel action-panel"><h3>Ton action dans les 24 heures</h3><p>${priorities[0]?.action ?? 'Note deux habitudes qui t’aident déjà et choisis un jour fixe pour refaire le point dans une semaine.'}</p></section>
      </div>
    </div>
    <section class="panel priorities"><h3>Tes priorités</h3>${priorities.length ? `<ol>${priorities.map(item => `<li><strong>${item.label}</strong><p>${item.advice}</p></li>`).join('')}</ol>` : '<p>Tes réponses ne font ressortir aucune difficulté particulière. Continue à ajuster ton budget quand ta situation change.</p>'}</section>
    <p class="notice">Ce diagnostic est un outil pédagogique. Il ne constitue pas une évaluation financière professionnelle et n’a pas fait l’objet d’une validation scientifique.</p>
    <section class="offer"><div><span class="edition">LE GUIDE PRATIQUE SUR 30 JOURS</span><h3>MONEY RESET</h3><p>${priorities.length ? `Ton diagnostic te donne un point de départ : ${priorities.map(item => item.label.toLowerCase()).join(', ')}. Le guide te propose un cadre sur 30 jours pour travailler tes habitudes à ton rythme.` : 'Le guide te propose un cadre sur 30 jours pour entretenir les habitudes qui te servent déjà.'}</p></div><div><strong>2 000 FCFA</strong><a class="button" rel="noreferrer" href="https://xvwrgmlh.mychariow.store">Acheter le guide</a></div></section>
    <div class="result-actions"><button type="button" id="restart" class="quiet">Recommencer</button><button type="button" id="print">Imprimer / PDF</button></div>
  `;

  layout.hidden = true;
  results.hidden = false;
  window.scrollTo(0, 0);
  select('result-title').focus();
  select('print').addEventListener('click', () => window.print());
  select('restart').addEventListener('click', () => {
    answers.fill(undefined);
    current = 0;
    results.hidden = true;
    results.replaceChildren();
    layout.hidden = false;
    window.scrollTo(0, 0);
    showQuestion();
  });
}

progress.max = questions.length;
showQuestion(false);
