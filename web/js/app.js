import { createAvatar3D } from "./avatar3d.js";
import { loadState, saveState, makeId } from "./store.js";
import { createVoice } from "./voice.js";
import { extractDressColors } from "./outfit.js";

const state = loadState();
const avatar = createAvatar3D(document.getElementById("avatarCanvas"));

const els = {
  langSelect: document.getElementById("langSelect"),
  status: document.getElementById("avatarStatus"),
  outfitBadge: document.getElementById("outfitBadge"),
  waveBtn: document.getElementById("waveBtn"),
  ttsToggle: document.getElementById("ttsToggle"),
  tabs: document.querySelectorAll(".tab"),
  panels: document.querySelectorAll(".panel"),
  chatMessages: document.getElementById("chatMessages"),
  chatInput: document.getElementById("chatInput"),
  sendBtn: document.getElementById("sendBtn"),
  micBtn: document.getElementById("micBtn"),
  taskInput: document.getElementById("taskInput"),
  addTaskBtn: document.getElementById("addTaskBtn"),
  taskList: document.getElementById("taskList"),
  taskCount: document.getElementById("taskCount"),
  noteTitle: document.getElementById("noteTitle"),
  noteContent: document.getElementById("noteContent"),
  addNoteBtn: document.getElementById("addNoteBtn"),
  noteList: document.getElementById("noteList"),
  noteCount: document.getElementById("noteCount"),
  dressUpload: document.getElementById("dressUpload"),
  dressPreview: document.getElementById("dressPreview"),
  styleChips: document.querySelectorAll("#styleChips .chip"),
  patternChips: document.querySelectorAll("#patternChips .chip"),
  primaryColor: document.getElementById("primaryColor"),
  secondaryColor: document.getElementById("secondaryColor")
};

const I18N = {
  en: {
    ready: "Ready to chat • Drag to rotate",
    listening: "Listening...",
    speaking: "Speaking...",
    greet: "Hey! Ask me doubts, add tasks, save notes, or upload today's dress photo so we can twin!",
    taskAdded: (t) => `Done! Added task: "${t}".`,
    noteSaved: (n) => `Saved your note: "${n}".`,
    noTasks: "You're all caught up! Zero pending tasks 🎉",
    pendingTasks: (count, list) => `You have ${count} pending task(s): ${list}.`,
    noNotes: "You don't have any notes saved yet.",
    notesCount: (count, latest) => `You have ${count} note(s). Latest: "${latest}".`,
    dressHint: "Open the Outfit tab and upload today's dress photo! I'll match your colors and wear it right away.",
    outfitMatched: (c) => `Ooh cute outfit! I matched your colors (${c}). How do I look?`,
    fallback: "Got it! Try 'Add task: ...', 'Save note: ...', or 'Show tasks'. In Phase 3, we'll connect my Rust + Gemini AI brain!",
    placeholder: "Ask me, or say 'Add task: ...'"
  },
  tanglish: {
    ready: "Pesa ready • Drag panni rotate pannunga",
    listening: "Kekuren...",
    speaking: "Pesuren...",
    greet: "Hey vanakkam! Doubts kelunga, task/note add pannunga, illa today dress photo upload pannunga!",
    taskAdded: (t) => `Super! Task add panniyachu: "${t}".`,
    noteSaved: (n) => `Note save panniyachu: "${n}".`,
    noTasks: "Super! Ellam mudichitinga, pending tasks edhuvum illa 🎉",
    pendingTasks: (count, list) => `Unga kitta ${count} pending task(s) irukku: ${list}.`,
    noNotes: "Innum notes edhuvum save pannala.",
    notesCount: (count, latest) => `${count} note(s) irukku. Latest: "${latest}".`,
    dressHint: "Outfit tab open panni today dress photo upload pannunga! Naan adhe color-la wear pannikiren.",
    outfitMatched: (c) => `Semma cute dress! Naan unga colors match panniten (${c}). Eppadi iruken?`,
    fallback: "Purinjidhu! 'Add task: ...', 'Save note: ...' nu try pannunga. Phase 3-la Rust + Gemini AI brain connect pannalam!",
    placeholder: "Kelunga, illa 'Add task: ...'"
  },
  ta: {
    ready: "பேச தயார் • சுழற்ற இழுக்கவும்",
    listening: "கேட்கிறேன்...",
    speaking: "பேசுகிறேன்...",
    greet: "வணக்கம்! சந்தேகம் கேளுங்க, டாஸ்க்/நோட் சேருங்க, அல்லது இன்றைய உடை புகைப்படத்தை பதிவேற்றுங்க!",
    taskAdded: (t) => `சரி! டாஸ்க் சேர்க்கப்பட்டது: "${t}".`,
    noteSaved: (n) => `குறிப்பு சேமிக்கப்பட்டது: "${n}".`,
    noTasks: "சூப்பர்! நிலுவையில் உள்ள டாஸ்குகள் ஏதுமில்லை 🎉",
    pendingTasks: (count, list) => `உங்களிடம் ${count} டாஸ்குகள் உள்ளன: ${list}.`,
    noNotes: "இன்னும் குறிப்புகள் எதுவும் சேமிக்கவில்லை.",
    notesCount: (count, latest) => `${count} குறிப்புகள் உள்ளன. சமீபத்தியது: "${latest}".`,
    dressHint: "Outfit தாவலைத் திறந்து இன்றைய உடை புகைப்படத்தை பதிவேற்றுங்க! நான் அதே நிறத்தை அணிந்துகொள்கிறேன்.",
    outfitMatched: (c) => `ரொம்ப அழகா இருக்கு! உங்கள் நிறத்தை (${c}) பொருத்திவிட்டேன். எப்படி இருக்கிறேன்?`,
    fallback: "புரிந்தது! 'Add task: ...', 'Save note: ...' என முயற்சிக்கவும். Phase 3-இல் Rust + Gemini AI இணைக்கலாம்!",
    placeholder: "கேளுங்கள், அல்லது 'Add task: ...'"
  }
};

