// Reusable offline assistance engine. All product terms, targets and actions are adapters.
export function searchTopics(topics, query) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    .map(word => word.length > 3 ? word.replace(/s$/, "") : word);
  return topics.filter(topic => words.every(word =>
    `${topic.title} ${topic.keywords ?? ""} ${topic.text}`.toLowerCase().includes(word)));
}
function node(tag, text, attrs = {}) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  Object.assign(el, attrs);
  return el;
}
export function mountHelp({ content, createExample, references = [], showWelcome = true }) {
  const key = content.storageKey;
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch { /* optional storage */ }
  if (typeof prefs !== "object" || Array.isArray(prefs)) prefs = {};
  const remember = () => { try { localStorage.setItem(key, JSON.stringify(prefs)); } catch { /* session still works */ } };
  const topicById = id => content.topics.find(t => t.id === id) ?? content.topics[0];
  let sourceFocus, activeTopic, activeSteps, stepIndex = 0, highlighted, previousTabindex;
  const opener = node("button", "Help", { id: "helpOpen", type: "button" });
  document.querySelector("header .actions").append(opener);
  const dialog = node("dialog", undefined, { id: "helpDialog", className: "help-dialog" });
  dialog.setAttribute("aria-labelledby", "helpHeading");
  const heading = node("h2", `${content.app} Help`, { id: "helpHeading" });
  const close = button("Close help", () => dialog.close());
  const nav = node("nav", undefined, { className: "help-nav" });
  nav.setAttribute("aria-label", "Help sections");
  const body = node("div", undefined, { id: "helpBody" });
  dialog.append(heading, close, nav, body);
  document.body.append(dialog);
  const runner = node("dialog", undefined, { id: "helpRunner", className: "help-runner" });
  runner.setAttribute("aria-labelledby", "helpStepHeading");
  document.body.append(runner);
  function button(text, action) {
    const el = node("button", text, { type: "button" });
    el.onclick = action;
    return el;
  }
  function paragraph(text) { return node("p", text); }
  function reset(title) {
    activeTopic = undefined;
    body.replaceChildren(node("h3", title));
  }
  function open(view = home) {
    if (runner.open) endRun(false);
    if (!dialog.open) sourceFocus = document.activeElement;
    view();
    if (!dialog.open) dialog.showModal();
  }
  function topic(id) {
    const item = topicById(id);
    reset(item.title); activeTopic = item.id;
    body.append(paragraph(item.text));
    if (item.target) body.append(button("Go to this area", () => {
      dialog.close(); reveal(item.target);
    }));
    for (const related of item.related ?? []) body.append(button(topicById(related).title, () => topic(related)));
    if (id === "troubleshooting") diagnostics();
    if (id === "report") report();
    if (id === "start") body.append(button("Choose a guided path", paths));
  }
  function home() {
    reset("Help home");
    body.append(paragraph(content.introduction), button("Replay welcome", welcome), button("Choose a guided task", paths));
    if (prefs.path) {
      const path = content.paths.find(p => p.id === prefs.path);
      if (path) body.append(button(`Resume: ${path.title}`, () => run(path.steps, prefs.step ?? 0, path.id)));
    }
    body.append(node("h4", "Reference documents"));
    for (const ref of references) body.append(node("a", ref.title, { href: ref.url, target: "_blank", rel: "noopener" }));
    body.append(paragraph("Did you know? Named revisions are deliberate checkpoints, separate from autosave. More tips are available here whenever you want them."), button("In progress", () => topic("progress")));
  }
  function welcome() {
    reset(`Welcome to ${content.app}`);
    body.append(paragraph(content.introduction), paragraph("New to craft? Start with Core Concepts. Already a maker? Jump straight to a guided task. You perform each action yourself; help never silently applies edits."), button("Core Concepts", () => topic("concepts")));
    pathButtons(3);
    const example = button("Create optional example project", async () => {
      example.disabled = true;
      feedback.textContent = "Creating a separate example…";
      try {
        if (!(await createExample())) throw Error("Example was not created. Resolve pending edits or save errors in the app, then try again.");
        feedback.textContent = "Example created as a separate project. Choose a guided path or close help to explore.";
      } catch (error) { feedback.textContent = error.message; }
      finally { example.disabled = false; }
    });
    const feedback = paragraph(""); feedback.setAttribute("role", "status");
    body.append(example, feedback, button("Skip for now", () => { prefs.welcomed = true; remember(); dialog.close(); }));
  }
  function pathButtons(limit = content.paths.length) {
    for (const path of content.paths.slice(0, limit)) body.append(button(path.title, () => run(path.steps, 0, path.id)));
  }
  function paths() {
    reset("Guided Tasks");
    body.append(paragraph("Choose any path. Back and Choose another path are always available. Steps are self-paced: Next means you are ready to continue, not that the app has validated your craft work."));
    pathButtons();
  }
  function clearHighlight() {
    if (highlighted) {
      highlighted.classList.remove("help-highlight");
      if (previousTabindex === null) highlighted.removeAttribute("tabindex");
      else highlighted.setAttribute("tabindex", previousTabindex);
      highlighted = undefined;
    }
  }
  function reveal(id) {
    clearHighlight();
    const el = document.getElementById(id);
    if (!el) return false;
    document.dispatchEvent(new CustomEvent("studio-reveal", {detail: id}));
    for (let parent = el; parent; parent = parent.parentElement) if (parent.tagName === "DETAILS") parent.open = true;
    if (el.closest("dialog:not([open])") || el.closest("[hidden]")) return false;
    highlighted = el;
    previousTabindex = el.getAttribute("tabindex");
    el.classList.add("help-highlight");
    if (!el.hasAttribute("tabindex") && !el.matches("button,input,select,textarea,a")) el.tabIndex = -1;
    el.scrollIntoView({ behavior: "instant", block: "center" });
    el.focus({ preventScroll: true });
    return true;
  }
  function run(steps, index = 0, path) {
    document.dispatchEvent(new CustomEvent("studio-reveal", {detail: path === "amigurumi" ? "amiStarter" : path === "picture" ? "pictureLibraryPanel" : "chart"}));
    prefs.welcomed = true; prefs.path = path; prefs.step = Math.max(0, Math.min(Number.isInteger(index) ? index : 0, steps.length - 1)); remember();
    dialog.close(); activeSteps = steps; stepIndex = prefs.step;
    showStep();
  }
  function dockRunner() {
    // Native modal editors make outside controls inert. Keep guidance inside
    // the active editor so Back/Next remain operable while a draft is open.
    const modal = [...document.querySelectorAll("dialog[open]")]
      .filter(el => el !== dialog && el !== runner && el.matches(":modal")).at(-1);
    const parent = modal ?? document.body;
    if (runner.parentElement !== parent) parent.append(runner);
  }
  new MutationObserver(() => { if (runner.open) dockRunner(); })
    .observe(document.body, {subtree:true, attributes:true, attributeFilter:["open"]});
  function showStep() {
    const [target, title, text] = activeSteps[stepIndex];
    const available = reveal(target);
    runner.replaceChildren(node("h2", `${stepIndex + 1} of ${activeSteps.length}: ${title}`, { id: "helpStepHeading" }), paragraph(text));
    const live = paragraph(available ? "Highlighted control is ready. Use it in the app, then choose Next when ready." : "This control is not visible yet. Complete the preceding action or open its editor, then choose Locate control. You can also go Back.");
    live.setAttribute("role", "status"); runner.append(live);
    runner.append(button("Locate control", () => { const ready = reveal(target); live.textContent = ready ? "Control highlighted." : "Still unavailable. Open the relevant editor or complete the preceding action."; }));
    const back = button("Back", () => { stepIndex--; advance(); }); back.disabled = stepIndex === 0;
    runner.append(back, button(stepIndex === activeSteps.length - 1 ? "Finish guide" : "Next", () => {
      if (stepIndex < activeSteps.length - 1) { stepIndex++; advance(); }
      else {
        prefs.completed = [...new Set([...(Array.isArray(prefs.completed) ? prefs.completed : []), prefs.path ?? "tour"])];
        delete prefs.path; delete prefs.step; remember(); endRun(false);
        open(() => { reset("Guide finished"); body.append(paragraph("You reached the end of this guide. Review your work and the app's save status. Help has not validated craft correctness."), button("Choose another path", paths)); });
      }
    }), button("Choose another path", () => { endRun(false); open(paths); }), button("Stop guide", () => endRun()));
    dockRunner();
    if (!runner.open) runner.show();
  }
  function advance() { prefs.step = stepIndex; remember(); showStep(); }
  function endRun(restore = true) {
    runner.close(); clearHighlight();
    if (restore) opener.focus();
  }
  function search() {
    reset("Search Help & Actions");
    const input = node("input", undefined, { type: "search", id: "helpSearch", placeholder: "Try: add project, swatch, backup…" });
    const label = node("label", "Search topics and actions"); label.append(input);
    const results = node("div", undefined, { id: "helpResults" });
    const count = paragraph(""); count.setAttribute("role", "status");
    const actions = [
      ["Replay welcome", welcome], ["Feature Tour", () => run(content.tour)],
      ["Guided Tasks", paths], ["Download problem report", () => topic("report")],
    ];
    const render = () => {
      results.replaceChildren();
      const found = searchTopics(content.topics, input.value);
      count.textContent = found.length ? `${found.length} help topics` : "No matching help. Try fewer words, such as chart, yarn, or save.";
      for (const [title, action] of actions) if (title.toLowerCase().includes(input.value.toLowerCase().trim())) results.append(button(title, action));
      for (const item of found) results.append(button(item.title, () => topic(item.id)));
    };
    input.oninput = render; body.append(label, count, results); render();
    queueMicrotask(() => input.focus());
  }
  function guide() { reset("User Guide"); for (const item of content.topics) body.append(button(item.title, () => topic(item.id))); }
  function diagnostics() {
    for (const issue of content.diagnostics) body.append(button(issue.symptom, () => {
      reset(issue.symptom); body.append(paragraph(issue.question));
      for (const [answer, solution] of [["Yes", issue.yes], ["No / not sure", issue.no]]) body.append(button(answer, () => {
        reset(issue.symptom); body.append(paragraph(solution), button("Try another symptom", () => topic("troubleshooting")), button("Report problem", () => topic("report")));
      }));
    }));
  }
  function report() {
    const notes = node("textarea", undefined, { id: "helpReportNotes", rows: 6, placeholder: "What did you do? What happened? What did you expect?" });
    const label = node("label", "Your reproduction notes (review before sharing)"); label.append(notes);
    body.append(label, button("Download local problem report", () => {
      const blob = new Blob([`${content.app} problem report\nSource baseline: ${content.version ?? "In progress"}\nTime: ${new Date().toISOString()}\n\nSteps, actual and expected behavior:\n${notes.value}\n`], { type: "text/plain" });
      const url = URL.createObjectURL(blob), link = node("a", undefined, { href: url, download: content.reportFilename ?? "problem-report.txt" });
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    }));
  }
  const sections = [["Help home",home],["Getting Started",welcome],["Feature Tour",() => run(content.tour)],["Guided Tasks",paths],["User Guide",guide],["Search Help",search],["Troubleshooting",() => topic("troubleshooting")],["Keyboard Shortcuts",() => topic("shortcuts")],["Release Notes",() => topic("releases")],["Report Problem",() => topic("report")],["About",() => topic("about")]];
  for (const [label, action] of sections) nav.append(button(label, action));
  const contexts = new Map();
  for (const [id, topicId] of Object.entries(content.contexts)) {
    const el = document.getElementById(id), section = el?.closest("section");
    if (section && !contexts.has(section)) contexts.set(section, topicId);
    const detail = el?.closest("details");
    if (detail && !detail.dataset.helpTopic) {
      detail.dataset.helpTopic = topicId;
      const summary = detail.querySelector("summary");
      if (summary) summary.after(button("Help for this area", () => open(() => topic(topicId))));
    }
    if (el) {
      el.dataset.helpTopic ??= topicId;
      const text = topicById(topicId).text.split(". ")[0] + ".";
      if (!el.title) el.title = text;
    }
  }
  for (const section of document.querySelectorAll("main section")) {
    const topicId = contexts.get(section) ?? "advanced";
    section.dataset.helpTopic = topicId;
    const heading = section.querySelector("h2,h3,summary");
    if (heading) heading.after(button("Help for this area", () => open(() => topic(topicId))));
  }
  for (const state of content.emptyStates ?? []) {
    const list = document.getElementById(state.id);
    if (!list) continue;
    const hint = node("div", undefined, { className: "help-empty" });
    hint.append(paragraph(state.text), button(state.action, () => reveal(state.target)), button("Learn more", () => open(() => topic(state.topic))));
    list.after(hint);
    const update = () => { hint.hidden = list.childElementCount > 0; };
    new MutationObserver(update).observe(list, {childList:true}); update();
  }
  opener.onclick = () => open();
  dialog.addEventListener("close", () => { if (!runner.open && !highlighted && sourceFocus?.isConnected) sourceFocus.focus(); });
  dialog.addEventListener("cancel", () => { prefs.welcomed = true; remember(); });
  document.addEventListener("keydown", event => {
    if (event.key === "F1") {
      event.preventDefault();
      const id = document.activeElement?.closest("[data-help-topic]")?.dataset.helpTopic;
      open(() => id ? topic(id) : home());
    } else if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "p") {
      event.preventDefault(); open(search);
    } else if (event.key === "Escape" && runner.open && !document.querySelector("dialog[open]:not(#helpRunner)")) { event.preventDefault(); endRun(); }
  });
  if (showWelcome && !prefs.welcomed) open(welcome);
  return { open, topic: id => open(() => topic(id)), activeTopic: () => activeTopic };
}
