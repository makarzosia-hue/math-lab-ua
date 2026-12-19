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

const subjectCatalog = {
  all: { title: "Усі теми", intro: "Найважливіші теми для обраного класу.", example: "" },
  arithmetic: { title: "Арифметика", intro: "Числа, дії, дроби, відсотки та практичні обчислення.", example: "" },
  algebra: { title: "Алгебра", intro: "Числові вирази, змінні, рівняння, нерівності та формули.", example: "" },
  geometry: { title: "Геометрія", intro: "Фігури, довжини, кути, площа, периметр і просторові фігури.", example: "" },
  trigonometry: { title: "Тригонометрія", intro: "Синус, косинус, тангенс, кути й тригонометричні тотожності.", example: "" },
  functions: { title: "Функції", intro: "Лінійні, квадратні, степеневі, показникові та тригонометричні функції.", example: "" },
  probability: { title: "Ймовірність і статистика", intro: "Ймовірність подій, середні значення, діаграми й аналіз даних.", example: "" },
  analysis: { title: "Математичний аналіз", intro: "Границі, похідні, первісні та інтеграли.", example: "" },
};

function gradeNumber(lesson) {
  if (lesson.id === "higher") return 12;
  return Number(lesson.id.replace("grade-", ""));
}

function subjectQuestions(subject, grade) {
  const n = gradeNumber(grade);
  if (n <= 2) {
    if (subject === "arithmetic") return [
      { q: "Скільки буде 24 + 36?", options: ["60", "50", "62"], answer: 0, why: "24 + 36 = 60." },
      { q: "Скільки буде 81 − 27?", options: ["54", "64", "53"], answer: 0, why: "81 − 27 = 54." },
      { q: "Яке число між 49 і 51?", options: ["50", "48", "52"], answer: 0, why: "Між 49 і 51 стоїть число 50." },
      { q: "Скільки буде 45 + 15 − 20?", options: ["40", "30", "50"], answer: 0, why: "45 + 15 = 60, потім 60 − 20 = 40." },
      { q: "Знайди невідоме: 38 + □ = 65.", options: ["27", "37", "33"], answer: 0, why: "65 − 38 = 27." },
      { q: "Скільки десятків у числі 73?", options: ["7", "3", "70"], answer: 0, why: "Перша цифра зліва показує кількість десятків." },
      { q: "Скільки одиниць у числі 73?", options: ["3", "7", "73"], answer: 0, why: "Остання цифра показує кількість одиниць." },
      { q: "Яке число більше: 67 чи 76?", options: ["76", "67", "Однакові"], answer: 0, why: "У 76 більше десятків." },
      { q: "Скільки копійок у 2 гривнях?", options: ["200", "20", "2000"], answer: 0, why: "1 гривня = 100 копійок, тому 2 гривні = 200 копійок." },
      { q: "Скільки хвилин у півгодини?", options: ["30", "60", "15"], answer: 0, why: "Півгодини — це 30 хвилин." },
    ];
    if (subject === "algebra") return [
      { q: "Знайди □: □ + 9 = 15.", options: ["6", "24", "5"], answer: 0, why: "15 − 9 = 6." },
      { q: "Знайди □: 20 − □ = 12.", options: ["8", "32", "6"], answer: 0, why: "20 − 12 = 8." },
      { q: "Скільки буде 14 + □ = 30?", options: ["16", "44", "14"], answer: 0, why: "30 − 14 = 16." },
      { q: "Спрости запис: 10 + 10 + 5.", options: ["25", "20", "15"], answer: 0, why: "Додаємо послідовно: 10 + 10 + 5 = 25." },
      { q: "Яке число зробить рівність 47 − □ = 40 правильною?", options: ["7", "87", "3"], answer: 0, why: "47 − 40 = 7." },
      { q: "Знайди □: 12 + □ = 19.", options: ["7", "31", "6"], answer: 0, why: "19 − 12 = 7." },
      { q: "Яке число на 5 більше за 13?", options: ["18", "8", "15"], answer: 0, why: "13 + 5 = 18." },
      { q: "Яке число на 8 менше за 24?", options: ["16", "32", "18"], answer: 0, why: "24 − 8 = 16." },
      { q: "Розв’яжи: □ + 20 = 55.", options: ["35", "75", "25"], answer: 0, why: "55 − 20 = 35." },
      { q: "Розв’яжи: 80 − □ = 62.", options: ["18", "142", "28"], answer: 0, why: "80 − 62 = 18." },
    ];
  }

  if (subject === "trigonometry" && n <= 6) return [
    { q: "Скільки градусів у прямому куті?", options: ["90°", "180°", "360°"], answer: 0, why: "Прямий кут дорівнює 90°." },
    { q: "Скільки градусів у розгорнутому куті?", options: ["180°", "90°", "360°"], answer: 0, why: "Розгорнутий кут дорівнює 180°." },
    { q: "Який кут гострий?", options: ["Менший за 90°", "Рівний 90°", "Більший за 180°"], answer: 0, why: "Гострий кут менший за прямий." },
    { q: "Який кут тупий?", options: ["Більший за 90° і менший за 180°", "Менший за 90°", "Рівний 90°"], answer: 0, why: "Тупий кут лежить між прямим і розгорнутим." },
    { q: "Скільки мірних променів утворюють кут?", options: ["Два", "Один", "Три"], answer: 0, why: "Кут утворюють два промені зі спільною вершиною." },
    { q: "Який кут має 360°?", options: ["Повний", "Прямий", "Гострий"], answer: 0, why: "Повний кут дорівнює 360°." },
    { q: "У якій одиниці вимірюють кути?", options: ["У градусах", "У метрах", "У літрах"], answer: 0, why: "Кути вимірюють у градусах або радіанах." },
    { q: "Чому дорівнює половина прямого кута?", options: ["45°", "30°", "60°"], answer: 0, why: "90° ÷ 2 = 45°." },
    { q: "Скільки прямих кутів у розгорнутому куті?", options: ["2", "1", "4"], answer: 0, why: "Два кути по 90° утворюють 180°." },
    { q: "Який кут найменший із 25°, 90° і 120°?", options: ["25°", "90°", "120°"], answer: 0, why: "25 менше за 90 і 120." },
  ];
  if (subject === "probability" && n <= 4) return [
    { q: "Що означає подія «вона неможлива»?", options: ["Ніколи не відбувається", "Завжди відбувається", "Іноді відбувається"], answer: 0, why: "Можливий один варіант, а неможливий — жодного." },
    { q: "На монеті є орел і решка. Скільки варіантів?", options: ["2", "1", "4"], answer: 0, why: "Монета може впасти орлом або решкою." },
    { q: "У мішку 1 червона й 1 синя кулька. Червона й синя рівноможливі?", options: ["Так", "Ні", "Неможливо"], answer: 0, why: "Кульок однакова кількість." },
    { q: "Ймовірність неможливої події:", options: ["0", "1", "1/2"], answer: 0, why: "Нуль означає повну неможливість." },
    { q: "Ймовірність достовірної події:", options: ["1", "0", "1/2"], answer: 0, why: "Одиниця означає повну достовірність." },
    { q: "Скільки парних чисел серед 1 і 2?", options: ["1", "2", "0"], answer: 0, why: "Серед чисел 1 і 2 парне лише 2." },
    { q: "На кубику є шість чисел. Скільки шансів на 6?", options: ["Один із шести", "Один із двох", "Шість із шести"], answer: 0, why: "Лише одна грань позначена числом 6." },
    { q: "Середнє чисел 2 і 4?", options: ["3", "6", "2"], answer: 0, why: "(2 + 4) / 2 = 3." },
    { q: "Яке число найчастіше в наборі 2, 2, 5?", options: ["2", "5", "3"], answer: 0, why: "Двійка зустрічається двічі." },
    { q: "Скільки можливих результатів є в підкиданні монети?", options: ["2", "1", "6"], answer: 0, why: "Орел або решка." },
  ];
  if (subject === "functions" && n <= 6) return [
    { q: "Що таке функція?", options: ["Правило, що однозначно ставить y у відповідність x", "Тільки фігура", "Сума кутів"], answer: 0, why: "Функція кожному значенню x ставить у відповідність одне y." },
    { q: "У таблиці x: 1, 2; y: 3, 4. Який y для x = 2?", options: ["4", "3", "2"], answer: 0, why: "У таблиці значенню x = 2 відповідає y = 4." },
    { q: "Яке значення y = x + 2 при x = 5?", options: ["7", "3", "10"], answer: 0, why: "Підставляємо x = 5: 5 + 2 = 7." },
    { q: "Як називають горизонтальну вісь координат?", options: ["Вісь x", "Вісь y", "Вісь z"], answer: 0, why: "Горизонтальна вісь має позначення x." },
    { q: "Як називають вертикальну вісь координат?", options: ["Вісь y", "Вісь x", "Вісь a"], answer: 0, why: "Вертикальна вісь має позначення y." },
    { q: "Які координати має початок координат?", options: ["(0, 0)", "(1, 1)", "(0, 1)"], answer: 0, why: "Обидві координати початку дорівнюють нулю." },
    { q: "Знайди y = 3x при x = 4.", options: ["12", "7", "1"], answer: 0, why: "3 × 4 = 12." },
    { q: "Скільки y відповідає одному x у функції?", options: ["Одне", "Два", "Безліч"], answer: 0, why: "Це означення функції: одне значення y для одного x." },
    { q: "Які координати має точка на осі x?", options: ["(a, 0)", "(0, b)", "(a, b)"], answer: 0, why: "На осі x друга координата дорівнює нулю." },
    { q: "Які координати має точка на осі y?", options: ["(0, b)", "(a, 0)", "(a, b)"], answer: 0, why: "На осі y перша координата дорівнює нулю." },
  ];
  if (subject === "analysis" && n <= 8) return [
    { q: "Що показує похідна?", options: ["Швидкість зміни", "Кількість сторін", "Суму чисел"], answer: 0, why: "Похідна показує, як швидко змінюється функція." },
    { q: "Що показує інтеграл геометрично?", options: ["Накопичену площу", "Тільки довжину відрізка", "Кількість кутів"], answer: 0, why: "Визначений інтеграл пов’язаний із площею." },
    { q: "Як називають обернену дію до похідної?", options: ["Інтегрування", "Ділення", "Округлення"], answer: 0, why: "Інтегрування — обернена процедура відносно диференціювання." },
    { q: "Що відбувається з сталою при похідній?", options: ["Вона перетворюється на 0", "Збільшується", "Стає змінною"], answer: 0, why: "Похідна сталої дорівнює нулю." },
    { q: "Який нахил має горизонтальна пряма?", options: ["0", "1", "Не існує"], answer: 0, why: "Горизонтальна пряма не піднімається й не спускається." },
    { q: "Що означає «наближається до» у границях?", options: ["Значення стає дедалі ближчим", "Значення завжди рівне", "Число зникає"], answer: 0, why: "Границя описує наближення змінної." },
    { q: "Чому дорівнює похідна x?", options: ["1", "x", "0"], answer: 0, why: "Зміна x на одиницю змінює x на одну одиницю." },
    { q: "Яка похідна сталаї 7?", options: ["0", "7", "1"], answer: 0, why: "Стала не змінюється." },
    { q: "Що є графічним змістом похідної?", options: ["Нахил дотичної", "Площа круга", "Довжина сторони"], answer: 0, why: "Похідна дорівнює нахилу дотичної в точці." },
    { q: "Що є графічним змістом інтеграла?", options: ["Площа під графіком", "Нахил прямої", "Кількість точок"], answer: 0, why: "Визначений інтеграл пов’язаний із накопиченою площею." },
  ];

  if (subject === "algebra") return [
    { q: "Спрости вираз 4x + 7x.", options: ["11x", "28x", "11x²"], answer: 0, why: "Додаємо коефіцієнти: 4 + 7 = 11." },
    { q: "Розв’яжи: x + 9 = 16.", options: ["7", "25", "8"], answer: 0, why: "x = 16 − 9 = 7." },
    { q: "Розв’яжи: 3x = 21.", options: ["7", "18", "24"], answer: 0, why: "Ділимо обидві частини на 3." },
    { q: "Розкрий дужки: 2(a + 5).", options: ["2a + 10", "2a + 5", "a + 10"], answer: 0, why: "Множимо кожен доданок у дужках на 2." },
    { q: "Спрости: 5y − 2y + y.", options: ["4y", "8y", "3y"], answer: 0, why: "Коефіцієнти 5 − 2 + 1 = 4." },
    { q: "Знайди значення 3m − 2 при m = 4.", options: ["10", "14", "6"], answer: 0, why: "3 × 4 − 2 = 10." },
    { q: "Розв’яжи: 2x − 6 = 0.", options: ["3", "6", "−3"], answer: 0, why: "2x = 6, тому x = 3." },
    { q: "Чому дорівнює x² − 9 при x = 5?", options: ["16", "34", "25"], answer: 0, why: "25 − 9 = 16." },
    { q: "Розв’яжи: x/4 = 5.", options: ["20", "9", "1"], answer: 0, why: "Множимо обидві частини на 4." },
    { q: "Яке значення зробить 3x = 36 правильним?", options: ["12", "33", "108"], answer: 0, why: "36 ÷ 3 = 12." },
  ];
  if (subject === "geometry") return [
    { q: "Скільки сторін має трикутник?", options: ["3", "4", "5"], answer: 0, why: "Трикутник має три сторони." },
    { q: "Чому дорівнює периметр квадрата зі стороною 5 см?", options: ["20 см", "10 см", "25 см"], answer: 0, why: "P = 4 × 5 = 20 см." },
    { q: "Площа прямокутника 6 см × 4 см дорівнює:", options: ["24 см²", "20 см²", "10 см²"], answer: 0, why: "Площа дорівнює добутку довжин сторін." },
    { q: "Скільки градусів у прямому куті?", options: ["90°", "180°", "45°"], answer: 0, why: "Прямий кут дорівнює 90°." },
    { q: "Скільки прямих кутів у прямокутнику?", options: ["4", "2", "8"], answer: 0, why: "У прямокутника чотири прямі кути." },
    { q: "Яка довжина кола з радіусом r?", options: ["2πr", "πr²", "r²"], answer: 0, why: "Формула довжини кола — C = 2πr." },
    { q: "Яка площа круга з радіусом r?", options: ["πr²", "2πr", "r²"], answer: 0, why: "Формула площі круга — S = πr²." },
    { q: "Сума кутів трикутника дорівнює:", options: ["180°", "90°", "360°"], answer: 0, why: "Кути будь-якого трикутника в сумі дають 180°." },
    { q: "Скільки ребер має куб?", options: ["12", "6", "8"], answer: 0, why: "У куба 12 ребер." },
    { q: "Яка об’єм куба з ребром a?", options: ["a³", "3a", "a²"], answer: 0, why: "Об’єм куба дорівнює кубу довжини ребра." },
  ];
  if (subject === "trigonometry") return [
    { q: "Чому дорівнює sin(30°)?", options: ["1/2", "√3/2", "1"], answer: 0, why: "Один із базових синусів кута." },
    { q: "Чому дорівнює cos(60°)?", options: ["1/2", "√3/2", "1"], answer: 0, why: "cos(60°) = 1/2." },
    { q: "Чому дорівнює tan(45°)?", options: ["1", "√2", "0"], answer: 0, why: "sin(45°)/cos(45°) = 1." },
    { q: "Яка основна тотожність?", options: ["sin²x + cos²x = 1", "sin x + cos x = 1", "tan x = sin x + 1"], answer: 0, why: "Це основна тригонометрична тотожність." },
    { q: "Чому дорівнює sin(90°)?", options: ["1", "0", "−1"], answer: 0, why: "Синус прямого кута дорівнює 1." },
    { q: "Чому дорівнює cos(90°)?", options: ["0", "1", "−1"], answer: 0, why: "Косинус прямого кута дорівнює 0." },
    { q: "Скільки градусів у π радіанах?", options: ["180°", "90°", "360°"], answer: 0, why: "π радіан дорівнює 180°." },
    { q: "Чому дорівнює tan(x)?", options: ["sin(x)/cos(x)", "sin(x)+cos(x)", "cos(x)/sin(x)"], answer: 0, why: "Тангенс — відношення синуса до косинуса." },
    { q: "Чому дорівнює sin(0)?", options: ["0", "1", "−1"], answer: 0, why: "Синус нуля дорівнює нулю." },
    { q: "Чому дорівнює cos(0)?", options: ["1", "0", "−1"], answer: 0, why: "Косинус нуля дорівнює одиниці." },
  ];
  if (subject === "functions") return [
    { q: "Знайди y = 2x + 1 при x = 3.", options: ["7", "5", "6"], answer: 0, why: "y = 2 × 3 + 1 = 7." },
    { q: "Який нахил у y = 4x − 2?", options: ["4", "−2", "2"], answer: 0, why: "Коефіцієнт перед x — це нахил." },
    { q: "Де перетинає вісь y пряма y = 3x + 5?", options: ["(0, 5)", "(5, 0)", "(0, 3)"], answer: 0, why: "При x = 0 отримуємо y = 5." },
    { q: "Знайди f(2), якщо f(x) = x².", options: ["4", "2", "8"], answer: 0, why: "Підставляємо x = 2." },
    { q: "Який графік має y = x²?", options: ["Парабола", "Пряма", "Коло"], answer: 0, why: "Квадратична функція утворює параболу." },
    { q: "Який напрям гілок y = −x²?", options: ["Вниз", "Вгору", "Прямий"], answer: 0, why: "Старший коефіцієнт від’ємний." },
    { q: "Знайди f(0), якщо f(x) = 5x − 7.", options: ["−7", "5", "0"], answer: 0, why: "Підставляємо x = 0." },
    { q: "Яка область значень y = x²?", options: ["y ≥ 0", "y > 0", "Усі дійсні"], answer: 0, why: "Квадрат числа невід’ємний." },
    { q: "Яка нульова точка y = x − 4?", options: ["x = 4", "x = −4", "x = 0"], answer: 0, why: "x − 4 = 0 при x = 4." },
    { q: "Чи є y = 2x лінійною функцією?", options: ["Так", "Ні", "Не визначено"], answer: 0, why: "Вона має вигляд y = kx + b." },
  ];
  if (subject === "probability") return [
    { q: "Ймовірність події — це число від:", options: ["0 до 1", "1 до 10", "−1 до 1"], answer: 0, why: "Ймовірність приймає значення від 0 до 1." },
    { q: "Ймовірність неможливої події:", options: ["0", "1", "1/2"], answer: 0, why: "Вона ніколи не відбувається." },
    { q: "Ймовірність достовірної події:", options: ["1", "0", "1/2"], answer: 0, why: "Вона відбувається завжди." },
    { q: "Ймовірність випасти «орлом» на монеті:", options: ["1/2", "1", "1/4"], answer: 0, why: "Два рівно можливі результати." },
    { q: "На кубику три парні грані з шести. Ймовірність парного:", options: ["1/2", "1/3", "2/3"], answer: 0, why: "3 сприятливі з 6 можливих." },
    { q: "Середнє чисел 4 і 10:", options: ["7", "14", "6"], answer: 0, why: "(4 + 10) / 2 = 7." },
    { q: "Мода — це:", options: ["Найчастіше значення", "Сума чисел", "Найменше значення"], answer: 0, why: "Мода зустрічається найчастіше." },
    { q: "Медіана для 1, 3, 7:", options: ["3", "1", "7"], answer: 0, why: "Середнє впорядковане значення дорівнює 3." },
    { q: "Скільки результатів у підкиданні кубика?", options: ["6", "3", "12"], answer: 0, why: "Кубик має шість граней." },
    { q: "Ймовірність вийняти червону кульку з 2 червоних і 2 синіх:", options: ["1/2", "1/4", "2"], answer: 0, why: "2 сприятливі з 4 можливих." },
  ];
  if (subject === "analysis") return [
    { q: "Чому дорівнює похідна x³?", options: ["3x²", "x²", "3x"], answer: 0, why: "(xⁿ)′ = nxⁿ⁻¹." },
    { q: "Чому дорівнює похідна sin(x)?", options: ["cos(x)", "−cos(x)", "−sin(x)"], answer: 0, why: "Стандартне правило диференціювання." },
    { q: "Чому дорівнює похідна ln(x)?", options: ["1/x", "x", "ln(x)"], answer: 0, why: "(ln x)′ = 1/x." },
    { q: "Чому дорівнює ∫ 2x dx?", options: ["x² + C", "2x² + C", "x + C"], answer: 0, why: "Похідна x² дорівнює 2x." },
    { q: "Чому дорівнює limₓ→0 sin(x)/x?", options: ["1", "0", "∞"], answer: 0, why: "Це перша чудова границя." },
    { q: "Похідна сталої дорівнює:", options: ["0", "1", "Сталій"], answer: 0, why: "Стала не змінюється." },
    { q: "Чому дорівнює ∫₀¹ 1 dx?", options: ["1", "0", "x"], answer: 0, why: "Довжина проміжку інтегрування дорівнює 1." },
    { q: "Чому дорівнює похідна eˣ?", options: ["eˣ", "xeˣ", "1"], answer: 0, why: "Експонента є власною похідною." },
    { q: "Що показує похідна графіку?", options: ["Швидкість зміни й нахил", "Лише площу", "Тільки периметр"], answer: 0, why: "Похідна описує миттєву швидкість і нахил дотичної." },
    { q: "Що показує визначений інтеграл?", options: ["Накопичене значення або площу", "Координату вершини", "Кількість коренів"], answer: 0, why: "Визначений інтеграл накопичує значення функції." },
  ];
  return [
    { q: "Скільки буде 18 + 22?", options: ["40", "36", "42"], answer: 0, why: "18 + 22 = 40." },
    { q: "Скільки буде 90 − 35?", options: ["55", "65", "45"], answer: 0, why: "90 − 35 = 55." },
    { q: "Яке число більше: 43 чи 34?", options: ["43", "34", "Однакові"], answer: 0, why: "У числі 43 десятків більше." },
    { q: "Знайди невідоме: 25 + □ = 60.", options: ["35", "85", "30"], answer: 0, why: "60 − 25 = 35." },
    { q: "Скільки десятків у 58?", options: ["5", "8", "50"], answer: 0, why: "Перша цифра 5 — це десятки." },
    { q: "Скільки одиниць у 58?", options: ["8", "5", "58"], answer: 0, why: "Остання цифра 8 — це одиниці." },
    { q: "Скільки буде 12 + 12?", options: ["24", "22", "26"], answer: 0, why: "12 + 12 = 24." },
    { q: "Скільки буде 50 − 17?", options: ["33", "43", "27"], answer: 0, why: "50 − 17 = 33." },
    { q: "Яке число попереднє до 30?", options: ["29", "31", "28"], answer: 0, why: "Попереднє число на одиницю менше." },
    { q: "Яке число наступне після 79?", options: ["80", "78", "81"], answer: 0, why: "Наступне число більшає на одиницю." },
  ];
}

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
    id: "grade-2", tab: "2 клас", topic: "Додавання й віднімання до 100",
    intro: "У 2 класі закріплюємо усні й письмові обчислення до 100. Вчимося порівнювати числа, розв’язувати задачі й вимірювати довжини.",
    example: "47 + 25 = 47 + 20 + 5 = 72; 63 − 28 = 63 − 20 − 8 = 35",
    questions: [
      { q: "Скільки буде 34 + 28?", options: ["62", "52", "64"], answer: 0, why: "34 + 20 = 54, потім 54 + 8 = 62." },
      { q: "Скільки буде 70 − 26?", options: ["44", "46", "54"], answer: 0, why: "70 − 20 = 50, потім 50 − 6 = 44." },
      { q: "Яке число більше: 58 чи 85?", options: ["58", "85", "Однакові"], answer: 1, why: "У числі 85 десятків більше, ніж у 58." },
      { q: "Назви попереднє число до 40.", options: ["39", "41", "38"], answer: 0, why: "Попереднє число на одиницю менше: 40 − 1 = 39." },
      { q: "Скільки дециметрів у 60 сантиметрах?", options: ["6 дм", "60 дм", "600 дм"], answer: 0, why: "1 дм = 10 см, тому 60 см = 6 дм." },
      { q: "У Олі 18 наклейок, а в Тараса — на 7 більше. Скільки наклейок у Тараса?", options: ["11", "25", "27"], answer: 1, why: "На 7 більше — треба додати: 18 + 7 = 25." },
      { q: "Скільки буде 45 + 15 − 20?", options: ["30", "40", "50"], answer: 1, why: "45 + 15 = 60, потім 60 − 20 = 40." },
      { q: "Знайди невідоме число: 23 + □ = 50.", options: ["27", "33", "37"], answer: 0, why: "50 − 23 = 27." },
      { q: "Скільки копійок у 1 гривні?", options: ["10", "100", "1000"], answer: 1, why: "1 гривня дорівнює 100 копійкам." },
      { q: "Скільки годин у добі?", options: ["12", "24", "60"], answer: 1, why: "У добі 24 години." },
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

const extraQuestionBanks = {
  "grade-1": [
    { q: "Скільки буде 9 + 4?", options: ["12", "13", "14"], answer: 1, why: "9 + 1 = 10, і ще 3 — разом 13." },
    { q: "Скільки буде 12 − 5?", options: ["6", "7", "8"], answer: 1, why: "12 − 2 = 10, потім 10 − 3 = 7." },
    { q: "Яке число наступне після 19?", options: ["18", "20", "21"], answer: 1, why: "Наступне число більшає на одиницю: 19 + 1 = 20." },
    { q: "На скільки 18 більше за 10?", options: ["На 8", "На 10", "На 18"], answer: 0, why: "18 − 10 = 8." },
    { q: "Скільки буде 6 + 6?", options: ["11", "12", "13"], answer: 1, why: "6 + 6 = 12." },
    { q: "У кошику 10 яблук, забрали 4. Скільки залишилось?", options: ["14", "6", "7"], answer: 1, why: "10 − 4 = 6." },
    { q: "Яке число менше: 13 чи 17?", options: ["13", "17", "Однакові"], answer: 0, why: "13 стоїть раніше за 17 у числовому ряді." },
  ],
  "grade-3": [
    { q: "Скільки буде 18 × 4?", options: ["72", "68", "74"], answer: 0, why: "10 × 4 + 8 × 4 = 40 + 32 = 72." },
    { q: "Знайди периметр квадрата зі стороною 6 см.", options: ["12 см", "24 см", "36 см"], answer: 1, why: "У квадрата 4 однакові сторони: 6 × 4 = 24 см." },
    { q: "Скільки буде 48 ÷ 6?", options: ["6", "8", "9"], answer: 1, why: "6 × 8 = 48." },
    { q: "Скільки хвилин у 1 годині?", options: ["60", "100", "24"], answer: 0, why: "1 година = 60 хвилин." },
    { q: "Скільки буде 125 + 75?", options: ["200", "190", "210"], answer: 0, why: "125 + 75 = 200." },
    { q: "Знайди невідоме: □ − 30 = 45.", options: ["15", "75", "65"], answer: 1, why: "45 + 30 = 75." },
    { q: "Скільки сторін має трикутник?", options: ["2", "3", "4"], answer: 1, why: "У трикутника три сторони." },
  ],
  "grade-4": [
    { q: "Скільки буде 7/12 + 3/12?", options: ["10/24", "10/12", "4/12"], answer: 1, why: "Додаємо чисельники: 7 + 3 = 10." },
    { q: "Скільки грамів у 1 кілограмі?", options: ["100", "1000", "10000"], answer: 1, why: "1 кг = 1000 г." },
    { q: "Порівняй 0,7 і 0,69.", options: ["0,7 більше", "0,69 більше", "Однакові"], answer: 0, why: "У десятих 7 більше за 6." },
    { q: "Скільки буде 2 000 ÷ 10?", options: ["20", "200", "2"], answer: 1, why: "При діленні на 10 прибираємо один нуль." },
    { q: "Скільки прямих кутів у прямокутнику?", options: ["2", "4", "0"], answer: 1, why: "Прямокутник має чотири прямі кути." },
    { q: "Знайди 1/5 від 20.", options: ["4", "5", "10"], answer: 0, why: "20 ÷ 5 = 4." },
    { q: "Скільки сантиметрів у 5 метрах?", options: ["50", "500", "5000"], answer: 1, why: "1 м = 100 см, тому 5 м = 500 см." },
  ],
  "grade-5": [
    { q: "Скільки буде 1/3 + 1/3?", options: ["2/6", "2/3", "1/6"], answer: 1, why: "Додаємо чисельники зі спільним знаменником 3." },
    { q: "Скороти дріб 10/15.", options: ["2/3", "5/3", "3/5"], answer: 0, why: "Чисельник і знаменник діляться на 5." },
    { q: "Скільки буде 3,5 − 1,2?", options: ["2,3", "2,7", "4,7"], answer: 0, why: "35 десятих − 12 десятих = 23 десятих." },
    { q: "Знайди 1/4 від 36.", options: ["8", "9", "12"], answer: 1, why: "36 ÷ 4 = 9." },
    { q: "Скільки градусів у прямому куті?", options: ["90°", "180°", "360°"], answer: 0, why: "Прямий кут дорівнює 90°." },
    { q: "Скільки буде 0,2 × 10?", options: ["2", "20", "0,02"], answer: 0, why: "0,2 десять разів дає 2." },
    { q: "Який дріб більший: 3/4 чи 2/4?", options: ["3/4", "2/4", "Однакові"], answer: 0, why: "При однакових знаменниках більший дріб має більший чисельник." },
  ],
  "grade-6": [
    { q: "Знайди 25% від 80.", options: ["20", "25", "40"], answer: 0, why: "25% — це чверть: 80 ÷ 4 = 20." },
    { q: "Скільки буде −8 + 3?", options: ["−5", "−11", "5"], answer: 0, why: "Рухаємося від −8 на 3 одиниці вправо до −5." },
    { q: "Продовж пропорцію: 2 : 5 = 6 : ?", options: ["10", "15", "12"], answer: 1, why: "Кожну частину помножили на 3, тому 5 × 3 = 15." },
    { q: "Скільки модуль числа −14?", options: ["−14", "14", "0"], answer: 1, why: "Модуль — відстань до нуля, тому дорівнює 14." },
    { q: "Яке число більше: −3 чи −1?", options: ["−3", "−1", "Однакові"], answer: 1, why: "Чим ближче від’ємне число до нуля, тим воно більше." },
    { q: "Знайди невідоме: x/6 = 5/3.", options: ["10", "12", "15"], answer: 0, why: "x = 6 × 5 ÷ 3 = 10." },
    { q: "Скільки відсотків становить 1/2?", options: ["25%", "50%", "75%"], answer: 1, why: "Одна друга дорівнює 50 сотим." },
  ],
  "grade-7": [
    { q: "Спрости вираз 7x − 3x.", options: ["4x", "10x", "4"], answer: 0, why: "Віднімаємо коефіцієнти: 7 − 3 = 4." },
    { q: "Розв’яжи: 2x − 8 = 10.", options: ["9", "8", "1"], answer: 0, why: "2x = 18, тому x = 9." },
    { q: "Розкрий дужки: 3(a + 4).", options: ["3a + 12", "3a + 4", "a + 12"], answer: 0, why: "Множимо кожен доданок у дужках на 3." },
    { q: "Спрости: y + 5y − 2y.", options: ["4y", "8y", "3y"], answer: 0, why: "Коефіцієнти 1 + 5 − 2 = 4." },
    { q: "Знайди значення 2m + 1 при m = 5.", options: ["11", "10", "12"], answer: 0, why: "2 × 5 + 1 = 11." },
    { q: "Розв’яжи: x − 11 = 4.", options: ["7", "15", "14"], answer: 1, why: "Додаємо 11 до обох частин: x = 15." },
    { q: "Чому дорівнює степінь 3²?", options: ["6", "9", "5"], answer: 1, why: "3² = 3 × 3 = 9." },
  ],
  "grade-8": [
    { q: "Знайди y = −2x + 5 при x = 3.", options: ["−1", "1", "11"], answer: 1, why: "y = −6 + 5 = −1." },
    { q: "Розв’яжи: 3x + 6 = 21.", options: ["5", "9", "27"], answer: 0, why: "3x = 15, тому x = 5." },
    { q: "Який коефіцієнт k у y = −4x + 2?", options: ["−4", "2", "4"], answer: 0, why: "Коефіцієнт перед x — це k." },
    { q: "Чи проходить y = 2x через точку (2, 4)?", options: ["Так", "Ні", "Не визначено"], answer: 0, why: "2 × 2 = 4, тому точка належить прямій." },
    { q: "Розв’яжи: x/4 = 6.", options: ["24", "10", "2"], answer: 0, why: "Множимо обидві частини на 4: x = 24." },
    { q: "Який графік має функція y = 3?", options: ["Горизонтальна пряма", "Вертикальна пряма", "Парабола"], answer: 0, why: "Для всіх x значення y сталої функції дорівнює 3." },
    { q: "Скільки буде (−2)²?", options: ["−4", "4", "−2"], answer: 1, why: "(−2) × (−2) = 4." },
  ],
  "grade-9": [
    { q: "Знайди D рівняння x² + 6x + 5 = 0.", options: ["16", "36", "4"], answer: 0, why: "D = 36 − 20 = 16." },
    { q: "Розв’яжи: x² − 16 = 0.", options: ["4 і −4", "16 і −16", "0 і 16"], answer: 0, why: "(x − 4)(x + 4) = 0." },
    { q: "Скільки коренів має рівняння D < 0?", options: ["Жодного дійсного", "Один", "Два"], answer: 0, why: "При від’ємному дискримінанті дійсних коренів немає." },
    { q: "Знайди суму коренів x² − 7x + 10 = 0.", options: ["7", "10", "−7"], answer: 0, why: "За теоремою Вієта сума коренів дорівнює 7." },
    { q: "Яка вершина параболи y = x² − 4?", options: ["(0, −4)", "(−4, 0)", "(0, 4)"], answer: 0, why: "Парабола зміщена вниз на 4 одиниці." },
    { q: "Скільки коренів має x² = 0?", options: ["Один", "Два", "Жодного"], answer: 0, why: "Єдиний корінь x = 0." },
    { q: "Який знак дискримінанта при двох дійсних коренях?", options: ["D > 0", "D = 0", "D < 0"], answer: 0, why: "Позитивний дискримінант дає два різні дійсні корені." },
  ],
  "grade-10": [
    { q: "Чому дорівнює cos(60°)?", options: ["1/2", "√3/2", "1"], answer: 0, why: "cos(60°) = 1/2." },
    { q: "Спрости: b⁵ ÷ b².", options: ["b³", "b⁷", "b¹⁰"], answer: 0, why: "При діленні степенів показники віднімаються." },
    { q: "Чому дорівнює tan(45°)?", options: ["1", "√2", "0"], answer: 0, why: "sin(45°) / cos(45°) = 1." },
    { q: "Скільки градусів у π радіанах?", options: ["180°", "90°", "360°"], answer: 0, why: "π радіан дорівнює 180°." },
    { q: "Чому дорівнює cos²x + sin²x?", options: ["1", "2", "0"], answer: 0, why: "Це основна тригонометрична тотожність." },
    { q: "Спрости: (a²)³.", options: ["a⁵", "a⁶", "a⁸"], answer: 1, why: "При піднесенні степеня показники множаться: 2 × 3 = 6." },
    { q: "Чому дорівнює sin(90°)?", options: ["0", "1", "−1"], answer: 1, why: "Синус прямого кута дорівнює 1." },
  ],
  "grade-11": [
    { q: "Знайди похідну f(x) = 5x.", options: ["5", "x", "0"], answer: 0, why: "Похідна kx дорівнює k." },
    { q: "Знайди похідну f(x) = x⁵.", options: ["5x⁴", "x⁴", "5x"], answer: 0, why: "Множимо на показник і зменшуємо його на 1." },
    { q: "Чому дорівнює ∫₀² 2 dx?", options: ["2", "4", "0"], answer: 1, why: "Константу 2 інтегруємо на довжині 2: 2 × 2 = 4." },
    { q: "Яка ймовірність події при двох однаково ймовірних варіантах?", options: ["1/2", "1", "2"], answer: 0, why: "Один сприятливий варіант із двох — 1/2." },
    { q: "Чому дорівнює похідна cos(x)?", options: ["−sin(x)", "sin(x)", "cos(x)"], answer: 0, why: "Стандартне правило: (cos x)′ = −sin x." },
    { q: "Чому дорівнює первісна 1?", options: ["x + C", "1 + C", "0"], answer: 0, why: "Похідна x дорівнює 1." },
    { q: "Яка ймовірність неможливої події?", options: ["0", "1", "1/2"], answer: 0, why: "Ймовірність неможливої події дорівнює нулю." },
  ],
  "higher": [
    { q: "Знайди похідну f(x) = eˣ.", options: ["eˣ", "xeˣ", "1"], answer: 0, why: "Експонента eˣ є власною похідною." },
    { q: "Чому дорівнює limₓ→0 sin(x)/x?", options: ["0", "1", "∞"], answer: 1, why: "Це стандартна перша чудова границя." },
    { q: "Знайди інтеграл ∫ x² dx.", options: ["x³/3 + C", "2x + C", "3x³ + C"], answer: 0, why: "Підвищуємо показник на 1 і ділимо на 3." },
    { q: "Яка похідна ln(x)?", options: ["1/x", "ln(x)", "x"], answer: 0, why: "(ln x)′ = 1/x." },
    { q: "Довжина вектора (3, 4)?", options: ["5", "7", "12"], answer: 0, why: "√(3² + 4²) = √25 = 5." },
    { q: "Чому дорівнює визначник одиничної матриці I₂?", options: ["1", "0", "2"], answer: 0, why: "Визначник одиничної матриці дорівнює 1." },
    { q: "Скільки буде ∫₀¹ 1 dx?", options: ["1", "0", "x"], answer: 0, why: "Довжина відрізка інтегрування дорівнює 1." },
  ],
};

gradeLessons.forEach((lesson) => {
  const extra = extraQuestionBanks[lesson.id];
  if (extra) lesson.questions.push(...extra);
});

const curriculumTabs = document.querySelector("#curriculum-tabs");
const curriculumPanel = document.querySelector("#curriculum-panel");
const subjectTabs = document.querySelector("#subject-tabs");
let activeLesson = gradeLessons[0];
let activeGradeLesson = gradeLessons[0];
let activeSubject = "all";
const answeredQuestions = new Map();

function subjectExamples(subject, lesson) {
  const n = gradeNumber(lesson);
  const examples = {
    arithmetic: n <= 2 ? "27 + 35 = 62; 90 − 46 = 44" : n <= 6 ? "3/4 + 1/4 = 1; 25% від 80 = 20" : "a + b = b + a",
    algebra: n <= 2 ? "□ + 9 = 15 → □ = 6" : n <= 6 ? "2x + 3 = 11 → x = 4" : n <= 9 ? "x² − 5x + 6 = 0 → x = 2 або x = 3" : "ax² + bx + c = 0",
    geometry: n <= 4 ? "Прямокутник 5 см × 3 см: P = 16 см" : n <= 9 ? "Площа кола: S = πr²" : "Об’єм кулі: V = 4πr³/3",
    trigonometry: n <= 6 ? "Прямий кут = 90°; розгорнутий = 180°" : n <= 9 ? "sin²x + cos²x = 1" : "sin(30°) = 1/2",
    functions: n <= 6 ? "За таблицею кожному x відповідає одне y" : n <= 9 ? "y = 2x + 1; при x = 3: y = 7" : "y = ax² + bx + c",
    probability: n <= 4 ? "Є 1 червона й 1 синя кулька: P(червона) = 1/2" : "Середнє: (4 + 10)/2 = 7",
    analysis: n <= 8 ? "Вивчення змін і швидкості перед похідними" : n <= 11 ? "f(x) = x² → f′(x) = 2x" : "∫ x² dx = x³/3 + C",
  };
  return examples[subject] || lesson.example;
}

function renderLesson(lesson) {
  answeredQuestions.clear();
  let lessonToRender = lesson;
  if (activeSubject !== "all") {
    const subject = subjectCatalog[activeSubject];
    lessonToRender = {
      id: lesson.id,
      tab: lesson.tab,
      topic: `${subject.title} · ${lesson.tab}`,
      intro: subject.intro,
      example: subjectExamples(activeSubject, lesson),
      questions: subjectQuestions(activeSubject, lesson),
    };
  }
  activeLesson = lessonToRender;
  curriculumPanel.innerHTML = `
    <div class="curriculum-overview">
      <div class="curriculum-lesson">
        <div class="eyebrow">${lessonToRender.id === "higher" ? "ВИЩА МАТЕМАТИКА" : `НАВЧАЛЬНА ТЕМА · ${lessonToRender.tab.toUpperCase()}`}</div>
        <h3>${lessonToRender.topic}</h3>
        <p>${lessonToRender.intro}</p>
      </div>
      <div class="worked-example">
        <span class="example-label">РОЗІБРАНИЙ ПРИКЛАД</span>
        <p>${lessonToRender.example}</p>
      </div>
    </div>
    <div class="quiz-heading">
      <div><div class="eyebrow">ПЕРЕВІР СЕБЕ</div><h3>Мінітест · ${lessonToRender.questions.length} запитань</h3></div>
      <span class="quiz-score" id="quiz-score">Правильно: 0 з ${lessonToRender.questions.length}</span>
    </div>
    <div class="quiz-grid">${lessonToRender.questions.map((question, questionIndex) => `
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
  activeGradeLesson = lesson;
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

subjectTabs.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-subject]");
  if (!tab) return;
  activeSubject = tab.dataset.subject;
  subjectTabs.querySelectorAll("[data-subject]").forEach((button) => {
    const selected = button === tab;
    button.setAttribute("aria-selected", String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
  renderLesson(activeGradeLesson);
});

subjectTabs.addEventListener("keydown", (event) => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const tabs = [...subjectTabs.querySelectorAll("[data-subject]")];
  const currentIndex = tabs.findIndex((tab) => tab.dataset.subject === activeSubject);
  const nextIndex = event.key === "Home" ? 0
    : event.key === "End" ? tabs.length - 1
      : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
  tabs[nextIndex].click();
  tabs[nextIndex].focus();
});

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
  updateDailyProgress(true);
});

