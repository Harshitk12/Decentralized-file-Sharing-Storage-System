import { useState, useRef } from "react";
import { ethers } from "ethers";
import "./Display.css";

// ─── Icons ───────────────────────────────────────────────────────────────────

const CopyIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);

const ExternalIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
    <polyline points="15 3 21 3 21 9"/>
    <line x1="10" y1="14" x2="21" y2="3"/>
  </svg>
);

const ShareIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
  </svg>
);

const CheckIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const TrashIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6"/><path d="M14 11v6"/>
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
  </svg>
);

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────

const DeleteConfirmModal = ({ index, onConfirm, onCancel, loading }) => (
  <div className="popover-overlay" onClick={onCancel}>
    <div className="popover-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
      <div className="popover-header">
        <span className="popover-title">Delete File #{index + 1}?</span>
        <button className="popover-close" onClick={onCancel}>×</button>
      </div>
      <div className="popover-note" style={{ borderColor: "rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.06)" }}>
        <div className="popover-note-icon" style={{ color: "#ef4444" }}>!</div>
        <p>This will permanently remove the file reference from the blockchain. The IPFS content itself remains on the network.</p>
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
        <button className="btn-cancel" onClick={onCancel} disabled={loading}>Cancel</button>
        <button
          className="btn-revoke"
          onClick={onConfirm}
          disabled={loading}
          style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444", borderColor: "rgba(239,68,68,0.3)", padding: "6px 14px" }}
        >
          {loading ? "Deleting…" : "Yes, Delete"}
        </button>
      </div>
    </div>
  </div>
);

// ─── Per-file share popover (with per-URL access management) ─────────────────

