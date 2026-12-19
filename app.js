const functions = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sqrt: Math.sqrt,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
  abs: Math.abs,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
};

function tokenize(source) {
  const tokens = [];
  let position = 0;
  while (position < source.length) {
    const rest = source.slice(position);
    if (/^\s+/.test(rest)) {
      position += rest.match(/^\s+/)[0].length;
      continue;
    }
    const number = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);
    const identifier = rest.match(/^[a-z]+/i);
    if (number) {
      tokens.push({ type: "number", value: Number(number[0]) });
      position += number[0].length;
    } else if (rest[0] === "π") {
      tokens.push({ type: "identifier", value: "pi" });
      position += 1;
    } else if (identifier) {
      tokens.push({ type: "identifier", value: identifier[0].toLowerCase() });
      position += identifier[0].length;
    } else if ("+-*/^()".includes(rest[0])) {
      tokens.push({ type: rest[0], value: rest[0] });
      position += 1;
    } else {
      throw new Error(`Невідомий символ: «${rest[0]}».`);
    }
  }
  return tokens;
}

function parseExpression(source) {
  const tokens = tokenize(source);
  let index = 0;
  const peek = () => tokens[index];
  const take = (type) => {
    if (peek()?.type !== type) return false;
    index += 1;
    return true;
  };
  const expect = (type) => {
    if (!take(type)) throw new Error("Перевір дужки та оператори у формулі.");
  };

  function primary() {
    if (take("+")) return primary();
    if (take("-")) {
      const operand = primary();
      return (x) => -operand(x);
    }
    if (take("(")) {
      const value = sum();
      expect(")");
      return value;
    }
    const token = peek();
    if (token?.type === "number") {
      index += 1;
      return () => token.value;
    }
    if (token?.type === "identifier") {
      index += 1;
      if (token.value === "x") return (x) => x;
      if (token.value === "pi" || token.value === "π") return () => Math.PI;
      if (token.value === "e") return () => Math.E;
      if (!Object.hasOwn(functions, token.value)) {
        throw new Error(`Не знаю функцію «${token.value}».`);
      }
      expect("(");
      const argument = sum();
      expect(")");
      return (x) => functions[token.value](argument(x));
    }
    throw new Error("Почни з числа, x, функції або дужок.");
  }

  function power() {
    const left = primary();
    if (take("^")) {
      const right = unary();
      return (x) => left(x) ** right(x);
    }
    return left;
  }

  function unary() {
    if (take("+")) return unary();
    if (take("-")) {
      const operand = unary();
      return (x) => -operand(x);
    }
    return power();
  }

  function product() {
    let value = unary();
    while (peek()?.type === "*" || peek()?.type === "/") {
      const operator = tokens[index++].type;
      const right = unary();
      const previous = value;
      value = operator === "*"
        ? (x) => previous(x) * right(x)
        : (x) => previous(x) / right(x);
    }
    return value;
  }

  function sum() {
    let value = product();
    while (peek()?.type === "+" || peek()?.type === "-") {
      const operator = tokens[index++].type;
      const right = product();
      const previous = value;
      value = operator === "+"
        ? (x) => previous(x) + right(x)
        : (x) => previous(x) - right(x);
    }
    return value;
  }

  if (!tokens.length) throw new Error("Введи формулу для побудови графіка.");
  const expression = sum();
  if (index !== tokens.length) throw new Error("У формулі залишилися зайві символи.");
  return expression;
}

const expressionDisplay = document.querySelector("#calc-expression");
const resultDisplay = document.querySelector("#calc-result");
let calculatorInput = "";
let showingResult = true;

function formatNumber(number) {
  if (!Number.isFinite(number)) throw new Error("Результат не є скінченним числом.");
  return Number(number.toPrecision(10)).toString();
}

function calculate() {
  if (!calculatorInput.trim()) return;
  try {
    const answer = parseExpression(calculatorInput)(0);
    expressionDisplay.textContent = `${calculatorInput} =`;
    resultDisplay.textContent = formatNumber(answer);
    calculatorInput = formatNumber(answer);
    showingResult = true;
  } catch (error) {
    expressionDisplay.textContent = error.message;
    resultDisplay.textContent = "Помилка";
    showingResult = true;
  }
}