const lessonDialog = document.querySelector("#lesson-dialog");
document.querySelector(".dialog-close").addEventListener("click", () => lessonDialog.close());
document.querySelector(".dialog-done").addEventListener("click", () => lessonDialog.close());
lessonDialog.addEventListener("click", (event) => {
  if (event.target === lessonDialog) lessonDialog.close();
});

function openAppTab(name) {
  document.querySelectorAll("[data-view]").forEach((view) => {
    view.hidden = view.dataset.view !== name;
  });
  document.querySelectorAll(".app-tab").forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.appTab === name);
  });
  document.querySelectorAll(".main-nav [data-app-tab]").forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.appTab === name);
  });
  window.scrollTo({ top: document.querySelector(".app-tabs").offsetTop - 80, behavior: "smooth" });
}

document.querySelectorAll("[data-app-tab]").forEach((tab) => {
  tab.addEventListener("click", () => openAppTab(tab.dataset.appTab));
});

document.querySelectorAll('a[href="#learn"], a[href="#calculator"], a[href="#graph"], a[href="#tests"], a[href="#explain"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const name = link.getAttribute("href").slice(1);
    if (["learn", "calculator", "graph", "tests", "explain"].includes(name)) {
      event.preventDefault();
      openAppTab(name);
    }
  });
});

