import { useEffect, useRef, useState } from "react";
import Sidebar from "./components/Sidebar";
import Editor from "./components/Editor";
import { getDocuments, uploadDocument, saveDocument, deleteDocument, downloadDocument } from "./api";

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [active, setActive] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("Loading your workspace…");
  const [createModal, setCreateModal] = useState(false);
  const [newCsvName, setNewCsvName] = useState("New CSV");
  const [newCsvHeaders, setNewCsvHeaders] = useState("Column 1,Column 2");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const fileInput = useRef(null);

  async function refresh(preferredId = null) {
    const list = await getDocuments();
    setDocuments(list);
    const id = preferredId ?? active?.id ?? list[0]?.id;
    const selected = list.find(item => item.id === id) ?? list[0] ?? null;
    setActive(selected);
    setDraft(selected ? { ...selected, headers: [...selected.headers], rows: selected.rows.map(row => [...row]) } : null);
  }

  useEffect(() => {
    getDocuments()
      .then(list => {
        setDocuments(list);
        const selected = list[0] ?? null;
        setActive(selected);
        setDraft(selected ? { ...selected, headers: [...selected.headers], rows: selected.rows.map(row => [...row]) } : null);
        setMessage(list.length ? "Workspace ready. Select a file to edit." : "Upload a CSV file to get started.");
      })
      .catch(error => setMessage(`${error.message}. Is the Django backend running?`))
      .finally(() => setLoading(false));
  }, []);

  async function handleUpload(file) {
    if (!file) return;
    setLoading(true);
    setMessage(`Uploading ${file.name}…`);
    try {
      const created = await uploadDocument(file);
      await refresh(created.id);
      setMessage(`${created.name} uploaded and saved.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function selectDocument(id) {
    const selected = documents.find(item => item.id === id);
    if (!selected) return;
    setActive(selected);
    setDraft({ ...selected, headers: [...selected.headers], rows: selected.rows.map(row => [...row]) });
    setMessage(`Opened ${selected.name}.`);
  }

  async function handleCreateCsv() {
    const filename = newCsvName.trim() || "New CSV";
    const headers = newCsvHeaders.split(",").map(value => value.trim()).filter(Boolean);
    if (!headers.length) {
      setMessage("Enter at least one column name.");
      return;
    }
    const csv = headers.map(value => `"${value.replaceAll('"', '""')}"`).join(",") + "\\n";
    const file = new File([csv], `${filename.replace(/\\.csv$/i, "")}.csv`, { type: "text/csv" });
    setCreateModal(false);
    await handleUpload(file);
    setNewCsvName("New CSV");
    setNewCsvHeaders("Column 1,Column 2");
  }

  async function handleSave() {
    if (!draft) return;
    setSaving(true);
    try {
      const saved = await saveDocument(draft.id, { headers: draft.headers, rows: draft.rows });
      setActive(saved);
      setDraft(saved);
      setDocuments(current => current.map(item => item.id === saved.id ? saved : item));
      setMessage("All changes saved successfully.");
    } catch (error) {
      setMessage(`Save failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(doc) {
    setConfirmDelete(doc);
  }

  async function confirmDeleteDocument() {
    const doc = confirmDelete;
    if (!doc) return;
    setConfirmDelete(null);
    try {
      await deleteDocument(doc.id);
      const remaining = documents.filter(item => item.id !== doc.id);
      setDocuments(remaining);
      const next = remaining[0] ?? null;
      setActive(next);
      setDraft(next);
      setMessage(`Deleted ${doc.name}.`);
    } catch (error) {
      setMessage(`Delete failed: ${error.message}`);
    }
  }

  async function handleDownload() {
    if (!active) return;
    try {
      // Export the current editor draft, after saving it so the download and database match.
      await handleSave();
      await downloadDocument(active.id, `${active.name}.csv`);
      setMessage("CSV download started.");
    } catch (error) {
      setMessage(`Download failed: ${error.message}`);
    }
  }

  return (
    <div className="app-shell">
      <Sidebar documents={documents} activeId={active?.id} onSelect={selectDocument}
        onUpload={() => fileInput.current?.click()} onDelete={handleDelete} loading={loading} />
      <input ref={fileInput} type="file" accept=".csv,text/csv" hidden
        onChange={event => handleUpload(event.target.files?.[0])} />
      <main className="main">
        <header className="topbar">
          <div><div className="eyebrow">WORKSPACE / EDITOR</div><h1>CSV Editor</h1></div>
          <div className="top-actions">
            <button className="button secondary" onClick={() => setCreateModal(true)} disabled={loading}>＋ New CSV</button>
            <button className="button secondary" onClick={() => fileInput.current?.click()} disabled={loading}>↑ Upload CSV</button>
            {active && <button className="button primary" onClick={handleSave} disabled={saving || loading}>{saving ? "Saving…" : "✓ Save changes"}</button>}
          </div>
        </header>

        <section className="welcome">
          <div><div className="welcome-kicker">YOUR DATA WORKSPACE</div><h2>Make your data work for you.</h2>
            <p>Upload, edit, organize and export your CSV files — all in one simple workspace.</p></div>
          <div className="welcome-art"><div className="art-sheet"><span>▦</span><i></i><i></i><i></i><i></i></div><div className="art-spark">✦</div></div>
        </section>

        {active && draft ? <>
          <section className="file-card">
            <div className="file-info"><div className="file-icon">CSV</div><div><strong>{active.name}</strong>
              <span>{active.original_filename} · {draft.headers.length} columns · {draft.rows.length} rows</span></div></div>
            <span className="file-pill"><span className="status-dot"></span> Saved document</span>
          </section>
          <Editor document={draft} onChange={setDraft} onSave={handleSave} onDownload={handleDownload} saving={saving} />
        </> : <section className="empty-state">
          <div className="empty-icon">▦</div><h2>{loading ? "Loading workspace…" : "Your workspace is empty"}</h2>
          <p>{loading ? "Connecting to your CSV Hub backend." : "Upload your first CSV file to start editing your data."}</p>
          {!loading && <button className="button primary" onClick={() => fileInput.current?.click()}>↑ Upload your first CSV</button>}
        </section>}

        {createModal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setCreateModal(false); }}>
          <div className="column-modal" role="dialog" aria-modal="true" aria-labelledby="create-csv-title">
            <div className="modal-heading"><div><span className="modal-eyebrow">NEW DOCUMENT</span><h3 id="create-csv-title">Create a new CSV</h3><p>Start with an empty CSV and define its columns.</p></div>
              <button className="modal-close" type="button" aria-label="Close" onClick={() => setCreateModal(false)}>×</button></div>
            <label className="modal-field-label" htmlFor="new-csv-name">File name</label>
            <input id="new-csv-name" className="modal-input" value={newCsvName} onChange={e => setNewCsvName(e.target.value)} placeholder="My CSV" />
            <label className="modal-field-label" htmlFor="new-csv-headers" style={{marginTop:16}}>Column names (comma separated)</label>
            <input id="new-csv-headers" className="modal-input" value={newCsvHeaders} onChange={e => setNewCsvHeaders(e.target.value)} placeholder="Name, Email, Phone" />
            <div className="modal-actions"><button className="button secondary" onClick={() => setCreateModal(false)}>Cancel</button>
              <button className="button primary" onClick={handleCreateCsv}>Create CSV</button></div>
          </div>
        </div>}
        {confirmDelete && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setConfirmDelete(null); }}>
          <div className="column-modal" role="dialog" aria-modal="true" aria-labelledby="delete-csv-title">
            <div className="modal-heading"><div><span className="modal-eyebrow">DELETE DOCUMENT</span><h3 id="delete-csv-title">Delete this CSV?</h3>
              <p>Permanently delete “{confirmDelete.name}”? This action cannot be undone.</p></div>
              <button className="modal-close" type="button" aria-label="Close" onClick={() => setConfirmDelete(null)}>×</button></div>
            <div className="modal-actions"><button className="button secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="button danger" onClick={confirmDeleteDocument}>Delete CSV</button></div>
          </div>
        </div>}
        <div className="message" role="status"><span className="status-dot"></span>{message}</div>
        <footer>CSV Hub <span>·</span> A simple workspace for your data.</footer>
      </main>
    </div>
  );
}
