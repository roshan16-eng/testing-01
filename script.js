/* All interactions run locally. No API calls, accounts, or external submissions. */
(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const numberFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
  const wholeFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
  const STORAGE_KEY = "say-no-to-plastic-v1";
  const REVIEW_DATE = "28 November 2026";
  const habits = {
    bag: "Bring my reusable bag",
    bottle: "Plan a safe refill",
    lunch: "Pack a reusable lunchbox",
    refill: "Explore refill options",
    sorting: "Check before I recycle"
  };
  const challengeActions = [
    "Notice and record my single-use habits",
    "Get an existing reusable bag ready",
    "Plan a safe refill or reusable drink option",
    "Pack a meal in a reusable container",
    "Check local recycling guidance",
    "Start a conversation about reuse",
    "Choose a habit to continue"
  ];
  const quizQuestions = [
    {
      question: "Can recycling alone solve plastic pollution?",
      options: ["Yes, if we recycle every disposable item.", "No, reduction, reuse, and better systems are needed too."],
      correct: 1,
      explanation: "Recycling has practical limits. UNEP recommends action across the lifecycle, including reducing unnecessary use and building reuse systems.",
      source: "#source-unep-explainer",
      publisher: "UNEP"
    },
    {
      question: "Does a resin number guarantee that plastic is recyclable where you live?",
      options: ["No. It identifies the resin; local acceptance still matters.", "Yes. Every numbered plastic belongs in local recycling."],
      correct: 0,
      explanation: "A resin code identifies a type of plastic. Your local collection service decides which materials it accepts.",
      source: "#source-epa-recycling",
      publisher: "US EPA"
    },
    {
      question: "Can every compostable plastic go in a home compost pile?",
      options: ["Yes. Compostable always means suitable for a garden.", "No. Commercially compostable products generally need suitable facilities."],
      correct: 1,
      explanation: "Industrial and home composting conditions differ. Check the product certification and local facilities before disposing of compostable plastic.",
      source: "#source-epa-compost",
      publisher: "US EPA"
    },
    {
      question: "Is replacing plastic with another material always better for the environment?",
      options: ["Yes. Every non-plastic alternative has a lower impact.", "No. Production, repeated use, and disposal all matter."],
      correct: 1,
      explanation: "Materials have different impacts across their lifecycle. Keep using suitable items you already own and consider how often alternatives will be used.",
      source: "#source-epa-recycling",
      publisher: "US EPA"
    },
    {
      question: "Who has a role in reducing plastic pollution?",
      options: ["People, businesses, waste services, and governments.", "Only individual consumers."],
      correct: 0,
      explanation: "Personal choices help, while product design, reuse infrastructure, collection, and policy make wider change possible.",
      source: "#source-unep-initiative",
      publisher: "UNEP"
    }
  ];

  // A single local state keeps challenge updates from overwriting the pledge.
  const state = { challenge: Array(7).fill(false), pledge: null };
  let storageAvailable = true;
  let recoveredUnreadableData = false;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const saved = JSON.parse(raw);
        if (saved && Array.isArray(saved.challenge) && saved.challenge.length === 7) {
          state.challenge = saved.challenge.map((item) => item === true);
        }
        if (saved && saved.pledge && Array.isArray(saved.pledge.habits)) {
          const validHabits = [...new Set(saved.pledge.habits.filter((key) =>
            typeof key === "string" && Object.prototype.hasOwnProperty.call(habits, key)
          ))].slice(0, 3);
          if (validHabits.length) {
            state.pledge = {
              name: typeof saved.pledge.name === "string" ? saved.pledge.name.slice(0, 60) : "",
              habits: validHabits
            };
          }
        }
      } catch {
        recoveredUnreadableData = true;
      }
    }
    // Check write access too; private modes or quota restrictions can block it.
    localStorage.setItem(STORAGE_KEY + "-check", "1");
    localStorage.removeItem(STORAGE_KEY + "-check");
  } catch {
    storageAvailable = false;
  }

  function updateStorageNotes() {
    $$("[data-storage-note]").forEach((note) => {
      note.textContent = storageAvailable
        ? "Saved on this browser when you update progress or save a pledge. No information is sent."
        : "Browser storage is unavailable. Changes work for this session and will be lost on reload. Download a plan to keep a copy.";
    });
  }
  function saveState() {
    if (storageAvailable) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          version: 1, challenge: state.challenge, pledge: state.pledge
        }));
      } catch {
        storageAvailable = false;
        updateStorageNotes();
      }
    }
    return storageAvailable;
  }
  updateStorageNotes();

  // Accessible navigation. With JS disabled, all navigation links remain visible.
  const menuButton = $(".menu-toggle");
  const siteNav = $("#site-nav");
  const mobileQuery = window.matchMedia("(max-width: 760px)");
  function closeMenu(restoreFocus = false) {
    siteNav.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    if (restoreFocus) menuButton.focus();
  }
  menuButton.hidden = false;
  document.documentElement.classList.add("menu-ready");
  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") === "true";
    siteNav.classList.toggle("is-open", !open);
    menuButton.setAttribute("aria-expanded", String(!open));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      closeMenu(true);
    }
  });
  document.addEventListener("click", (event) => {
    if (!$(".site-header").contains(event.target)) closeMenu();
  });
  $$('a[href^="#"]', siteNav).forEach((link) => {
    link.addEventListener("click", () => {
      if (mobileQuery.matches) {
        closeMenu();
        const target = document.getElementById(link.getAttribute("href").slice(1));
        if (target) {
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
        }
      }
    });
  });
  if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", () => closeMenu());
  if ("IntersectionObserver" in window) {
    const navLinks = $$('.site-nav > a:not(.button)');
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      navLinks.forEach((link) => {
        if (link.hash === "#" + visible.target.id) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }, { rootMargin: "-15% 0px -50% 0px", threshold: [0, .2, .5] });
    ["home", "problem", "solutions", "take-action", "updates", "sources"].forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  // Everyday action filters.
  const filterButtons = $$(".filter");
  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      filterButtons.forEach((other) => {
        const selected = other === button;
        other.classList.toggle("active", selected);
        other.setAttribute("aria-pressed", String(selected));
      });
      let visibleCount = 0;
      $$(".solution").forEach((card) => {
        card.hidden = button.dataset.filter !== "all" && card.dataset.category !== button.dataset.filter;
        if (!card.hidden) visibleCount++;
      });
      $("#filter-status").textContent = visibleCount + " actions shown: " + button.textContent + ".";
    });
  });

  // Calculate only on request to avoid excessive screen-reader announcements.
  const calculator = $("#calculator-form");
  calculator.addEventListener("submit", (event) => {
    event.preventDefault();
    let firstInvalid = null;
    let weekly = 0;
    const categories = [];
    $$(".calc-row", calculator).forEach((row) => {
      const countInput = $('input[id$="-count"]', row);
      const percentInput = $('input[id$="-percent"]', row);
      const count = countInput.valueAsNumber;
      const percent = percentInput.valueAsNumber;
      const badCount = !Number.isFinite(count) || count < 0 || count > 10000 || !Number.isInteger(count);
      const badPercent = !Number.isFinite(percent) || percent < 0 || percent > 100 || !Number.isInteger(percent);
      const error = $(".field-error", row);
      countInput.setAttribute("aria-invalid", String(badCount));
      percentInput.setAttribute("aria-invalid", String(badPercent));
      error.hidden = !badCount && !badPercent;
      error.textContent = badCount
        ? "Use a whole weekly count from 0 to 10,000."
        : badPercent ? "Use a whole percentage from 0 to 100." : "";
      if (!firstInvalid && (badCount || badPercent)) firstInvalid = badCount ? countInput : percentInput;
      if (!badCount && !badPercent) {
        const avoided = count * percent / 100;
        weekly += avoided;
        categories.push({ label: $(".calc-item", row).textContent.trim(), annual: avoided * 52 });
      }
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    $("#annual-total").textContent = wholeFormat.format(weekly * 52);
    $("#weekly-total").textContent = numberFormat.format(weekly);
    const list = $("#category-results");
    list.replaceChildren();
    categories.forEach((category) => {
      const item = document.createElement("li");
      item.textContent = category.label + ": " + wholeFormat.format(category.annual) + "/year";
      list.appendChild(item);
    });
  });
  $$("input", calculator).forEach((input) => {
    input.addEventListener("input", () => {
      $("#result-freshness").hidden = false;
    });
  });
  calculator.addEventListener("submit", () => {
    if (!$$('input[aria-invalid="true"]', calculator).length) $("#result-freshness").hidden = true;
  });

  // Seven-day progress.
  const challengeInputs = $$('input[name="challenge"]');
  function renderChallenge() {
    challengeInputs.forEach((input, index) => { input.checked = state.challenge[index]; });
    const count = state.challenge.filter(Boolean).length;
    $("#challenge-progress").value = count;
    $("#challenge-progress").textContent = count + " of 7";
    $("#progress-label").textContent = count + " of 7 actions completed";
    $("#progress-percent").textContent = Math.round(count / 7 * 100) + "%";
    $("#challenge-message").textContent = count === 7
      ? "Seven actions explored. Choose a habit to keep in your personal pledge."
      : count === 0 ? "Choose your first action. Start small." : "You are making progress. Continue at your own pace.";
    populatePrintPlan();
  }
  challengeInputs.forEach((input, index) => {
    input.addEventListener("change", () => {
      state.challenge[index] = input.checked;
      saveState();
      renderChallenge();
    });
  });
  $("#reset-challenge").addEventListener("click", () => {
    state.challenge = Array(7).fill(false);
    saveState();
    renderChallenge();
    $("#challenge-message").textContent = "Challenge progress cleared. Your saved pledge is unchanged.";
  });

  // Quiz DOM is created with safe text nodes and native form controls.
  const quizApp = $("#quiz-app");
  let quizIndex = 0;
  let quizScore = 0;
  function renderQuestion() {
    quizApp.replaceChildren();
    const current = quizQuestions[quizIndex];
    const meta = document.createElement("div");
    meta.className = "quiz-progress";
    const position = document.createElement("span");
    position.textContent = "QUESTION " + (quizIndex + 1) + " OF " + quizQuestions.length;
    const score = document.createElement("span");
    score.textContent = "Score: " + quizScore;
    meta.append(position, score);
    const form = document.createElement("form");
    const group = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.className = "quiz-question";
    legend.id = "quiz-question";
    legend.tabIndex = -1;
    legend.textContent = current.question;
    group.appendChild(legend);
    current.options.forEach((option, index) => {
      const label = document.createElement("label");
      label.className = "quiz-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "quiz-answer";
      input.value = String(index);
      input.required = true;
      const text = document.createElement("span");
      text.textContent = option;
      label.append(input, text);
      group.appendChild(label);
    });
    const controls = document.createElement("div");
    controls.className = "quiz-controls";
    const check = document.createElement("button");
    check.type = "submit";
    check.className = "button";
    check.textContent = "Check answer";
    controls.appendChild(check);
    form.append(group, controls);
    quizApp.append(meta, form);
    legend.focus({ preventScroll: true });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const chosen = $('input[name="quiz-answer"]:checked', form);
      if (!chosen || check.disabled) return;
      const correct = Number(chosen.value) === current.correct;
      if (correct) quizScore++;
      $$("input", group).forEach((input) => { input.disabled = true; });
      check.disabled = true;
      const feedback = document.createElement("div");
      feedback.className = "quiz-feedback" + (correct ? "" : " incorrect");
      feedback.setAttribute("role", "status");
      const heading = document.createElement("strong");
      heading.textContent = correct ? "Correct." : "Not quite. Here is the useful part.";
      const explanation = document.createElement("p");
      explanation.textContent = current.explanation;
      const source = document.createElement("a");
      source.href = current.source;
      source.textContent = "Source: " + current.publisher + " ↗";
      feedback.append(heading, explanation, source);
      form.insertBefore(feedback, controls);
      check.hidden = true;
      const next = document.createElement("button");
      next.type = "button";
      next.className = "button";
      next.textContent = quizIndex === quizQuestions.length - 1 ? "See my result" : "Next question →";
      controls.appendChild(next);
      next.focus({ preventScroll: true });
      next.addEventListener("click", () => {
        quizIndex++;
        if (quizIndex < quizQuestions.length) renderQuestion();
        else renderQuizResult();
      }, { once: true });
    }, { once: true });
  }
  function renderQuizResult() {
    quizApp.replaceChildren();
    const score = document.createElement("p");
    score.className = "quiz-score";
    score.textContent = quizScore + " / " + quizQuestions.length;
    score.tabIndex = -1;
    const message = document.createElement("p");
    message.textContent = quizScore === 5
      ? "Clear thinking, useful action. You are ready to keep the conversation going."
      : "A little more clarity is a good start. Explore the FAQs or try again.";
    const restart = document.createElement("button");
    restart.type = "button";
    restart.className = "button quiz-controls";
    restart.textContent = "Try the quiz again ↺";
    restart.addEventListener("click", startQuiz);
    quizApp.append(score, message, restart);
    score.focus({ preventScroll: true });
  }
  function startQuiz() { quizIndex = 0; quizScore = 0; renderQuestion(); }
  $("#start-quiz").addEventListener("click", startQuiz);

  // Pledge saves only on explicit submission; downloads use that saved pledge.
  const pledgeForm = $("#pledge-form");
  const pledgeName = $("#pledge-name");
  const pledgeInputs = $$('input[name="habit"]');
  const pledgeError = $("#pledge-error");
  const downloadButton = $("#download-plan");
  const printButton = $("#print-plan");
  let pledgeDirty = false;
  function updatePlanButtons() {
    const ready = Boolean(state.pledge && state.pledge.habits.length && !pledgeDirty);
    downloadButton.disabled = !ready;
    printButton.disabled = !ready;
    $("#plan-help").textContent = ready
      ? "Your download includes your saved habits and current challenge progress."
      : pledgeDirty ? "Save your changes before downloading or printing a plan."
        : "Save at least one habit to download or print a personal plan.";
  }
  function showPledgeStatus(prefix) {
    const name = state.pledge && state.pledge.name ? state.pledge.name + ", " : "";
    $("#pledge-status").textContent = prefix || name + (storageAvailable
      ? "saved on this browser. No account required."
      : "your pledge is ready for this session. Download a copy before leaving.");
  }
  function markPledgeDirty() {
    pledgeDirty = true;
    pledgeError.hidden = true;
    $("#pledge-status").textContent = "You have unsaved changes.";
    updatePlanButtons();
  }
  pledgeName.addEventListener("input", markPledgeDirty);
  pledgeInputs.forEach((input) => {
    input.addEventListener("change", () => {
      if (pledgeInputs.filter((item) => item.checked).length > 3) {
        input.checked = false;
        pledgeError.textContent = "Choose up to three habits. Untick one to choose another.";
        pledgeError.hidden = false;
        return;
      }
      markPledgeDirty();
    });
  });
  pledgeForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const selected = pledgeInputs.filter((input) => input.checked).map((input) => input.value);
    if (!selected.length || selected.length > 3) {
      pledgeError.textContent = "Choose between one and three habits to save your pledge.";
      pledgeError.hidden = false;
      pledgeInputs[0].focus();
      return;
    }
    state.pledge = { name: pledgeName.value.trim().slice(0, 60), habits: selected };
    pledgeName.value = state.pledge.name;
    pledgeDirty = false;
    pledgeError.hidden = true;
    saveState();
    showPledgeStatus();
    updatePlanButtons();
    populatePrintPlan();
  });
  $("#clear-pledge").addEventListener("click", () => {
    state.pledge = null;
    pledgeDirty = false;
    pledgeForm.reset();
    pledgeError.hidden = true;
    saveState();
    showPledgeStatus("Pledge cleared. Your challenge progress is unchanged.");
    updatePlanButtons();
    populatePrintPlan();
  });
  function populatePrintPlan() {
    const saved = state.pledge;
    $("#print-name").textContent = saved && saved.name ? "Prepared for " + saved.name : "My personal plan";
    const list = $("#print-habits");
    list.replaceChildren();
    if (saved) saved.habits.forEach((key) => {
      const item = document.createElement("li");
      item.textContent = habits[key];
      list.appendChild(item);
    });
    $("#print-progress").textContent = state.challenge.filter(Boolean).length + " of 7 actions completed.";
    const challengeList = $("#print-challenge");
    challengeList.replaceChildren();
    challengeActions.forEach((action, index) => {
      const item = document.createElement("li");
      item.textContent = (state.challenge[index] ? "Completed: " : "To try: ") + "Day " + (index + 1) + " — " + action;
      challengeList.appendChild(item);
    });
  }
  function buildPlanText() {
    const saved = state.pledge;
    const lines = ["SAY NO TO PLASTIC", "My personal action plan", ""];
    if (saved.name) lines.push("Prepared for: " + saved.name, "");
    lines.push("MY ONGOING HABITS");
    saved.habits.forEach((key) => lines.push("- " + habits[key]));
    lines.push("", "MY SEVEN-DAY PROGRESS", state.challenge.filter(Boolean).length + " of 7 actions completed.");
    challengeActions.forEach((action, index) => {
      lines.push((state.challenge[index] ? "[x] " : "[ ] ") + "Day " + (index + 1) + ": " + action);
    });
    lines.push("", "Personal intentions and progress, not independently measured environmental impact.",
      "Research reviewed: " + REVIEW_DATE + ".", "Learn more from the Sources section of the website.");
    return lines.join("\n") + "\n";
  }
  downloadButton.addEventListener("click", () => {
    if (!state.pledge || pledgeDirty) return;
    const blob = new Blob([buildPlanText()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-plastic-reduction-action-plan.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  printButton.addEventListener("click", () => {
    if (!state.pledge || pledgeDirty) return;
    populatePrintPlan();
    document.body.classList.add("printing-plan");
    window.print();
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("printing-plan"));

  // Initial render happens after all state and helper functions are ready.
  if (state.pledge) {
    pledgeName.value = state.pledge.name;
    pledgeInputs.forEach((input) => { input.checked = state.pledge.habits.includes(input.value); });
    showPledgeStatus();
  }
  if (recoveredUnreadableData) {
    $("#pledge-status").textContent = "Previous saved data could not be read. Start a new plan below.";
  }
  renderChallenge();
  updatePlanButtons();
})();
