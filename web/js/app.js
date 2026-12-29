import { createAvatar3D } from "./avatar3d.js";
import { loadState, saveState, makeId } from "./store.js";
import { createVoice } from "./voice.js";
import { extractDressColors } from "./outfit.js";

const state = loadState();
const avatar = createAvatar3D(document.getElementById("avatarCanvas"));

const els = {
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

let ttsOn = true;

const voice = createVoice({
  onResult: (text) => {
    els.chatInput.value = text;
    handleUserMessage(text);
  },
  onListenChange: (listening) => {
    els.micBtn.classList.toggle("listening", listening);
    els.status.textContent = listening ? "Listening..." : "Ready to chat • Drag to rotate";
  },
  onSpeakChange: (speaking) => {
    avatar.setSpeaking(speaking);
    els.status.textContent = speaking ? "Speaking..." : "Ready to chat • Drag to rotate";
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
      return pushBotReply(`Done! Added task: "${title}".`);
    }
  }

  if (lower.startsWith("save note:") || lower.startsWith("save note ")) {
    const content = text.replace(/^save note[:\s]+/i, "").trim();
    if (content) {
      state.notes.unshift({ id: makeId("n"), title: "Quick Note", content });
      saveState(state);
      renderNotes();
      return pushBotReply(`Saved your note: "${content}".`);
    }
  }

  if (lower.includes("show task") || lower.includes("my task")) {
    const pending = state.tasks.filter((t) => !t.done);
    if (!pending.length) return pushBotReply("You're all caught up! Zero pending tasks 🎉");
    return pushBotReply(`You have ${pending.length} pending task(s): ${pending.map((t) => t.title).join(", ")}.`);
  }

  if (lower.includes("show note") || lower.includes("my note")) {
    if (!state.notes.length) return pushBotReply("You don't have any notes saved yet.");
    return pushBotReply(`You have ${state.notes.length} note(s). Latest: "${state.notes[0].title}".`);
  }

  if (lower.match(/^(hi|hey|hello|vanakkam)/)) {
    avatar.wave();
    return pushBotReply("Hey! Vanakkam! Tell me your tasks, save a note, or upload today's dress photo so we can twin!");
  }

  if (lower.includes("dress") || lower.includes("outfit")) {
    return pushBotReply("Open the Outfit tab and upload today's dress photo! I'll match your colors and wear it right away.");
  }

  pushBotReply(
    "Got it! Right now I'm running in free offline MVP mode. Try 'Add task: ...', 'Save note: ...', or 'Show tasks'. In Phase 3, we'll connect my Rust + Gemini AI brain!"
  );
}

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
    pushBotReply(`Ooh cute outfit! I matched your colors (${result.primaryColor}). How do I look?`);
  } catch (err) {
    console.error(err);
    alert("Could not analyze that image. Please try another photo.");
  }
});

// Initial render
renderOutfit();
renderChat();
renderTasks();
renderNotes();
