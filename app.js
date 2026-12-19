const functions = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  sqrt: Math.sqrt,
  ln: Math.log,
  log: Math.log10,
  abs: Math.abs,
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
  if (showingResult && /[0-9.(πe]|sin|cos|tan|sqrt|ln|log/.test(value)) {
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

const lessons = {
  derivative: {
    category: "АНАЛІЗ · ПОХІДНА",
    title: "Похідна — миттєва швидкість змін",
    intro: "Уяви, що графік — це дорога. Похідна в кожній точці показує, наскільки круто вона піднімається або спускається. Геометрично це нахил дотичної до графіка.",
    formula: "f(x) = x²    →    f′(x) = 2x",
    example: "Для f(x) = x² при x = 3 нахил дорівнює f′(3) = 6. Що далі від нуля, то крутіша парабола.",
  },
  integral: {
    category: "АНАЛІЗ · ІНТЕГРАЛ",
    title: "Інтеграл збирає маленькі частинки",
    intro: "Визначений інтеграл додає нескінченно багато тонких смужок. Так можна знайти площу під графіком або відстань, пройдену за часом.",
    formula: "∫₀² x dx = [x² / 2]₀² = 2",
    example: "Інтегрування — обернена дія до диференціювання: похідна x² дорівнює 2x, а первісна для 2x — це x².",
  },
  vectors: {
    category: "АЛГЕБРА · ВЕКТОРИ",
    title: "Вектор має напрям і довжину",
    intro: "Вектор описує переміщення: не лише «наскільки», а й «куди». Його можна додати до іншого вектора або помножити на число, змінюючи довжину.",
    formula: "a⃗ = (3, 2)    →    |a⃗| = √(3² + 2²) = √13",
    example: "Матриця — це таблиця чисел, яка може повертати, розтягувати й відображати вектори. Так описують перетворення зображень і простору.",
  },
  limits: {
    category: "АНАЛІЗ · ГРАНИЦІ",
    title: "Границя — куди прямує значення",
    intro: "Границя описує, до якого числа наближається функція, коли x стає дедалі ближчим до певної точки. Саме ця ідея лежить в основі похідних та інтегралів.",
    formula: "limₓ→₂ (x² − 4)/(x − 2) = 4",
    example: "При x = 2 дріб не визначений, але для всіх інших x він дорівнює x + 2. Коли x прямує до 2, значення прямує до 4.",
  },
};

const lessonDialog = document.querySelector("#lesson-dialog");
document.querySelector(".topic-grid").addEventListener("click", (event) => {
  const button = event.target.closest("[data-topic]");
  if (!button) return;
  const lesson = lessons[button.dataset.topic];
  document.querySelector("#lesson-category").textContent = lesson.category;
  document.querySelector("#lesson-title").textContent = lesson.title;
  document.querySelector("#lesson-content").innerHTML =
    `<p>${lesson.intro}</p><div class="lesson-formula">${lesson.formula}</div><p class="lesson-example">${lesson.example}</p>`;
  lessonDialog.showModal();
});
document.querySelector(".dialog-close").addEventListener("click", () => lessonDialog.close());
document.querySelector(".dialog-done").addEventListener("click", () => lessonDialog.close());
lessonDialog.addEventListener("click", (event) => {
  if (event.target === lessonDialog) lessonDialog.close();
});