function appendCalculatorValue(value) {
  if (showingResult && /[0-9.(πe]|sin|cos|tan|sqrt|ln|log|abs|exp|asin|acos|atan|floor|ceil|round/.test(value)) {
    calculatorInput = "";
  }
  calculatorInput += value.replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-");
  expressionDisplay.textContent = calculatorInput;
  resultDisplay.textContent = "…";
  showingResult = false;
}

document.querySelector(".calc-keys").addEventListener("click", (event) => {
  const key = event.target.closest("button");
  if (!key) return;
  if (key.dataset.action === "clear") {
    calculatorInput = "";
    expressionDisplay.textContent = "Спробуй, наприклад, sin(π / 2)";
    resultDisplay.textContent = "0";
    showingResult = true;
  } else if (key.dataset.action === "backspace") {
    calculatorInput = calculatorInput.slice(0, -1);
    expressionDisplay.textContent = calculatorInput || "Введи вираз";
    resultDisplay.textContent = "…";
    showingResult = false;
  } else if (key.dataset.action === "calculate") {
    calculate();
  } else {
    appendCalculatorValue(key.dataset.value);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
  if (event.key === "Enter") {
    event.preventDefault();
    calculate();
  } else if (event.key === "Escape") {
    document.querySelector("#lesson-dialog").close();
  } else if (/^[0-9.+\-*/^()]$/.test(event.key)) {
    appendCalculatorValue(event.key);
  } else if (event.key === "Backspace" && !showingResult) {
    calculatorInput = calculatorInput.slice(0, -1);
    expressionDisplay.textContent = calculatorInput || "Введи вираз";
  }
});

const canvas = document.querySelector("#function-graph");
const context = canvas.getContext("2d");
const graphForm = document.querySelector("#graph-form");
const graphInput = document.querySelector("#function-input");
const graphError = document.querySelector("#graph-error");
const graphLabel = document.querySelector("#graph-label");

function drawGraph(source) {
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);

  const midX = width / 2;
  const midY = height / 2;
  const scale = Math.min(width / 12, height / 6);
  context.clearRect(0, 0, width, height);
  context.lineWidth = 1;
  context.strokeStyle = "#dce6dc";
  context.fillStyle = "#809086";
  context.font = "9px 'DM Mono', monospace";

  for (let x = Math.ceil(-midX / scale); x <= midX / scale; x += 1) {
    const px = midX + x * scale;
    context.beginPath();
    context.moveTo(px, 0);
    context.lineTo(px, height);
    context.stroke();
    if (x && x % 2 === 0) context.fillText(String(x), px + 3, midY + 13);
  }
  for (let y = Math.ceil(-midY / scale); y <= midY / scale; y += 1) {
    const py = midY + y * scale;
    context.beginPath();
    context.moveTo(0, py);
    context.lineTo(width, py);
    context.stroke();
    if (y && y % 2 === 0) context.fillText(String(-y), midX + 5, py - 3);
  }
  context.strokeStyle = "#91a699";
  context.lineWidth = 1.3;
  context.beginPath();
  context.moveTo(0, midY);
  context.lineTo(width, midY);
  context.moveTo(midX, 0);
  context.lineTo(midX, height);
  context.stroke();

  const fn = parseExpression(source);
  context.strokeStyle = "#28745a";
  context.lineWidth = 2.5;
  context.lineJoin = "round";
  context.beginPath();
  let drawing = false;
  for (let px = 0; px <= width; px += 1) {
    const x = (px - midX) / scale;
    const y = fn(x);
    const py = midY - y * scale;
    if (!Number.isFinite(py) || Math.abs(py) > height * 5) {
      drawing = false;
      continue;
    }
    if (!drawing) {
      context.moveTo(px, py);
      drawing = true;
    } else {
      context.lineTo(px, py);
    }
  }
  context.stroke();
}

function updateGraph(source) {
  try {
    drawGraph(source);
    graphError.textContent = "";
    graphLabel.textContent = `y = ${source}`;
  } catch (error) {
    graphError.textContent = error.message;
  }
}

graphForm.addEventListener("submit", (event) => {
  event.preventDefault();
  updateGraph(graphInput.value);
});
document.querySelector(".graph-examples").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-function]");
  if (!button) return;
  graphInput.value = button.dataset.function;
  updateGraph(graphInput.value);
});
window.addEventListener("resize", () => updateGraph(graphInput.value));
updateGraph(graphInput.value);

