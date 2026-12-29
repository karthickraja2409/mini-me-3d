const STORAGE_KEY = "minime3d_state_v1";

const defaultState = {
  lang: "tanglish",
  tasks: [
    { id: "t1", title: "Try uploading today's dress photo", done: false },
    { id: "t2", title: "Test voice chat with Mini-Me", done: false }
  ],
  notes: [
    {
      id: "n1",
      title: "App Vision",
      content: "My personal 3D Self assistant built with Rust + AI!"
    }
  ],
  messages: [
    {
      role: "bot",
      text: "Hey vanakkam! Naan unga Mini-Me 3D ✨ 'Add task: ...', 'Save note: ...' nu sollunga, illa Outfit tab-la today dress photo upload pannunga!"
    }
  ],
  outfit: {
    style: "hoodie",
    primaryColor: "#6366f1",
    secondaryColor: "#e0e7ff",
    pattern: "plain"
  }
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    return {
      lang: parsed.lang ?? defaultState.lang,
      tasks: parsed.tasks ?? defaultState.tasks,
      notes: parsed.notes ?? defaultState.notes,
      messages: parsed.messages ?? defaultState.messages,
      outfit: { ...defaultState.outfit, ...(parsed.outfit ?? {}) }
    };
  } catch {
    return structuredClone(defaultState);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn("Could not save state:", err);
  }
}

export function makeId(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}