function updateDailyProgress(completed = false) {
  const today = new Date().toLocaleDateString("sv-SE");
  const key = `math-progress-${today}`;
  let count = Number(localStorage.getItem(key) || 0);
  if (completed) {
    count += 1;
    localStorage.setItem(key, String(count));
  }
  const progressText = document.querySelector("#progress-text");
  const progressFill = document.querySelector("#progress-fill");
  if (progressText) progressText.textContent = count ? `Виконано завдань: ${count}` : "Ще немає виконаних завдань";
  if (progressFill) progressFill.style.width = `${Math.min(count * 10, 100)}%`;
}
updateDailyProgress();

const testClassTabs = document.querySelector("#test-class-tabs");
const testPanel = document.querySelector("#test-panel");
let testLesson = gradeLessons[0];
let testAnswers = new Map();

function renderTest(lesson) {
  testLesson = lesson;
  testAnswers = new Map();
  testPanel.innerHTML = `
    <div class="quiz-heading"><div><div class="eyebrow">ТЕСТ · ${lesson.tab}</div><h3>${lesson.topic}</h3></div><span class="quiz-score" id="test-score">Правильно: 0 з ${lesson.questions.length}</span></div>
    <div class="quiz-grid">${lesson.questions.map((question, index) => `
      <fieldset class="quiz-question" data-test-question="${index}">
        <legend>${index + 1}. ${question.q}</legend>
        <div class="quiz-options">${question.options.map((option, optionIndex) => `<button type="button" class="quiz-option" data-test-option="${optionIndex}" data-test-question="${index}">${option}</button>`).join("")}</div>
        <p class="quiz-feedback" id="test-feedback-${index}" aria-live="polite"></p>
      </fieldset>`).join("")}</div>`;
}