const gradeLessons = [
  {
    id: "grade-1", tab: "1 клас", topic: "Додавання до 20",
    intro: "Додаємо числа, переходячи через десяток: спочатку доповнюємо перше число до 10, потім додаємо решту.",
    example: "8 + 5 = 8 + 2 + 3 = 13",
    questions: [
      { q: "Скільки буде 7 + 6?", options: ["12", "13", "14"], answer: 1, why: "7 + 3 = 10, і ще 3 — разом 13." },
      { q: "Скільки буде 15 − 8?", options: ["7", "8", "6"], answer: 0, why: "15 − 5 = 10, ще −3 = 7." },
      { q: "Яке число більше за 12 на 4?", options: ["16", "14", "18"], answer: 0, why: "12 + 4 = 16." },
    ],
  },
  {
    id: "grade-2", tab: "2 клас", topic: "Множення та ділення",
    intro: "Множення — це додавання однакових чисел кілька разів. Ділення допомагає розподілити число на рівні частини.",
    example: "4 × 3 = 3 + 3 + 3 + 3 = 12; 12 ÷ 4 = 3",
    questions: [
      { q: "Скільки буде 3 × 5?", options: ["8", "15", "12"], answer: 1, why: "3 × 5 — це п’ять трійок: 15." },
      { q: "Скільки буде 20 ÷ 4?", options: ["4", "5", "6"], answer: 1, why: "У 20 є п’ять груп по 4." },
      { q: "У 4 коробках по 2 олівці. Скільки олівців?", options: ["6", "8", "10"], answer: 1, why: "4 × 2 = 8." },
    ],
  },
  {
    id: "grade-3", tab: "3 клас", topic: "Письмове множення й периметр",
    intro: "Множимо багатоцифрове число на одноцифрове по розрядах. Периметр — сума довжин усіх сторін фігури.",
    example: "23 × 3 = 20 × 3 + 3 × 3 = 69; квадрат зі стороною 4 см має P = 16 см",
    questions: [
      { q: "Скільки буде 24 × 3?", options: ["62", "72", "82"], answer: 1, why: "20 × 3 + 4 × 3 = 60 + 12 = 72." },
      { q: "Периметр прямокутника зі сторонами 3 см і 5 см?", options: ["8 см", "15 см", "16 см"], answer: 2, why: "P = 3 + 5 + 3 + 5 = 16 см." },
      { q: "Скільки буде 56 ÷ 7?", options: ["7", "8", "9"], answer: 1, why: "7 × 8 = 56, отже 56 ÷ 7 = 8." },
    ],
  },
  {
    id: "grade-4", tab: "4 клас", topic: "Дроби та великі числа",
    intro: "Дріб показує, на скільки рівних частин поділили ціле і скільки таких частин узяли. У десятковому записі дробова частина стоїть після коми.",
    example: "3/4 — це три з чотирьох рівних частин; 2,5 + 1,2 = 3,7",
    questions: [
      { q: "Який дріб дорівнює половині?", options: ["1/2", "1/3", "2/3"], answer: 0, why: "Половина — одна з двох рівних частин." },
      { q: "Скільки буде 3,4 + 0,5?", options: ["3,9", "3,5", "4,0"], answer: 0, why: "34 десятих + 5 десятих = 39 десятих, тобто 3,9." },
      { q: "Скільки сантиметрів у 2 метрах?", options: ["20", "200", "2000"], answer: 1, why: "1 м = 100 см, тому 2 м = 200 см." },
    ],
  },
  {
    id: "grade-5", tab: "5 клас", topic: "Звичайні дроби",
    intro: "Щоб додати дроби з однаковими знаменниками, додаємо чисельники, а знаменник залишаємо. Дріб можна скоротити на спільний дільник.",
    example: "2/7 + 3/7 = 5/7; 6/8 = 3/4",
    questions: [
      { q: "Скільки буде 2/9 + 4/9?", options: ["6/9", "2/9", "4/18"], answer: 0, why: "Додаємо чисельники: 2 + 4 = 6, знаменник лишається 9." },
      { q: "На що скорочується 8/12?", options: ["2/3", "3/4", "4/5"], answer: 0, why: "Ділимо чисельник і знаменник на 4: 8/12 = 2/3." },
      { q: "Скільки буде 2,5 × 2?", options: ["4,5", "5", "5,5"], answer: 1, why: "2,5 + 2,5 = 5." },
    ],
  },
  {
    id: "grade-6", tab: "6 клас", topic: "Відсотки та пропорції",
    intro: "Відсоток — це сота частина числа. Пропорція — рівність двох відношень; невідоме можна знайти множенням навхрест.",
    example: "20% від 150 = 0,2 × 150 = 30; якщо x/4 = 6/8, то x = 3",
    questions: [
      { q: "Знайди 10% від 240.", options: ["24", "2,4", "40"], answer: 0, why: "10% — це одна десята: 240 ÷ 10 = 24." },
      { q: "Скороти відношення 12 : 18.", options: ["3 : 4", "2 : 3", "4 : 5"], answer: 1, why: "Обидва числа діляться на 6: 12 : 18 = 2 : 3." },
      { q: "Яке число є протилежним до −7?", options: ["−7", "0", "7"], answer: 2, why: "Протилежні числа мають однакову відстань від нуля й різні знаки." },
    ],
  },
  {
    id: "grade-7", tab: "7 клас", topic: "Вирази та лінійні рівняння",
    intro: "Подібні доданки можна об’єднувати. Щоб розв’язати рівняння, виконуй однакові дії з обома його частинами.",
    example: "3x + 5 = 17 → 3x = 12 → x = 4",
    questions: [
      { q: "Розв’яжи: x + 9 = 14.", options: ["5", "23", "6"], answer: 0, why: "Віднімаємо 9 з обох частин: x = 14 − 9 = 5." },
      { q: "Спрости: 4a + 2a.", options: ["6a", "6a²", "8a"], answer: 0, why: "Додаємо коефіцієнти: 4a + 2a = 6a." },
      { q: "Розв’яжи: 5x = 35.", options: ["6", "7", "30"], answer: 1, why: "Ділимо обидві частини на 5: x = 7." },
    ],
  },
  {
    id: "grade-8", tab: "8 клас", topic: "Лінійні функції та рівняння",
    intro: "Лінійна функція y = kx + b задає пряму. Розв’язок рівняння — значення, яке перетворює його на правильну рівність.",
    example: "Для y = 2x + 1 при x = 3 маємо y = 7; 2x − 6 = 0 → x = 3",
    questions: [
      { q: "Який нахил має пряма y = 3x − 2?", options: ["−2", "3", "1"], answer: 1, why: "У записі y = kx + b нахил — коефіцієнт k, тобто 3." },
      { q: "Чому дорівнює y = 2x + 1 при x = 4?", options: ["8", "9", "10"], answer: 1, why: "Підставляємо: y = 2 × 4 + 1 = 9." },
      { q: "Розв’яжи: 2x − 6 = 0.", options: ["2", "3", "6"], answer: 1, why: "2x = 6, тому x = 3." },
    ],
  },
  {
    id: "grade-9", tab: "9 клас", topic: "Квадратні рівняння",
    intro: "Квадратне рівняння має вигляд ax² + bx + c = 0. Дискримінант D = b² − 4ac допомагає визначити корені.",
    example: "x² − 5x + 6 = 0; D = 25 − 24 = 1; корені: x = 2 і x = 3",
    questions: [
      { q: "Чому дорівнює дискримінант x² − 4x + 3 = 0?", options: ["4", "0", "16"], answer: 0, why: "D = (−4)² − 4 × 1 × 3 = 16 − 12 = 4." },
      { q: "Які корені має x² − 9 = 0?", options: ["3 і −3", "9 і −9", "0 і 9"], answer: 0, why: "(x − 3)(x + 3) = 0, тому x = 3 або x = −3." },
      { q: "Яке число є √81?", options: ["8", "9", "−9"], answer: 1, why: "9 × 9 = 81, а арифметичний квадратний корінь невід’ємний." },
    ],
  },
  {
    id: "grade-10", tab: "10 клас", topic: "Тригонометрія та степені",
    intro: "Тригонометричні функції пов’язують кути й сторони трикутника. Основна тотожність sin²x + cos²x = 1 справджується для будь-якого x.",
    example: "sin(30°) = 1/2; 2³ × 2² = 2⁵ = 32",
    questions: [
      { q: "Чому дорівнює sin(30°)?", options: ["1/2", "√3/2", "1"], answer: 0, why: "Це одне з основних значень синуса: sin(30°) = 1/2." },
      { q: "Спрости: a³ × a⁴.", options: ["a¹²", "a⁷", "2a⁷"], answer: 1, why: "При множенні степенів з однаковою основою показники додаються." },
      { q: "Яка основна тригонометрична тотожність?", options: ["sin x + cos x = 1", "sin²x + cos²x = 1", "tan x = sin x + cos x"], answer: 1, why: "Квадрати синуса й косинуса одного кута в сумі дорівнюють 1." },
    ],
  },
  {
    id: "grade-11", tab: "11 клас", topic: "Похідна, інтеграл і ймовірність",
    intro: "Похідна показує швидкість зміни функції, визначений інтеграл — накопичену площу, а ймовірність — частку сприятливих результатів.",
    example: "(x²)′ = 2x; ∫₀² x dx = 2; P(парне на кубику) = 3/6 = 1/2",
    questions: [
      { q: "Знайди похідну f(x) = x³.", options: ["3x²", "x²", "3x"], answer: 0, why: "За правилом степеня (xⁿ)′ = n·xⁿ⁻¹, отже (x³)′ = 3x²." },
      { q: "Яка ймовірність викинути парне число на кубику?", options: ["1/3", "1/2", "2/3"], answer: 1, why: "Три з шести граней парні: 3/6 = 1/2." },
      { q: "Чому дорівнює ∫₀¹ 2x dx?", options: ["1", "2", "0"], answer: 0, why: "Первісна 2x — x²; x² від 0 до 1 дорівнює 1." },
    ],
  },
  {
    id: "higher", tab: "Вища математика", topic: "Університетський курс",
    intro: "Збирай теми вищої математики в одному місці: границі, похідні, інтеграли, вектори та матриці. Спершу розбери приклад, потім перевір себе.",
    example: "limₓ→₂ (x² − 4)/(x − 2) = 4; (x²)′ = 2x; ∫₀² x dx = 2",
    questions: [
      { q: "Яка похідна функції f(x) = sin(x)?", options: ["cos(x)", "−cos(x)", "−sin(x)"], answer: 0, why: "Стандартне правило: (sin x)′ = cos x." },
      { q: "Чому дорівнює визначник матриці [[2, 1], [3, 4]]?", options: ["5", "8", "11"], answer: 0, why: "Для 2×2 визначник ad − bc: 2×4 − 1×3 = 5." },
      { q: "Яка первісна функції 2x?", options: ["2x²", "x² + C", "x + C"], answer: 1, why: "Похідна x² + C дорівнює 2x." },
    ],
  },
];

