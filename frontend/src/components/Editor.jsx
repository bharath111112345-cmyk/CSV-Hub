import { useMemo, useState } from "react";

export default function Editor({ document, onChange, onSave, onDownload, saving }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState({ column: -1, direction: "asc" });
  const [columnModal, setColumnModal] = useState({ open: false, mode: "add", index: -1, value: "" });
  const [deleteColumnIndex, setDeleteColumnIndex] = useState(null);
  const headers = document.headers;
  const rows = document.rows;

  const visibleRows = useMemo(() => {
    let result = rows.map((row, index) => ({ row, index })).filter(({ row }) =>
      row.some(value => String(value ?? "").toLowerCase().includes(search.toLowerCase()))
    );
    if (sort.column >= 0 && sort.column < headers.length) {
      result.sort((a, b) => {
        const left = String(a.row[sort.column] ?? "").trim();
        const right = String(b.row[sort.column] ?? "").trim();

        // Keep blank cells at the bottom in both sort directions.
        if (!left && !right) return a.index - b.index;
        if (!left) return 1;
        if (!right) return -1;

        const leftNumber = Number(left);
        const rightNumber = Number(right);
        const bothNumbers = left !== "" && right !== "" &&
          Number.isFinite(leftNumber) && Number.isFinite(rightNumber);
        const leftDate = Date.parse(left);
        const rightDate = Date.parse(right);
        const bothDates = !bothNumbers &&
          /^\d{4}-\d{2}-\d{2}/.test(left) && /^\d{4}-\d{2}-\d{2}/.test(right) &&
          Number.isFinite(leftDate) && Number.isFinite(rightDate);

        let comparison;
        if (bothNumbers) {
          comparison = leftNumber - rightNumber;
        } else if (bothDates) {
          comparison = leftDate - rightDate;
        } else {
          comparison = left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" });
        }
        if (comparison === 0) return a.index - b.index;
        return sort.direction === "asc" ? comparison : -comparison;
      });
    }
    return result;
  }, [rows, search, sort]);

  function updateCell(rowIndex, colIndex, value) {
    const next = rows.map((row, i) => i === rowIndex
      ? row.map((cell, j) => j === colIndex ? value : cell) : row);
    onChange({ ...document, rows: next });
  }

  function addRow() {
    onChange({ ...document, rows: [...rows, headers.map(() => "")] });
  }

  function deleteRow(rowIndex) {
    onChange({ ...document, rows: rows.filter((_, i) => i !== rowIndex) });
  }

  function openAddColumnModal() {
    setColumnModal({ open: true, mode: "add", index: -1, value: "" });
  }

  function openRenameColumnModal(index) {
    setColumnModal({ open: true, mode: "rename", index, value: headers[index] });
  }

  function closeColumnModal() {
    setColumnModal(current => ({ ...current, open: false }));
  }

  function saveColumnName() {
    const name = columnModal.value.trim();
    if (!name) return;
    if (columnModal.mode === "add") {
      onChange({ ...document, headers: [...headers, name], rows: rows.map(row => [...row, ""]) });
    } else {
      onChange({ ...document, headers: headers.map((header, i) => i === columnModal.index ? name : header) });
    }
    closeColumnModal();
  }

  function deleteColumn(index) {
    if (headers.length === 1) {
      setDeleteColumnIndex({ index, blocked: true });
      return;
    }
    setDeleteColumnIndex({ index, blocked: false });
  }

  function confirmDeleteColumn() {
    if (deleteColumnIndex?.blocked || deleteColumnIndex == null) {
      setDeleteColumnIndex(null);
      return;
    }
    const index = deleteColumnIndex.index;
    onChange({
      ...document,
      headers: headers.filter((_, i) => i !== index),
      rows: rows.map(row => row.filter((_, i) => i !== index))
    });
    setDeleteColumnIndex(null);
  }

  return (
    <section className="editor-card">
      <div className="editor-heading">
        <div><h3>Data preview</h3><p>Edit any cell directly. Changes are saved when you click Save changes.</p></div>
        <div className="editor-tools">
          <label className="search"><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search data…" /></label>
          <button className="button secondary small" onClick={openAddColumnModal}>＋ Column</button>
          <button className="button secondary small" onClick={addRow}>＋ Row</button>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr>
            <th className="row-number">#</th>
            {headers.map((header, i) => <th key={i}>
              <div className="column-head">
                <button
                  className={`sort-button${sort.column === i ? " sorted" : ""}`}
                  title={`Sort ${header || `Column ${i + 1}`} ${sort.column === i && sort.direction === "asc" ? "descending" : "ascending"}`}
                  aria-label={`Sort by ${header || `Column ${i + 1}`}`}
                  aria-sort={sort.column === i ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
                  onClick={() => setSort(current => ({
                    column: i,
                    direction: current.column === i && current.direction === "asc" ? "desc" : "asc"
                  }))}
                >{header || `Column ${i + 1}`} <span className="sort-indicator">{sort.column === i ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}</span></button>
                <span className="column-actions">
                  <button title="Rename column" onClick={() => openRenameColumnModal(i)}>✎</button>
                  <button title="Delete column" onClick={() => deleteColumn(i)}>×</button>
                </span>
              </div>
            </th>)}
            <th className="action-head">ACTION</th>
          </tr></thead>
          <tbody>
            {visibleRows.map(({ row, index }) => <tr key={index}>
              <td className="row-number">{index + 1}</td>
              {headers.map((_, col) => <td key={col}>
                <input aria-label={`Row ${index + 1}, ${headers[col]}`} value={row[col] ?? ""}
                  onChange={e => updateCell(index, col, e.target.value)} />
              </td>)}
              <td><button className="delete" title="Delete row" onClick={() => deleteRow(index)}>×</button></td>
            </tr>)}
            {!visibleRows.length && <tr><td colSpan={headers.length + 2} className="empty">No matching rows found.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="table-footer"><span>Showing {visibleRows.length} of {rows.length} rows</span><span>{sort.column >= 0 ? `Sorted by ${headers[sort.column]} (${sort.direction === "asc" ? "ascending" : "descending"})` : "Click a column name to sort · Click again to reverse"}</span></div>
      {columnModal.open && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) closeColumnModal(); }}>
          <div className="column-modal" role="dialog" aria-modal="true" aria-labelledby="column-modal-title">
            <div className="modal-heading">
              <div>
                <span className="modal-eyebrow">CSV STRUCTURE</span>
                <h3 id="column-modal-title">{columnModal.mode === "add" ? "Add a new column" : "Rename column"}</h3>
                <p>{columnModal.mode === "add" ? "Give your new column a clear name." : "Enter the updated name for this column."}</p>
              </div>
              <button className="modal-close" type="button" aria-label="Close" onClick={closeColumnModal}>×</button>
            </div>
            <label className="modal-field-label" htmlFor="column-name">Column name</label>
            <input
              id="column-name"
              className="modal-input"
              autoFocus
              value={columnModal.value}
              placeholder="e.g. Phone number"
              onChange={e => setColumnModal(current => ({ ...current, value: e.target.value }))}
              onKeyDown={e => { if (e.key === "Enter") saveColumnName(); if (e.key === "Escape") closeColumnModal(); }}
            />
            <div className="modal-actions">
              <button className="button secondary" type="button" onClick={closeColumnModal}>Cancel</button>
              <button className="button primary" type="button" onClick={saveColumnName} disabled={!columnModal.value.trim()}>
                {columnModal.mode === "add" ? "Add column" : "Save name"}
              </button>
            </div>
          </div>
        </div>
      )}
      {deleteColumnIndex && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setDeleteColumnIndex(null); }}>
        <div className="column-modal" role="dialog" aria-modal="true" aria-labelledby="delete-column-title">
          <div className="modal-heading"><div><span className="modal-eyebrow">CSV STRUCTURE</span>
            <h3 id="delete-column-title">{deleteColumnIndex.blocked ? "Cannot delete column" : "Delete this column?"}</h3>
            <p>{deleteColumnIndex.blocked ? "A CSV must have at least one column. Add another column before deleting this one." : `Delete “${headers[deleteColumnIndex.index]}” and all its values? This cannot be undone.`}</p>
          </div><button className="modal-close" type="button" aria-label="Close" onClick={() => setDeleteColumnIndex(null)}>×</button></div>
          <div className="modal-actions"><button className="button secondary" onClick={() => setDeleteColumnIndex(null)}>Close</button>
            {!deleteColumnIndex.blocked && <button className="button danger" onClick={confirmDeleteColumn}>Delete column</button>}</div>
        </div>
      </div>}
      <div className="editor-bottom">
        <span>{headers.length} columns · {rows.length} rows</span>
        <div className="bottom-actions">
          <button className="button secondary" onClick={onDownload}>↓ Download CSV</button>
          <button className="button primary" onClick={onSave} disabled={saving}>{saving ? "Saving…" : "✓ Save changes"}</button>
        </div>
      </div>
    </section>
  );
}
