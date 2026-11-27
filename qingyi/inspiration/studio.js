const library = document.querySelector('.library');
const bench = library.querySelector('.workbench');
const choices = [...library.querySelectorAll('.action-list article')];
const heading = bench.querySelector('h2');
const outcome = bench.querySelector('.outcome');
const fullPrompt = bench.querySelector('.full-prompt');
const copyButton = bench.querySelector('.copy-prompt');
const status = library.querySelector('[role="status"]');
const shuffle = library.querySelector('.shuffle');
const narrowLayout = matchMedia('(max-width: 820px)');
const feedbackTimers = new WeakMap();
let current;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function control(className, text) {
  const button = element('button', className, text);
  button.type = 'button';
  return button;
}

function showFlashcards(pairs) {
  let index = 0;
  let showAnswer = false;
  const flip = control('flashcard');
  const face = element('span', 'card-face');
  const question = element('strong', 'card-wording');
  const hint = element('span', 'card-hint');
  flip.append(face, question, hint);
  const footer = element('div', 'card-controls');
  const previous = control('card-arrow', '←');
  const next = control('card-arrow', '→');
  previous.setAttribute('aria-label', '上一张闪卡');
  next.setAttribute('aria-label', '下一张闪卡');
  const count = element('span', 'card-count');
  footer.append(previous, count, next);

  function draw() {
    const pair = pairs[index];
    const text = pair.querySelector(showAnswer ? 'dd' : 'dt').textContent;
    flip.classList.toggle('answer', showAnswer);
    face.textContent = showAnswer ? '答案' : '问题';
    question.textContent = text;
    hint.textContent = showAnswer ? '↻  翻回问题' : '↻  翻面看答案';
    count.textContent = (index + 1) + ' / ' + pairs.length;
    flip.setAttribute('aria-label', [face.textContent, text, hint.textContent].join('，'));
  }
  function move(step) {
    index = (index + step + pairs.length) % pairs.length;
    showAnswer = false;
    draw();
    status.textContent = '第 ' + (index + 1) + ' 张，' + question.textContent;
  }
  flip.addEventListener('click', () => {
    showAnswer = !showAnswer;
    draw();
    status.textContent = face.textContent + '，' + question.textContent;
  });
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  draw();
  outcome.append(flip, footer);
}

function showChecklist(items) {
  const list = element('ul', 'checklist');
  const counter = element('p', 'task-count', '已完成 0 / ' + items.length);
  counter.setAttribute('role', 'status');
  for (const item of items) {
    const [owner, task, deadline] = item.textContent.split('｜');
    const row = element('li');
    const label = element('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    label.append(check, element('span', '', owner + ' · ' + task), element('small', '', deadline));
    row.append(label);
    list.append(row);
  }
  list.addEventListener('change', () => {
    counter.textContent = '已完成 ' + list.querySelectorAll(':checked').length + ' / ' + items.length;
  });
  outcome.append(list, counter);
}

function choose(card, { reveal = false, promptOpen = false } = {}) {
  current = card;
  const key = card.dataset.action;
  const name = card.querySelector('.action-name').textContent;
  for (const other of choices) {
    other.querySelector('.action-choice').setAttribute('aria-pressed', String(other === card));
  }
  bench.id = 'demo-' + key;
  bench.dataset.tone = card.dataset.tone;
  heading.textContent = name;
  const source = card.querySelector('.sample-source');
  const quote = bench.querySelector('blockquote');
  quote.textContent = source.textContent;
  quote.lang = source.lang || 'zh-Hans';
  const result = card.querySelector('.sample-result');
  outcome.replaceChildren();
  if (key === 'cards') {
    showFlashcards([...result.querySelectorAll('dl > div')]);
  } else if (key === 'tasks') {
    showChecklist([...result.querySelectorAll('li')]);
  } else {
    outcome.append(element('h3', 'result-label', '动作结果'), ...[...result.children].map(node => node.cloneNode(true)));
  }
  bench.querySelector('.active-note').textContent = card.querySelector('.prompt-note').textContent;
  fullPrompt.querySelector('p').textContent = card.querySelector('.prompt-text').textContent;
  fullPrompt.open = promptOpen;
  const returnLink = card.querySelector('.demo-return');
  bench.querySelector('.return-slot').replaceChildren(...(returnLink ? [returnLink.cloneNode(true)] : []));
  copyButton.textContent = '复制提示词';
  copyButton.setAttribute('aria-label', '复制「' + name + '」提示词');
  if (reveal) {
    bench.scrollIntoView({ block: 'start', behavior: 'instant' });
    heading.focus({ preventScroll: true });
  }
}

async function copyPrompt(card, button) {
  const prompt = card.querySelector('.prompt-text').textContent;
  const name = card.querySelector('.action-name').textContent;
  clearTimeout(feedbackTimers.get(button));
  try {
    await navigator.clipboard.writeText(prompt);
    status.textContent = '已复制「' + name + '」提示词。';
    if (button === copyButton && current !== card) return;
    button.dataset.copied = 'true';
    if (button === copyButton) button.textContent = '已复制';
  } catch {
    choose(card, { reveal: true, promptOpen: true });
    const range = document.createRange();
    range.selectNodeContents(fullPrompt.querySelector('p'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = '提示词已选中，请手动复制。';
    copyButton.textContent = '已选中，请手动复制';
    button = copyButton;
  }
  feedbackTimers.set(button, setTimeout(() => {
    delete button.dataset.copied;
    if (button === copyButton) button.textContent = '复制提示词';
  }, 2200));
}

function pick(card) {
  history.replaceState(history.state, '', '#demo-' + card.dataset.action);
  choose(card, { reveal: narrowLayout.matches });
  status.textContent = '已展示「' + heading.textContent + '」的示例。';
}

for (const card of choices) {
  const details = card.querySelector('details');
  const summary = card.querySelector('summary');
  const name = summary.querySelector('.action-name').textContent;
  const choice = control('action-choice');
  choice.append(...[...summary.children].map(node => node.cloneNode(true)));
  choice.addEventListener('click', () => pick(card));
  const copy = control('quick-copy');
  copy.title = '复制「' + name + '」提示词';
  copy.setAttribute('aria-label', '直接' + copy.title);
  copy.addEventListener('click', () => copyPrompt(card, copy));
  details.removeAttribute('id');
  details.hidden = true;
  card.prepend(choice, copy);
}

copyButton.addEventListener('click', () => copyPrompt(current, copyButton));
bench.querySelector('.pick-again').addEventListener('click', event => {
  event.preventDefault();
  library.querySelector('.action-picker').scrollIntoView({ block: 'start' });
  current.querySelector('.action-choice').focus({ preventScroll: true });
});
shuffle.addEventListener('click', () => {
  const others = choices.filter(card => card !== current);
  pick(others[Math.floor(Math.random() * others.length)]);
});
bench.hidden = false;
shuffle.hidden = false;
library.classList.add('interactive');
function followLink() {
  const linked = choices.find(card => '#demo-' + card.dataset.action === location.hash);
  if (linked) choose(linked, { reveal: true, promptOpen: true });
  else if (!current) choose(choices[0]);
}
followLink();
window.addEventListener('hashchange', followLink);
