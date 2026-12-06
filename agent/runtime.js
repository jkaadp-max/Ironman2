// OpenJarvis-inspired tool runtime for Ironman2.
// Tools are deliberately read-only or computational in this first stage.
const TOOL_SPECS = [
  { name: "calculator", description: "Evaluate a basic arithmetic expression. Supports +, -, *, /, %, parentheses and powers.", parameters: { type: "object", properties: { expression: { type: "string", description: "Arithmetic expression, e.g. (1250 * 3) / 4" } }, required: ["expression"] } },
  { name: "get_current_datetime", description: "Get the current server date and time in ISO format.", parameters: { type: "object", properties: {}, required: [] } }
];

function calculate(expression) {
  if (typeof expression !== "string" || !expression.trim() || expression.length > 160) throw new Error("Enter a short arithmetic expression.");
  const tokens = expression.match(/\s*(?:\d+(?:\.\d+)?|[()+\-*/%^])\s*/g);
  if (!tokens || tokens.join("").replace(/\s/g, "") !== expression.replace(/\s/g, "")) throw new Error("Only numbers and basic arithmetic operators are allowed.");
  const t = tokens.map(x => x.trim()).filter(Boolean);
  let i = 0;
  function primary() {
    const x = t[i++];
    if (x === "+") return primary();
    if (x === "-") return -primary();
    if (x === "(") { const v = sum(); if (t[i++] !== ")") throw new Error("Missing closing parenthesis."); return v; }
    if (!x || !/^\d+(?:\.\d+)?$/.test(x)) throw new Error("Invalid expression.");
    return Number(x);
  }
  function power() { let v = primary(); if (t[i] === "^") { i++; v = v ** power(); } return v; }
  function product() { let v = power(); while (["*", "/", "%"].includes(t[i])) { const op=t[i++], b=power(); if ((op === "/" || op === "%") && b === 0) throw new Error("Division by zero is not allowed."); v = op === "*" ? v*b : op === "/" ? v/b : v%b; } return v; }
  function sum() { let v=product(); while (["+", "-"].includes(t[i])) { const op=t[i++], b=product(); v=op==="+"?v+b:v-b; } return v; }
  const result = sum();
  if (i !== t.length || !Number.isFinite(result)) throw new Error("Invalid or out-of-range expression.");
  return Number(result.toPrecision(12));
}

export function getToolDefinitions() {
  return TOOL_SPECS.map(({name,description,parameters}) => ({name,description,parameters}));
}
export async function executeTool(name, args = {}) {
  if (name === "calculator") return { result: calculate(args.expression) };
  if (name === "get_current_datetime") return { iso: new Date().toISOString(), local: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }), timezone: "Asia/Kolkata" };
  throw new Error("Tool is not available.");
}