const curriculumTabs = document.querySelector("#curriculum-tabs");
const curriculumPanel = document.querySelector("#curriculum-panel");
let activeLesson = gradeLessons[0];
const answeredQuestions = new Map();

function renderLesson(lesson) {
  activeLesson = lesson;
  answeredQuestions.clear();
  curriculumPanel.innerHTML = `
    <div class="curriculum-overview">
      <div class="curriculum-lesson">
        <div class="eyebrow">${lesson.id === "higher" ? "ВИЩА МАТЕМАТИКА" : `НАВЧАЛЬНА ТЕМА · ${lesson.tab.toUpperCase()}`}</div>
        <h3>${lesson.topic}</h3>
        <p>${lesson.intro}</p>
      </div>
      <div class="worked-example">
        <span class="example-label">РОЗІБРАНИЙ ПРИКЛАД</span>
        <p>${lesson.example}</p>
      </div>
    </div>
    <div class="quiz-heading">
      <div><div class="eyebrow">ПЕРЕВІР СЕБЕ</div><h3>Мінітест · 3 запитання</h3></div>
      <span class="quiz-score" id="quiz-score">Правильно: 0 з 3</span>
    </div>
    <div class="quiz-grid">${lesson.questions.map((question, questionIndex) => `
      <fieldset class="quiz-question" data-question="${questionIndex}">
        <legend>${questionIndex + 1}. ${question.q}</legend>
        <div class="quiz-options">${question.options.map((option, optionIndex) => `
          <button type="button" class="quiz-option" data-question="${questionIndex}" data-option="${optionIndex}" aria-pressed="false">${option}</button>
        `).join("")}</div>
        <p class="quiz-feedback" id="quiz-feedback-${questionIndex}" aria-live="polite"></p>
      </fieldset>
    `).join("")}</div>`;
}

