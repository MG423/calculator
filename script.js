/*
 * script.js — Scientific Calculator
 * All calculator logic, event handling, keyboard support, and error handling.
 * Vanilla JS only — no libraries or frameworks.
 */
(() => {
  'use strict';
  // ──────────────────── DOM References ────────────────────
  const display    = document.getElementById('display');
  const buttonGrid = document.querySelector('.button-grid');
  // ──────────────────── State ────────────────────
  const ERROR_MSG = 'You are doing something wrong sir! Wanna start over?';
  let currentInput = '0';   // What the user sees on screen
  let hasError     = false; // Whether we're in an error state
  let justEvaluated = false; // Whether the last action was "="
  // ──────────────────── Display Helpers ────────────────────
  /**
   * Updates the display element with the current value,
   * and adjusts CSS classes for long text or errors.
   */
  function updateDisplay(value) {
    display.textContent = value;
    display.classList.toggle('shrink', value.length > 14);
    display.classList.toggle('error', hasError);
  }
  /** Resets calculator to its initial state. */
  function clearAll() {
    currentInput = '0';
    hasError = false;
    justEvaluated = false;
    updateDisplay(currentInput);
  }
  /** Shows an error message and flags the error state. */
  function showError() {
    hasError = true;
    currentInput = '0';
    updateDisplay(ERROR_MSG);
  }
  // ──────────────────── Input Helpers ────────────────────
  /**
   * Returns true if the last character of currentInput
   * is an arithmetic operator.
   */
  function lastCharIsOperator() {
    return /[+\-*/]$/.test(currentInput);
  }
  /**
   * Appends a digit or character to currentInput.
   * Handles the "fresh start" after an evaluation or error.
   */
  function appendDigit(digit) {
    if (hasError) { clearAll(); }
    if (justEvaluated) {
      // Start fresh after "=" was pressed and user types a digit
      currentInput = digit;
      justEvaluated = false;
    } else if (currentInput === '0' && digit !== '.') {
      currentInput = digit;
    } else {
      currentInput += digit;
    }
    updateDisplay(currentInput);
  }
  /** Appends a decimal point, guarding against duplicates. */
  function appendDecimal() {
    if (hasError) { clearAll(); }
    if (justEvaluated) {
      currentInput = '0.';
      justEvaluated = false;
      updateDisplay(currentInput);
      return;
    }
    // Find the last "number segment" to check for existing dots
    const segments = currentInput.split(/[+\-*/()]/);
    const lastSegment = segments[segments.length - 1];
    if (lastSegment.includes('.')) return; // Already has a decimal
    currentInput += '.';
    updateDisplay(currentInput);
  }
  /** Appends an arithmetic operator (+, -, *, /). */
  function appendOperator(op) {
    if (hasError) { clearAll(); }
    if (justEvaluated) {
      // Continue from the result
      justEvaluated = false;
    }
    // Replace trailing operator instead of stacking
    if (lastCharIsOperator()) {
      currentInput = currentInput.slice(0, -1) + op;
    } else {
      currentInput += op;
    }
    updateDisplay(currentInput);
  }
  /** Appends a parenthesis. */
  function appendParen(paren) {
    if (hasError) { clearAll(); }
    if (justEvaluated && paren === '(') {
      currentInput = '(';
      justEvaluated = false;
    } else if (currentInput === '0' && paren === '(') {
      currentInput = '(';
    } else {
      currentInput += paren;
    }
    justEvaluated = false;
    updateDisplay(currentInput);
  }
  /** Deletes the last character (backspace). */
  function backspace() {
    if (hasError) { clearAll(); return; }
    if (justEvaluated) { clearAll(); return; }
    currentInput = currentInput.slice(0, -1) || '0';
    updateDisplay(currentInput);
  }
  // ──────────────────── Scientific Functions ────────────────────
  /**
   * Applies a unary scientific function to the current displayed value.
   * This evaluates the current input first, then applies the function.
   */
  function applyScientific(fn) {
    if (hasError) { clearAll(); }
    // Evaluate current expression to get a number
    let value = safeEvaluate(currentInput);
    if (value === null) { showError(); return; }
    let result;
    switch (fn) {
      case 'sin':
        result = Math.sin(degreesToRadians(value));
        break;
      case 'cos':
        result = Math.cos(degreesToRadians(value));
        break;
      case 'tan': {
        // Check for values where tan is undefined (90, 270, etc.)
        const normalized = ((value % 360) + 360) % 360;
        if (normalized === 90 || normalized === 270) {
          showError();
          return;
        }
        result = Math.tan(degreesToRadians(value));
        break;
      }
      case 'log':
        if (value <= 0) { showError(); return; }
        result = Math.log10(value);
        break;
      case 'ln':
        if (value <= 0) { showError(); return; }
        result = Math.log(value);
        break;
      case 'sqrt':
        if (value < 0) { showError(); return; }
        result = Math.sqrt(value);
        break;
      case 'square':
        result = value * value;
        break;
      case 'exp':
        result = Math.exp(value);
        break;
      case 'tenx':
        result = Math.pow(10, value);
        break;
      default:
        return;
    }
    if (!isFinite(result)) { showError(); return; }
    currentInput = formatResult(result);
    justEvaluated = true;
    updateDisplay(currentInput);
  }
  /** Inserts the constant π. */
  function insertPi() {
    if (hasError) { clearAll(); }
    currentInput = String(Math.PI);
    justEvaluated = true;
    updateDisplay(formatResult(Math.PI));
  }
  /** Inserts Euler's number e. */
  function insertEuler() {
    if (hasError) { clearAll(); }
    currentInput = String(Math.E);
    justEvaluated = true;
    updateDisplay(formatResult(Math.E));
  }
  /** Toggles the sign of the current value. */
  function toggleSign() {
    if (hasError) { clearAll(); return; }
    let value = safeEvaluate(currentInput);
    if (value === null) { showError(); return; }
    value = -value;
    currentInput = String(value);
    justEvaluated = true;
    updateDisplay(formatResult(value));
  }
  /** Applies percentage (divides by 100). */
  function applyPercent() {
    if (hasError) { clearAll(); return; }
    let value = safeEvaluate(currentInput);
    if (value === null) { showError(); return; }
    value = value / 100;
    if (!isFinite(value)) { showError(); return; }
    currentInput = String(value);
    justEvaluated = true;
    updateDisplay(formatResult(value));
  }
  /** Sets up for xʸ — appends ** (power operator). */
  function startPower() {
    if (hasError) { clearAll(); return; }
    if (justEvaluated) {
      justEvaluated = false;
    }
    // Append the exponent operator
    currentInput += '**';
    updateDisplay(currentInput.replace(/\*\*/g, '^'));
  }
  // ──────────────────── Evaluation ────────────────────
  /**
   * Safely evaluates a mathematical expression string.
   * Returns the numeric result or null on failure.
   */
  function safeEvaluate(expr) {
    try {
      // Sanitize: only allow digits, operators, parens, dots, minus, and **
      const sanitized = expr.replace(/\s/g, '');
      if (!/^[0-9+\-*/().e]+$/i.test(sanitized.replace(/\*\*/g, ''))) {
        return null;
      }
      // Use Function constructor instead of eval for slight safety improvement
      const result = new Function('return (' + sanitized + ')')();
      if (typeof result !== 'number' || isNaN(result)) return null;
      if (!isFinite(result)) return null;
      return result;
    } catch {
      return null;
    }
  }
  /** Evaluate and display the result of the current expression. */
  function evaluate() {
    if (hasError) { clearAll(); return; }
    const result = safeEvaluate(currentInput);
    if (result === null) {
      showError();
      return;
    }
    currentInput = String(result);
    justEvaluated = true;
    updateDisplay(formatResult(result));
  }
  // ──────────────────── Utility Functions ────────────────────
  /** Converts degrees to radians. */
  function degreesToRadians(deg) {
    return deg * (Math.PI / 180);
  }
  /**
   * Formats a numeric result for display.
   * Limits decimal places and removes trailing zeros.
   */
  function formatResult(num) {
    if (Number.isInteger(num)) return String(num);
    // Use toPrecision for very large or very small numbers
    if (Math.abs(num) > 1e15 || (Math.abs(num) < 1e-10 && num !== 0)) {
      return num.toExponential(8);
    }
    // Round to 12 significant figures to avoid floating-point noise
    const str = parseFloat(num.toPrecision(12)).toString();
    return str;
  }
  // ──────────────────── Action Router ────────────────────
  /**
   * Routes a button action to the appropriate handler.
   */
  function handleAction(action, value) {
    switch (action) {
      case 'digit':      appendDigit(value);      break;
      case 'decimal':    appendDecimal();          break;
      case 'operator':   appendOperator(value);    break;
      case 'paren':      appendParen(value);       break;
      case 'clear':      clearAll();               break;
      case 'backspace':  backspace();               break;
      case 'equals':     evaluate();               break;
      case 'toggleSign': toggleSign();             break;
      case 'percent':    applyPercent();           break;
      case 'power':      startPower();             break;
      case 'pi':         insertPi();               break;
      case 'euler':      insertEuler();            break;
      // Scientific unary functions
      case 'sin':
      case 'cos':
      case 'tan':
      case 'log':
      case 'ln':
      case 'sqrt':
      case 'square':
      case 'exp':
      case 'tenx':
        applyScientific(action);
        break;
      default:
        break;
    }
  }
  // ──────────────────── Event Listeners ────────────────────
  // Click handler — delegated to the grid
  buttonGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    const action = btn.dataset.action;
    const value  = btn.dataset.value || '';
    handleAction(action, value);
  });
  // Keyboard handler
  document.addEventListener('keydown', (e) => {
    const key = e.key;
    // Digits
    if (/^[0-9]$/.test(key)) {
      e.preventDefault();
      handleAction('digit', key);
      return;
    }
    // Decimal
    if (key === '.') {
      e.preventDefault();
      handleAction('decimal', '');
      return;
    }
    // Operators
    const opMap = { '+': '+', '-': '-', '*': '*', '/': '/' };
    if (opMap[key]) {
      e.preventDefault();
      handleAction('operator', opMap[key]);
      return;
    }
    // Parentheses
    if (key === '(' || key === ')') {
      e.preventDefault();
      handleAction('paren', key);
      return;
    }
    // Evaluate
    if (key === 'Enter' || key === '=') {
      e.preventDefault();
      handleAction('equals', '');
      return;
    }
    // Backspace
    if (key === 'Backspace') {
      e.preventDefault();
      handleAction('backspace', '');
      return;
    }
    // Escape → Clear
    if (key === 'Escape') {
      e.preventDefault();
      handleAction('clear', '');
      return;
    }
  });
  // ──────────────────── Initialise ────────────────────
  updateDisplay(currentInput);
})();