const tr = () => I18N[state.lang] || I18N.tanglish;

let ttsOn = true;

const voice = createVoice({
  onResult: (text) => {
    els.chatInput.value = text;
    handleUserMessage(text);
  },
  onListenChange: (listening) => {
    els.micBtn.classList.toggle("listening", listening);
    els.status.textContent = listening ? tr().listening : tr().ready;
  },
  onSpeakChange: (speaking) => {
    avatar.setSpeaking(speaking);
    els.status.textContent = speaking ? tr().speaking : tr().ready;
  }
});

function renderOutfit() {
  const { style, primaryColor, secondaryColor, pattern } = state.outfit;
  avatar.applyOutfit(state.outfit);
  els.primaryColor.value = primaryColor;
  els.secondaryColor.value = secondaryColor;
  els.styleChips.forEach((c) => c.classList.toggle("active", c.dataset.style === style));
  els.patternChips.forEach((c) => c.classList.toggle("active", c.dataset.pattern === pattern));
  const label = style.charAt(0).toUpperCase() + style.slice(1);
  els.outfitBadge.textContent = `${label} • ${pattern} • ${primaryColor}`;
}

function renderChat() {
  els.chatMessages.innerHTML = "";
  for (const m of state.messages) {
    const div = document.createElement("div");
    div.className = `msg ${m.role}`;
    div.textContent = m.text;
    els.chatMessages.appendChild(div);
  }
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
}

function renderTasks() {
  const pending = state.tasks.filter((t) => !t.done).length;
  els.taskCount.textContent = pending;
  els.taskList.innerHTML = "";
  for (const task of state.tasks) {
    const li = document.createElement("li");
    li.className = `task-item ${task.done ? "done" : ""}`;
    li.innerHTML = `
      <input type="checkbox" ${task.done ? "checked" : ""} />
      <span></span>
      <button class="delete-btn" title="Delete">✕</button>
    `;
    li.querySelector("span").textContent = task.title;
    li.querySelector("input").addEventListener("change", (e) => {
      task.done = e.target.checked;
      saveState(state);
      renderTasks();
    });
    li.querySelector(".delete-btn").addEventListener("click", () => {
      state.tasks = state.tasks.filter((t) => t.id !== task.id);
      saveState(state);
      renderTasks();
    });
    els.taskList.appendChild(li);
  }
}

function renderNotes() {
  els.noteCount.textContent = state.notes.length;
  els.noteList.innerHTML = "";
  for (const note of state.notes) {
    const card = document.createElement("div");
    card.className = "note-card";
    card.innerHTML = `
      <button class="delete-btn" style="position:absolute;top:8px;right:8px;" title="Delete">✕</button>
      <h3></h3>
      <p></p>
    `;
    card.querySelector("h3").textContent = note.title || "Untitled Note";
    card.querySelector("p").textContent = note.content;
    card.querySelector(".delete-btn").addEventListener("click", () => {
      state.notes = state.notes.filter((n) => n.id !== note.id);
      saveState(state);
      renderNotes();
    });
    els.noteList.appendChild(card);
  }
}

function pushBotReply(text) {
  state.messages.push({ role: "bot", text });
  saveState(state);
  renderChat();
  voice.speak(text);
}

