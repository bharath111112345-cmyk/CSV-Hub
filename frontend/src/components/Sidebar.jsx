export default function Sidebar({ documents, activeId, onSelect, onUpload, onDelete, loading }) {
  return (
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">▦</span><span>csv<span className="brand-light">hub</span></span></div>
      <div className="side-label">WORKSPACE</div>
      <div className="workspace-title">Your CSV files <span>{documents.length}</span></div>
      <div className="file-list">
        {documents.map(doc => (
          <div key={doc.id} className={`file-nav ${activeId === doc.id ? "selected" : ""}`}>
            <button className="file-select" onClick={() => onSelect(doc.id)}>
              <span className="mini-csv">CSV</span>
              <span className="file-nav-name">{doc.name}</span>
            </button>
            <button className="file-delete" title={`Delete ${doc.name}`} onClick={() => onDelete(doc)}>×</button>
          </div>
        ))}
        {!documents.length && <p className="no-files">No files yet. Upload a CSV to begin.</p>}
      </div>
      <button className="sidebar-upload" onClick={onUpload} disabled={loading}>＋ Upload CSV</button>
      <div className="sidebar-note"><div className="note-icon">✦</div><strong>Your data, made simple.</strong><p>Upload, edit and export CSV files in one workspace.</p></div>
      <div className="sidebar-bottom"><span className="status-dot"></span> Local workspace</div>
    </aside>
  );
}
