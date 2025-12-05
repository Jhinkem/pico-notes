// 1. Text Formatting Logic
function format(command, value = null) {
    document.execCommand(command, false, value);
    document.getElementById('editor').focus(); // Keep focus on paper
}

// 2. Data Management (Auto-Save)
const editor = document.getElementById('editor');
const notesList = document.getElementById('notes-list');

// Load saved notes from LocalStorage
let savedNotes = JSON.parse(localStorage.getItem('picoNotesData')) || [];
let currentNoteId = null;

// Render Sidebar List
function renderNotesList() {
    notesList.innerHTML = '';
    savedNotes.forEach(note => {
        const div = document.createElement('div');
        div.className = `note-item ${note.id === currentNoteId ? 'active' : ''}`;
        
        // Use first line as title, or "Untitled"
        const title = note.content.replace(/<[^>]*>/g, '').split('\n')[0].substring(0, 20) || "Untitled Note";
        
        div.innerText = title;
        div.onclick = () => loadNote(note.id);
        
        // Double click to delete
        div.addEventListener('dblclick', () => deleteNote(note.id));
        
        notesList.appendChild(div);
    });
}

// Load a specific note
function loadNote(id) {
    const note = savedNotes.find(n => n.id === id);
    if (note) {
        currentNoteId = note.id;
        editor.innerHTML = note.content;
        renderNotesList();
    }
}

// Create New Note
document.getElementById('new-note-btn').addEventListener('click', () => {
    saveCurrentNote(); // Save old one before switching
    currentNoteId = Date.now();
    editor.innerHTML = ''; // Blank page
    savedNotes.push({ id: currentNoteId, content: '' });
    renderNotesList();
    editor.focus();
});

// Auto-Save on Typing
editor.addEventListener('input', () => {
    saveCurrentNote();
});

function saveCurrentNote() {
    if (!currentNoteId) return;
    
    const index = savedNotes.findIndex(n => n.id === currentNoteId);
    if (index !== -1) {
        savedNotes[index].content = editor.innerHTML;
        localStorage.setItem('picoNotesData', JSON.stringify(savedNotes));
        
        // Update title in sidebar dynamically
        renderNotesList(); 
    }
}

// Delete Note
function deleteNote(id) {
    if(confirm("Delete this note?")) {
        savedNotes = savedNotes.filter(n => n.id !== id);
        localStorage.setItem('picoNotesData', JSON.stringify(savedNotes));
        editor.innerHTML = '';
        currentNoteId = null;
        renderNotesList();
    }
}

// 3. File System (Save/Open from Disk)

// Save to .html file
function downloadNote() {
    const content = editor.innerHTML;
    const blob = new Blob([content], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `Note_${new Date().toISOString().slice(0,10)}.html`;
    a.click();
    URL.revokeObjectURL(url);
}

// Upload .html file
function uploadNote(input) {
    const file = input.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        // Create new note with file content
        currentNoteId = Date.now();
        const content = e.target.result;
        
        savedNotes.push({ id: currentNoteId, content: content });
        editor.innerHTML = content;
        
        saveCurrentNote();
        renderNotesList();
    };
    reader.readAsText(file);
}

// Initialize
if (savedNotes.length > 0) {
    loadNote(savedNotes[0].id);
} else {
    // Create first blank note if empty
    document.getElementById('new-note-btn').click();
}