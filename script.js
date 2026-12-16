const exprEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const OPS = ["+", "−", "×", "÷"];
const KEYMAP = { "*": "×", "/": "÷", "-": "−", x: "×", X: "×", ",": "." };

let expr = "";
let justEvaluated = false;

const lastChar = () => expr.slice(-1);
const lastNumber = () => (expr.match(/[\d.]*%?$/) || [""])[0];

// Safe evaluator (no eval): handles × ÷ before + −, and n% as n/100
function calculate(str) {
  const tokens = [];
  const re = /(\d+\.?\d*|\.\d+)(%?)|([+−×÷])/g;
  let m;
  while ((m = re.exec(str))) {
    tokens.push(m[3] ? m[3] : m[2] ? parseFloat(m[1]) / 100 : parseFloat(m[1]));
  }
  if (typeof tokens[tokens.length - 1] === "string") tokens.pop();
  if (tokens[0] === "−" && tokens.length > 1) { tokens.shift(); tokens[0] = -tokens[0]; }
  if (!tokens.length || typeof tokens[0] === "string") return null;

  const out = [tokens[0]];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i], n = tokens[i + 1];
    if (op === "×") out[out.length - 1] *= n;
    else if (op === "÷") {
      if (n === 0) throw new Error("Cannot divide by zero");
      out[out.length - 1] /= n;
    } else out.push(op, n);
  }
  let r = out[0];
  for (let i = 1; i < out.length; i += 2) r = out[i] === "+" ? r + out[i + 1] : r - out[i + 1];
  return parseFloat(r.toPrecision(12));
}

function render(final = false) {
  resultEl.classList.remove("error");
  exprEl.textContent = expr;
  if (!expr) { resultEl.textContent = "0"; return; }
  try {
    const hasOp = /[+−×÷%]/.test(expr.slice(1)) || expr.includes("%");
    const value = hasOp ? calculate(expr) : null;
    resultEl.textContent = value === null ? lastNumber() || expr : value;
  } catch (err) {
    resultEl.textContent = err.message;
    resultEl.classList.add("error");
  }
}

function equals() {
  if (!expr) return;
  try {
    const value = calculate(expr);
    if (value === null) return;
    exprEl.textContent = expr + " =";
    resultEl.textContent = value;
    expr = String(value);
    justEvaluated = true;
  } catch (err) {
    resultEl.textContent = err.message;
    resultEl.classList.add("error");
    expr = ""; justEvaluated = false;
  }
}

function press(raw) {
  const key = KEYMAP[raw] || raw;
  if (/^\d$/.test(key)) {
    if (justEvaluated) { expr = ""; justEvaluated = false; }
    if (lastChar() === "%") return;
    if (lastNumber() === "0") expr = expr.slice(0, -1);
    expr += key;
  } else if (key === ".") {
    if (justEvaluated) { expr = ""; justEvaluated = false; }
    const n = lastNumber();
    if (n.includes(".") || n.endsWith("%")) return;
    expr += n === "" ? "0." : ".";
  } else if (OPS.includes(key)) {
    justEvaluated = false;
    if (!expr) { if (key === "−") expr = "−"; }
    else if (expr === "−") return;
    else if (OPS.includes(lastChar())) expr = expr.slice(0, -1) + key;
    else expr += key;
  } else if (key === "%") {
    if (/\d$/.test(expr)) { expr += "%"; justEvaluated = false; }
  } else if (key === "Backspace") {
    if (justEvaluated) { expr = ""; justEvaluated = false; } else expr = expr.slice(0, -1);
  } else if (key === "Escape" || key === "Delete") {
    expr = ""; justEvaluated = false;
  } else if (key === "Enter" || key === "=") {
    equals(); return;
  } else return;
  render();
}

document.querySelectorAll(".key").forEach(btn =>
  btn.addEventListener("click", () => press(btn.dataset.key)));

document.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const valid = /^[\d.,+\-*/%xX=]$/.test(e.key) || ["Enter", "Backspace", "Escape", "Delete"].includes(e.key);
  if (!valid) return;
  e.preventDefault();
  press(e.key);
  const id = e.key === "=" ? "Enter" : e.key === "x" || e.key === "X" ? "*" : e.key === "," ? "." : e.key === "Delete" ? "Escape" : e.key;
  const btn = document.querySelector(`.key[data-key="${CSS.escape(id)}"]`);
  if (btn) { btn.classList.add("pressed"); setTimeout(() => btn.classList.remove("pressed"), 110); }
});

render();
