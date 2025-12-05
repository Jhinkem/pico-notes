// 1. Text Formatting
function format(command, value = null) {
  document.execCommand(command, false, value);
  document.getElementById("editor").focus();
}

// 2. Data Variables
const editor = document.getElementById("editor");
const titleInput = document.getElementById("note-title");
const notesList = document.getElementById("notes-list");

// Load Data
let savedNotes = JSON.parse(localStorage.getItem("picoNotesData")) || [];
let currentNoteId = null;

// 3. Render List (Now with RED X)
function renderNotesList() {
  notesList.innerHTML = "";
  savedNotes.forEach((note) => {
    const div = document.createElement("div");
    div.className = `note-item ${note.id === currentNoteId ? "active" : ""}`;

    // We insert HTML for Title AND Button
    div.innerHTML = `
            <span>${note.title || "Untitled Note"}</span>
            <button class="delete-btn" onclick="deleteNote(${
              note.id
            }, event)">✕</button>
        `;

    // Click to Load
    div.onclick = () => loadNote(note.id);

    notesList.appendChild(div);
  });
}

function loadNote(id) {
  const note = savedNotes.find((n) => n.id === id);
  if (note) {
    currentNoteId = note.id;
    editor.innerHTML = note.content;
    titleInput.value = note.title || "";
    renderNotesList();
  }
}

document.getElementById("new-note-btn").addEventListener("click", () => {
  if (currentNoteId) saveCurrentNote();
  currentNoteId = Date.now();
  editor.innerHTML = "";
  titleInput.value = "";
  titleInput.focus();
  savedNotes.push({ id: currentNoteId, title: "New Note", content: "" });
  renderNotesList();
});

editor.addEventListener("input", () => saveCurrentNote());
titleInput.addEventListener("input", () => saveCurrentNote());

function saveCurrentNote() {
  if (!currentNoteId) return;
  const index = savedNotes.findIndex((n) => n.id === currentNoteId);
  if (index !== -1) {
    savedNotes[index].content = editor.innerHTML;
    savedNotes[index].title = titleInput.value;
    localStorage.setItem("picoNotesData", JSON.stringify(savedNotes));
    renderNotesList();
  }
}

// 4. Delete Logic (Gentle Reminder)
window.deleteNote = function (id, event) {
  // STOP the click from opening the note behind the button
  event.stopPropagation();

  // Option 2 Message
  const message =
    "Are you done with this note? \n\nMake sure you have exported it (Save to Disk) before removing it, or you won't be able to get it back.";

  if (confirm(message)) {
    savedNotes = savedNotes.filter((n) => n.id !== id);
    localStorage.setItem("picoNotesData", JSON.stringify(savedNotes));

    // If we deleted the active note, clear screen
    if (id === currentNoteId) {
      editor.innerHTML = "";
      titleInput.value = "";
      currentNoteId = null;
    }
    renderNotesList();
  }
};

// --- FILE SYSTEM V3 (The "Save As" Update) ---

async function downloadNote() {
  const content = editor.innerHTML;
  const title = titleInput.value || "Untitled";

  const fileData = JSON.stringify({ title: title, content: content });

  // Feature Check: Does browser support "Save As"?
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: `${title}.pico`,
        types: [
          {
            description: "PicoNotes File",
            accept: { "application/json": [".pico"] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(fileData);
      await writable.close();
    } catch (err) {
      // User hit cancel, do nothing
      console.log("Save cancelled");
    }
  } else {
    // Fallback for older browsers (Auto-download to default folder)
    const blob = new Blob([fileData], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title}.pico`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

function uploadNote(input) {
  const file = input.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const data = JSON.parse(e.target.result);
      currentNoteId = Date.now();
      editor.innerHTML = data.content;
      titleInput.value = data.title;
      savedNotes.push({
        id: currentNoteId,
        title: data.title,
        content: data.content,
      });
      saveCurrentNote();
      renderNotesList();
    } catch (err) {
      alert("Error opening file.");
    }
  };
  reader.readAsText(file);
  input.value = "";
}

// Init
if (savedNotes.length > 0) {
  loadNote(savedNotes[0].id);
} else {
  document.getElementById("new-note-btn").click();
}