testClassTabs.innerHTML = gradeLessons.map((lesson, index) => `<button type="button" class="test-class-tab ${index === 0 ? "is-active" : ""}" data-test-class="${lesson.id}">${lesson.tab}</button>`).join("");
renderTest(testLesson);

testClassTabs.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-test-class]");
  if (!tab) return;
  testClassTabs.querySelectorAll(".test-class-tab").forEach((item) => item.classList.toggle("is-active", item === tab));
  renderTest(gradeLessons.find((lesson) => lesson.id === tab.dataset.testClass) || testLesson);
});

testPanel.addEventListener("click", (event) => {
  const button = event.target.closest("[data-test-option]");
  if (!button) return;
  const index = Number(button.dataset.testQuestion);
  if (testAnswers.has(index)) return;
  const question = testLesson.questions[index];
  const selected = Number(button.dataset.testOption);
  const correct = selected === question.answer;
  testAnswers.set(index, correct);
  const fieldset = testPanel.querySelector(`[data-test-question="${index}"]`);
  fieldset.querySelectorAll(".quiz-option").forEach((option) => {
    option.disabled = true;
    if (Number(option.dataset.testOption) === question.answer) option.classList.add("is-correct");
    else if (option === button && !correct) option.classList.add("is-incorrect");
  });
  const feedback = testPanel.querySelector(`#test-feedback-${index}`);
  feedback.textContent = `${correct ? "Правильно!" : "Неправильно."} ${question.why}`;
  feedback.classList.toggle("feedback-correct", correct);
  feedback.classList.toggle("feedback-incorrect", !correct);
  const score = [...testAnswers.values()].filter(Boolean).length;
  testPanel.querySelector("#test-score").textContent = `Правильно: ${score} з ${testLesson.questions.length}`;
  updateDailyProgress(true);
});

