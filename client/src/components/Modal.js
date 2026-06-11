import { useEffect, useRef, useState } from "react";
import "./Modal.css";

const Modal = ({ setModalOpen, contract }) => {
  const addressRef = useRef(null);
  const [accessList, setAccessList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [revoking, setRevoking] = useState(null);

  const sharing = async () => {
    const address = addressRef.current?.value?.trim();
    if (!address) return;
    setLoading(true);
    try {
      await contract.allow(address);
      setModalOpen(false);
    } catch (e) {
      alert("Failed to share access. Check the address and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (addr) => {
    setRevoking(addr);
    try {
      await contract.disallow(addr);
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

  useEffect(() => {
    const fetchAccessList = async () => {
      if (!contract) return;
      try {
        const list = await contract.shareAccess();
        setAccessList(list.map((item) => ({ user: item.user, access: item.access })));
      } catch (e) {
        console.error("Could not fetch access list", e);
      }
    };
    fetchAccessList();
  }, [contract]);

  const activeCount = accessList.filter((a) => a.access).length;

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}
    >
      <div className="modal-box">
        {/* Header */}
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-icon">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#63b3ed" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
            </div>
            <span className="modal-title">Manage Access</span>
          </div>
          <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
        </div>

        {/* Info banner */}
        <div className="modal-info-banner">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span>
            Access is <strong>all-or-nothing</strong> per wallet — granting access shares all your files.
            To share a single file's link, use the share button on each file card.
          </span>
        </div>

        {/* Grant section */}
        <div className="modal-section-label">Grant wallet access</div>
        <div className="modal-grant-row">
          <input
            ref={addressRef}
            type="text"
            className="modal-input"
            placeholder="0x... wallet address"
          />
          <button className="btn-confirm" onClick={sharing} disabled={loading}>
            {loading ? (
              <span className="modal-spinner" />
            ) : (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            )}
            {loading ? "Confirming…" : "Grant"}
          </button>
        </div>

        {/* Access list */}
        <div className="modal-divider" />
        <div className="modal-list-header">
          <span className="modal-section-label" style={{ marginBottom: 0 }}>
            People with access
          </span>
          {accessList.length > 0 && (
            <span className="modal-access-count">
              {activeCount} active
            </span>
          )}
        </div>

        <div className="modal-access-list">
          {accessList.length === 0 ? (
            <div className="modal-empty">No addresses have been granted access yet.</div>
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

        {/* Footer */}
        <div className="modal-footer">
          <button className="btn-cancel" onClick={() => setModalOpen(false)}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default Modal;