const FileSharePopover = ({ url, index, onClose, contract, account, isOwner }) => {
  const [copied, setCopied] = useState(false);
  const [accessList, setAccessList] = useState(null);
  const [loadingList, setLoadingList] = useState(false);
  const [grantAddr, setGrantAddr] = useState("");
  const [granting, setGranting] = useState(false);
  const [revoking, setRevoking] = useState(null);
  const [tab, setTab] = useState("link"); // "link" | "access"

  const handleCopy = () => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => { setCopied(false); }, 1800);
    });
  };

  const loadAccessList = async () => {
    if (!contract || !isOwner) return;
    setLoadingList(true);
    try {
      const list = await contract.shareUrlAccess(url);
      setAccessList(list.map((item) => ({ user: item.user, access: item.access })));
    } catch (e) {
      console.error("Could not fetch per-URL access list", e);
    } finally {
      setLoadingList(false);
    }
  };

  const handleTabChange = (t) => {
    setTab(t);
    if (t === "access" && accessList === null) loadAccessList();
  };

  const handleGrant = async () => {
    const addr = grantAddr.trim();
    if (!addr) return;
    setGranting(true);
    try {
      await contract.allowUrl(url, addr);
      setGrantAddr("");
      await loadAccessList();
    } catch (e) {
      alert("Failed to grant access. Check the address.");
    } finally {
      setGranting(false);
    }
  };

  const handleRevoke = async (addr) => {
    setRevoking(addr);
    try {
      await contract.disallowUrl(url, addr);
      setAccessList((prev) =>
        prev.map((item) =>
          item.user === addr ? { ...item, access: false } : item
        )
      );
    } catch (e) {
      alert("Failed to revoke access.");
    } finally {
      setRevoking(null);
    }
  };

  const activeCount = (accessList || []).filter((a) => a.access).length;

  return (
    <div className="popover-overlay" onClick={onClose}>
      <div className="popover-box" onClick={(e) => e.stopPropagation()} style={{ minWidth: 360, maxWidth: 480 }}>
        <div className="popover-header">
          <span className="popover-title">Share File #{index + 1}</span>
          <button className="popover-close" onClick={onClose}>×</button>
        </div>

        {/* Tab bar */}
        {isOwner && (
          <div className="share-tabs">
            <button className={`share-tab ${tab === "link" ? "active" : ""}`} onClick={() => handleTabChange("link")}>
              Copy Link
            </button>
            <button className={`share-tab ${tab === "access" ? "active" : ""}`} onClick={() => handleTabChange("access")}>
              Manage Access
            </button>
          </div>
        )}

        {/* ── Link tab ── */}
        {tab === "link" && (
          <>
            <div className="popover-note">
              <div className="popover-note-icon">ℹ</div>
              <p>Anyone with this IPFS link can view the file directly — no wallet needed.</p>
            </div>
            <div className="popover-section-label">IPFS Link</div>
            <div className="popover-url-row">
              <span className="popover-url">{url}</span>
              <button className={`popover-copy-btn ${copied ? "done" : ""}`} onClick={handleCopy}>
                {copied ? <><CheckIcon /> Copied</> : <><CopyIcon /> Copy</>}
              </button>
            </div>
          </>
        )}

        {/* ── Access tab (owner only) ── */}
        {tab === "access" && isOwner && (
          <>
            <div className="popover-note">
              <div className="popover-note-icon">ℹ</div>
              <p>
                Grant specific wallets access to <strong>this file only</strong>.
                They'll see it when they browse your address with "Get Files".
              </p>
            </div>

            <div className="modal-section-label">Grant access to this file</div>
            <div className="modal-grant-row">
              <input
                type="text"
                className="modal-input"
                placeholder="0x... wallet address"
                value={grantAddr}
                onChange={(e) => setGrantAddr(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleGrant()}
              />
              <button className="btn-confirm" onClick={handleGrant} disabled={granting || !grantAddr.trim()}>
                {granting ? <span className="modal-spinner" /> : <CheckIcon />}
                {granting ? "Confirming…" : "Grant"}
              </button>
            </div>

            <div className="modal-divider" />
            <div className="modal-list-header">
              <span className="modal-section-label" style={{ marginBottom: 0 }}>People with access to this file</span>
              {accessList && accessList.length > 0 && (
                <span className="modal-access-count">{activeCount} active</span>
              )}
            </div>

            <div className="modal-access-list">
              {loadingList ? (
                <div className="modal-empty">Loading…</div>
              ) : !accessList || accessList.length === 0 ? (
                <div className="modal-empty">No one has been granted access to this file yet.</div>
              ) : (
                accessList.map((item, i) => (
                  <div key={i} className={`modal-access-item ${!item.access ? "revoked" : ""}`}>
                    <div className="access-dot" style={{ background: item.access ? "var(--success)" : "var(--text-muted)" }} />
                    <span className="access-addr">{item.user.slice(0, 8)}…{item.user.slice(-6)}</span>
                    <span className={`access-status-badge ${item.access ? "active" : "revoked-badge"}`}>
                      {item.access ? "Active" : "Revoked"}
                    </span>
                    {item.access && (
                      <button
                        className="btn-revoke"
                        onClick={() => handleRevoke(item.user)}
                        disabled={revoking === item.user}
                      >
                        {revoking === item.user ? "…" : "Revoke"}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </>
        )}

        <div className="popover-footer">
          <button className="btn-cancel" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};

// ─── Single file card (grid view) ─────────────────────────────────────────────

const FileCard = ({ url, index, onShareFile, onDeleteFile, isOwner }) => {
  const [copied, setCopied] = useState(false);

  const imageUrl = url.replace(
    "https://gateway.pinata.cloud/ipfs/",
    "https://ipfs.io/ipfs/"
  );

  const handleCopy = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="file-card">
      <div className="file-index">#{index + 1}</div>
      <a href={url} target="_blank" rel="noreferrer" className="file-img-link">
        <img src={imageUrl} alt={`File ${index + 1}`} loading="lazy" />
        <div className="file-img-overlay" />
      </a>
      <div className="file-actions">
        <a href={url} target="_blank" rel="noreferrer" className="file-action-btn" title="Open file" onClick={(e) => e.stopPropagation()}>
          <ExternalIcon />
        </a>
        <button className={`file-action-btn ${copied ? "copied" : ""}`} title={copied ? "Copied!" : "Copy IPFS link"} onClick={handleCopy}>
          {copied ? <CheckIcon /> : <CopyIcon />}
        </button>
        <button className="file-action-btn share-trigger" title="Share / manage access" onClick={(e) => { e.stopPropagation(); onShareFile(url, index); }}>
          <ShareIcon />
        </button>
        {isOwner && (
          <button className="file-action-btn delete-trigger" title="Delete file" onClick={(e) => { e.stopPropagation(); onDeleteFile(index); }}>
            <TrashIcon />
          </button>
        )}
      </div>
    </div>
  );
};

// ─── Main Display component ───────────────────────────────────────────────────

const Display = ({ contract, account }) => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [shareTarget, setShareTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // index
  const [deleting, setDeleting] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const [viewingAddress, setViewingAddress] = useState(""); // address whose files are displayed
  const addressRef = useRef(null);

  const getdata = async () => {
  if (!contract) return;

  setLoading(true);

  const otherAddress = addressRef.current?.value?.trim();

  try {
    let targetAddress;

    if (otherAddress) {
      // ✅ Validate address
      if (!ethers.utils.isAddress(otherAddress)) {
        alert("Invalid Ethereum address");
        setLoading(false);
        return;
      }
      targetAddress = otherAddress;
    } else {
      targetAddress = account;
    }

    setViewingAddress(targetAddress);

    const dataArray = await contract.display(targetAddress);

    if (dataArray.length === 0) {
      alert("No files found for this address.");
      setFiles([]);
    } else {
      setFiles(dataArray);
    }
  } catch (e) {
    console.error(e);
    alert("You don't have access to this address.");
  }

  setLoading(false);
};

  const handleDeleteFile = async (index) => {
    if (!contract) return;
    setDeleting(true);
    try {
      await contract.deleteFile(index);
      // Update local state: remove the deleted file
      setFiles((prev) => {
        const updated = [...prev];
        // Mimic the swap-and-pop: move last element to `index`
        if (index < updated.length - 1) {
          updated[index] = updated[updated.length - 1];
        }
        updated.pop();
        return updated;
      });
      setDeleteTarget(null);
    } catch (e) {
      alert("Failed to delete file. Check console for details.");
      console.error(e);
    } finally {
      setDeleting(false);
    }
  };

  // Is the current viewer the file owner?
  const isOwner =
    !viewingAddress ||
    viewingAddress.toLowerCase() === account?.toLowerCase();

  return (
    <>
      <div className="glass-card">
        <div className="card-header">
          <div className="card-icon">
            <svg viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
            </svg>
          </div>
          <span className="card-title">Browse Files</span>

          {files.length > 0 && (
            <>
              <span className="file-count-badge">{files.length} file{files.length !== 1 ? "s" : ""}</span>
              <div className="view-toggle">
                <button className={`toggle-btn ${viewMode === "grid" ? "active" : ""}`} onClick={() => setViewMode("grid")} title="Grid view">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                    <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
                  </svg>
                </button>
                <button className={`toggle-btn ${viewMode === "list" ? "active" : ""}`} onClick={() => setViewMode("list")} title="List view">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/>
                    <line x1="8" y1="18" x2="21" y2="18"/>
                    <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/>
                    <line x1="3" y1="18" x2="3.01" y2="18"/>
                  </svg>
                </button>
              </div>
            </>
          )}
        </div>

        <div className="display-input-row">
          <input
            ref={addressRef}
            type="text"
            placeholder="0x... wallet address (blank = your files)"
            className="address-input"
          />
          <button className="btn-get" onClick={getdata} disabled={!contract || loading}>
            {loading ? <span className="btn-spinner" /> : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            )}
            Get Files
          </button>
        </div>
        <p className="display-hint">Leave blank for your own files, or enter any address you have access to.</p>

        {files.length > 0 ? (
          viewMode === "grid" ? (
            <div className="file-grid">
              {files.map((url, i) => (
                <FileCard
                  key={i}
                  url={url}
                  index={i}
                  isOwner={isOwner}
                  onShareFile={(u, idx) => setShareTarget({ url: u, index: idx })}
                  onDeleteFile={(idx) => setDeleteTarget(idx)}
                />
              ))}
            </div>
          ) : (
            <div className="file-list">
              {files.map((url, i) => {
                const hash = url.split("/ipfs/")[1] || url.split("/").pop();
                const shortHash = hash ? `${hash.slice(0, 10)}...${hash.slice(-6)}` : `File ${i + 1}`;
                const imageUrl = url.replace("https://gateway.pinata.cloud/ipfs/", "https://ipfs.io/ipfs/");
                return (
                  <div className="file-list-item" key={i}>
                    <div className="list-index">#{i + 1}</div>
                    <div className="list-thumb">
                      <img src={imageUrl} alt="" loading="lazy" />
                    </div>
                    <div className="list-info">
                      <span className="list-name">Qm{shortHash}</span>
                      <span className="list-url">{url.slice(0, 52)}…</span>
                    </div>
                    <div className="list-actions">
                      <a href={url} target="_blank" rel="noreferrer" className="list-action-btn" title="Open"><ExternalIcon /></a>
                      <button className="list-action-btn" title="Copy link" onClick={() => navigator.clipboard.writeText(url)}><CopyIcon /></button>
                      <button className="list-action-btn share-trigger" title="Share / manage access" onClick={() => setShareTarget({ url, index: i })}><ShareIcon /></button>
                      {isOwner && (
                        <button className="list-action-btn delete-trigger" title="Delete file" onClick={() => setDeleteTarget(i)}>
                          <TrashIcon />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
            </div>
            <p>No files loaded — hit "Get Files" to fetch from chain</p>
          </div>
        )}
      </div>

      {/* Per-file share / access popover */}
      {shareTarget && (
        <FileSharePopover
          url={shareTarget.url}
          index={shareTarget.index}
          onClose={() => setShareTarget(null)}
          contract={contract}
          account={account}
          isOwner={isOwner}
        />
      )}

      {/* Delete confirmation modal */}
      {deleteTarget !== null && (
        <DeleteConfirmModal
          index={deleteTarget}
          loading={deleting}
          onConfirm={() => handleDeleteFile(deleteTarget)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </>
  );
};

export default Display;