const explainTopics = [
  {
    id: "fraction", name: "Дроби",
    title: "Як додавати дроби",
    intro: "Перш за все перевіряємо знаменники. Якщо вони однакові, додаємо лише чисельники.",
    steps: ["Знайди знаменники", "Додай чисельники", "Скороти дріб, якщо можливо"],
    example: "2/7 + 3/7", result: "5/7",
    mistake: "Не додавай знаменники!",
  },
  {
    id: "equation", name: "Рівняння",
    title: "Як розв’язувати лінійне рівняння",
    intro: "Мета — залишити невідоме одне в лівій частині й зробити однакові дії з обома частинами.",
    steps: ["Перенеси відомі числа", "Спрости обидві частини", "Поділи на коефіцієнт"],
    example: "3x + 5 = 17", result: "3x = 12 → x = 4",
    mistake: "Не зміни лише одну частину рівняння!",
  },
  {
    id: "perimeter", name: "Периметр",
    title: "Як знайти периметр",
    intro: "Периметр — це сума довжин усіх сторін фігури.",
    steps: ["Запиши всі сторони", "Додай їх довжини", "Зазнач одиницю виміру"],
    example: "Прямокутник: 3 см і 5 см", result: "P = 3 + 5 + 3 + 5 = 16 см",
    mistake: "Не множ площею!",
  },
  {
    id: "quadratic", name: "Квадратне рівняння",
    title: "Як розв’язувати квадратне рівняння",
    intro: "Спочатку знаходимо дискримінант, потім визначаємо кількість і значення коренів.",
    steps: ["Знайди D = b² − 4ac", "Розглянь знак D", "Застосуй формулу коренів"],
    example: "x² − 5x + 6 = 0", result: "D = 1 → x = 2; x = 3",
    mistake: "Для D < 0 немає дійсних коренів.",
  },
  {
    id: "graph", name: "Графіки",
    title: "Як побудувати графік",
    intro: "Для графіка беремо значення x, обчислюємо y і позначаємо точки на координатній площині.",
    steps: ["Склади таблицю x і y", "Познач точки (x; y)", "З’єднай точки плавною лінією"],
    example: "y = x² − 2", result: "(−2; 2), (0; −2), (2; 2)",
    mistake: "Початок координат — це (0; 0).",
  },
  {
    id: "derivative", name: "Похідна",
    title: "Як знайти похідну",
    intro: "Похідна показує, як швидко змінюється функція, і дорівнює нахилу дотичної.",
    steps: ["Визнач тип виразу", "Застосуй правило похідної", "Спрости отриманий результат"],
    example: "f(x) = x³", result: "f′(x) = 3x²",
    mistake: "Правило степеня: показник множиться і зменшується на 1.",
  },
];

