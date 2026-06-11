import { useState } from "react";
import axios from "axios";
import "./FileUpload.css";

const FileUpload = ({ contract, account, provider }) => {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const JWT_TOKEN = process.env.REACT_APP_PINATA_JWT;
      const resFile = await axios.post(
        "https://api.pinata.cloud/pinning/pinFileToIPFS",
        formData,
        {
          headers: {
            Authorization: `Bearer ${JWT_TOKEN}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const ImgHash = `https://gateway.pinata.cloud/ipfs/${resFile.data.IpfsHash}`;
      await contract.add(account, ImgHash);
      alert("File successfully uploaded to IPFS & recorded on-chain.");
      setFileName("");
      setFile(null);
    } catch (e) {
      console.error(e);
      alert("Upload failed. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const retrieveFile = (e) => {
    const data = e.target.files[0];
    if (!data) return;
    const reader = new window.FileReader();
    reader.readAsArrayBuffer(data);
    reader.onloadend = () => setFile(e.target.files[0]);
    setFileName(data.name);
    e.preventDefault();
  };

  return (
    <div className="glass-card">
      <div className="card-header">
        <div className="card-icon">
          <svg viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        <span className="card-title">Upload File</span>
      </div>

      <form onSubmit={handleSubmit}>
        <div
          className={`upload-zone ${dragging ? "dragging" : ""} ${file ? "has-file" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files[0];
            if (f) {
              const reader = new window.FileReader();
              reader.readAsArrayBuffer(f);
              reader.onloadend = () => setFile(f);
              setFileName(f.name);
            }
          }}
        >
          <input
            disabled={!account}
            type="file"
            id="file-upload"
            name="data"
            onChange={retrieveFile}
          />

          <div className="upload-icon">
            <svg viewBox="0 0 24 24" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              {file ? (
                <>
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </>
              ) : (
                <>
                  <polyline points="16 16 12 12 8 16" />
                  <line x1="12" y1="12" x2="12" y2="21" />
                  <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
                </>
              )}
            </svg>
          </div>

          {file ? (
            <>
              <div className="upload-label-text">File ready to upload</div>
              <div className="file-pill">{fileName}</div>
            </>
          ) : (
            <>
              <div className="upload-label-text">Drag & drop or click to browse</div>
              <div className="upload-sub">
                Supports images, documents & more — stored on{" "}
                <span>IPFS</span>
              </div>
            </>
          )}
        </div>

        {!account && (
          <p className="upload-disabled-note">Connect your wallet to upload files</p>
        )}

        <div className="upload-actions">
          <button
            type="submit"
            className={`btn-upload ${loading ? "loading" : ""}`}
            disabled={!file || loading}
          >
            {loading ? (
              <>
                <span className="spinner" />
                Uploading to IPFS...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                Upload to IPFS & Chain
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FileUpload;