function selectLesson(lesson, focusTab = false) {
  activeLesson = lesson;
  curriculumTabs.querySelectorAll('[role="tab"]').forEach((tab) => {
    const selected = tab.dataset.lesson === lesson.id;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected && focusTab) tab.focus();
  });
  curriculumPanel.setAttribute("aria-labelledby", `tab-${lesson.id}`);
  renderLesson(lesson);
}

curriculumTabs.innerHTML = gradeLessons.map((lesson, index) => `
  <button type="button" class="curriculum-tab" role="tab" id="tab-${lesson.id}" aria-selected="${index === 0}" aria-controls="curriculum-panel" tabindex="${index === 0 ? 0 : -1}" data-lesson="${lesson.id}">${lesson.tab}</button>
`).join("");
selectLesson(gradeLessons[0]);

curriculumTabs.addEventListener("click", (event) => {
  const tab = event.target.closest('[role="tab"]');
  if (!tab) return;
  const lesson = gradeLessons.find((item) => item.id === tab.dataset.lesson);
  if (lesson) selectLesson(lesson);
});
curriculumTabs.addEventListener("keydown", (event) => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const currentIndex = gradeLessons.findIndex((lesson) => lesson.id === activeLesson.id);
  const nextIndex = event.key === "Home" ? 0
    : event.key === "End" ? gradeLessons.length - 1
      : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + gradeLessons.length) % gradeLessons.length;
  selectLesson(gradeLessons[nextIndex], true);
});