const explainTabs = document.querySelector("#explain-topic-tabs");
const explainPanel = document.querySelector("#explain-panel");

function renderExplanation(topic) {
  explainPanel.innerHTML = `
    <div class="eyebrow">ПОКРОКОВЕ ПОЯСНЕННЯ</div>
    <h3>${topic.title}</h3>
    <p>${topic.intro}</p>
    <div class="explain-steps">${topic.steps.map((step, index) => `
      <article class="explain-step"><span>${index + 1}</span><h3>${step}</h3></article>`).join("")}</div>
    <div class="explain-example">
      <div><b>ПРИКЛАД</b><span>${topic.example}</span></div>
      <div><b>РОЗВ’ЯЗАННЯ</b><span>${topic.result}</span></div>
    </div>
    <p class="explain-mistake"><b>Типова помилка:</b> ${topic.mistake}</p>`;
}

explainTabs.innerHTML = explainTopics.map((topic, index) => `<button type="button" class="explain-topic-tab ${index === 0 ? "is-active" : ""}" data-explain-topic="${topic.id}">${topic.name}</button>`).join("");
renderExplanation(explainTopics[0]);

explainTabs.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-explain-topic]");
  if (!tab) return;
  explainTabs.querySelectorAll(".explain-topic-tab").forEach((item) => item.classList.toggle("is-active", item === tab));
  renderExplanation(explainTopics.find((topic) => topic.id === tab.dataset.explainTopic) || explainTopics[0]);
});