function handleUserMessage(rawText) {
  const text = rawText.trim();
  if (!text) return;

  state.messages.push({ role: "user", text });
  els.chatInput.value = "";
  renderChat();

  const lower = text.toLowerCase();

  // Smart command routing (Phase 3 will upgrade this to Gemini tool-calling)
  if (lower.startsWith("add task:") || lower.startsWith("add task ")) {
    const title = text.replace(/^add task[:\s]+/i, "").trim();
    if (title) {
      state.tasks.unshift({ id: makeId("t"), title, done: false });
      saveState(state);
      renderTasks();
      avatar.wave();
      return pushBotReply(tr().taskAdded(title));
    }
  }

  if (lower.startsWith("save note:") || lower.startsWith("save note ")) {
    const content = text.replace(/^save note[:\s]+/i, "").trim();
    if (content) {
      state.notes.unshift({ id: makeId("n"), title: "Quick Note", content });
      saveState(state);
      renderNotes();
      return pushBotReply(tr().noteSaved(content));
    }
  }

  if (lower.includes("show task") || lower.includes("my task")) {
    const pending = state.tasks.filter((t) => !t.done);
    if (!pending.length) return pushBotReply(tr().noTasks);
    return pushBotReply(tr().pendingTasks(pending.length, pending.map((t) => t.title).join(", ")));
  }

  if (lower.includes("show note") || lower.includes("my note")) {
    if (!state.notes.length) return pushBotReply(tr().noNotes);
    return pushBotReply(tr().notesCount(state.notes.length, state.notes[0].title));
  }

  if (lower.match(/^(hi|hey|hello|vanakkam|வணக்கம்)/)) {
    avatar.wave();
    return pushBotReply(tr().greet);
  }

  if (lower.includes("dress") || lower.includes("outfit") || lower.includes("உடை")) {
    return pushBotReply(tr().dressHint);
  }

  pushBotReply(tr().fallback);
}

function applyLanguage() {
  els.langSelect.value = state.lang;
  voice.setLang(state.lang);
  els.status.textContent = tr().ready;
  els.chatInput.placeholder = tr().placeholder;
}

els.langSelect.addEventListener("change", (e) => {
  state.lang = e.target.value;
  saveState(state);
  applyLanguage();
  avatar.wave();
  pushBotReply(tr().greet);
});

// Tabs
els.tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    els.tabs.forEach((t) => t.classList.remove("active"));
    els.panels.forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
  });
});

// Events
els.waveBtn.addEventListener("click", () => avatar.wave());
els.ttsToggle.addEventListener("click", () => {
  ttsOn = !ttsOn;
  els.ttsToggle.classList.toggle("active", ttsOn);
  voice.setTtsEnabled(ttsOn);
});

els.sendBtn.addEventListener("click", () => handleUserMessage(els.chatInput.value));
els.chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleUserMessage(els.chatInput.value);
});
els.micBtn.addEventListener("click", () => voice.toggleListen());

els.addTaskBtn.addEventListener("click", () => {
  const title = els.taskInput.value.trim();
  if (!title) return;
  state.tasks.unshift({ id: makeId("t"), title, done: false });
  els.taskInput.value = "";
  saveState(state);
  renderTasks();
});

els.addNoteBtn.addEventListener("click", () => {
  const title = els.noteTitle.value.trim();
  const content = els.noteContent.value.trim();
  if (!title && !content) return;
  state.notes.unshift({ id: makeId("n"), title: title || "Quick Note", content });
  els.noteTitle.value = "";
  els.noteContent.value = "";
  saveState(state);
  renderNotes();
});

els.styleChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    state.outfit.style = chip.dataset.style;
    saveState(state);
    renderOutfit();
  });
});

els.patternChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    state.outfit.pattern = chip.dataset.pattern;
    saveState(state);
    renderOutfit();
  });
});

els.primaryColor.addEventListener("input", (e) => {
  state.outfit.primaryColor = e.target.value;
  saveState(state);
  renderOutfit();
});

els.secondaryColor.addEventListener("input", (e) => {
  state.outfit.secondaryColor = e.target.value;
  saveState(state);
  renderOutfit();
});

els.dressUpload.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const result = await extractDressColors(file);
    els.dressPreview.src = result.dataUrl;
    els.dressPreview.classList.remove("hidden");
    state.outfit.primaryColor = result.primaryColor;
    state.outfit.secondaryColor = result.secondaryColor;
    saveState(state);
    renderOutfit();
    avatar.wave();
    pushBotReply(tr().outfitMatched(result.primaryColor));
  } catch (err) {
    console.error(err);
    alert("Could not analyze that image. Please try another photo.");
  }
});

const avatarUpload = document.getElementById("avatarUpload");
if (avatarUpload) {
  avatarUpload.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      await avatar.loadGlbAvatar(url);
      els.outfitBadge.textContent = `Custom 3D • ${file.name}`;
      pushBotReply(`Awesome! Loaded your real 3D avatar (${file.name}). Drag to rotate me!`);
    } catch (err) {
      console.error(err);
      alert("Could not load that .glb/.gltf file. Please try another 3D avatar.");
    }
  });
}

// Initial render
applyLanguage();
renderOutfit();
renderChat();
renderTasks();
renderNotes();