curriculumPanel.addEventListener("click", (event) => {
  const option = event.target.closest("[data-question][data-option]");
  if (!option) return;
  const questionIndex = Number(option.dataset.question);
  if (answeredQuestions.has(questionIndex)) return;
  const question = activeLesson.questions[questionIndex];
  const selectedOption = Number(option.dataset.option);
  const isCorrect = selectedOption === question.answer;
  answeredQuestions.set(questionIndex, isCorrect);
  const questionElement = curriculumPanel.querySelector(`.quiz-question[data-question="${questionIndex}"]`);
  questionElement.querySelectorAll(".quiz-option").forEach((button) => {
    button.disabled = true;
    if (Number(button.dataset.option) === question.answer) button.classList.add("is-correct");
    else if (button === option && !isCorrect) button.classList.add("is-incorrect");
  });
  const feedback = curriculumPanel.querySelector(`#quiz-feedback-${questionIndex}`);
  feedback.textContent = `${isCorrect ? "Правильно!" : "Неправильно."} ${question.why}`;
  feedback.classList.toggle("feedback-correct", isCorrect);
  feedback.classList.toggle("feedback-incorrect", !isCorrect);
  const correctCount = [...answeredQuestions.values()].filter(Boolean).length;
  curriculumPanel.querySelector("#quiz-score").textContent = `Правильно: ${correctCount} з ${activeLesson.questions.length}`;
});

const lessonDialog = document.querySelector("#lesson-dialog");
document.querySelector(".dialog-close").addEventListener("click", () => lessonDialog.close());
document.querySelector(".dialog-done").addEventListener("click", () => lessonDialog.close());
lessonDialog.addEventListener("click", (event) => {
  if (event.target === lessonDialog) lessonDialog.close();
});
