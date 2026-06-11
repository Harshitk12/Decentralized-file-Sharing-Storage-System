import Upload from "./artifacts/contracts/Upload.sol/Upload.json";
import { useState, useEffect } from "react";
import { ethers } from "ethers";
import FileUpload from "./components/FileUpload";
import Display from "./components/Display";
import Modal from "./components/Modal";
import "./App.css";

function App() {
  const [account, setAccount] = useState("");
  const [contract, setContract] = useState(null);
  const [provider, setProvider] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const provider = new ethers.providers.Web3Provider(window.ethereum);

    const loadProvider = async () => {
      if (provider) {
        const chainId = await window.ethereum.request({ method: "eth_chainId" });

        if (chainId !== "0xaa36a7") {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: "0xaa36a7" }],
          });
          window.location.reload();
          return;
        }

        window.ethereum.on("chainChanged", () => window.location.reload());
        window.ethereum.on("accountsChanged", () => window.location.reload());

        await provider.send("eth_requestAccounts", []);
        const signer = provider.getSigner();
        const address = await signer.getAddress();
        setAccount(address);

        let contractAddress = "0x7797c5D0C39BcF318C973fEB0FE599a69C8F0a9e";
        const contract = new ethers.Contract(contractAddress, Upload.abi, signer);
        setContract(contract);
        setProvider(provider);
      } else {
        console.error("Metamask is not installed");
      }
    };

    provider && loadProvider();
  }, []);

  const shortAddress = account
    ? `${account.slice(0, 6)}...${account.slice(-4)}`
    : "Not connected";

  return (
    <div className="app-shell">
      <div className="grid-bg" />

      {/* ─── HEADER ─── */}
      <header className="app-header">
        <div className="logo-block">
          <div className="logo-icon" />
          <span className="logo-text">
            GDrive<span>.3</span>
          </span>
        </div>

        <div className="header-right">
          <div className="account-badge">
            <span className={`account-dot ${account ? "" : "offline"}`} />
            <span>{shortAddress}</span>
          </div>

          <button className="btn-share" onClick={() => setModalOpen(true)}>
            <svg viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            Share Access
          </button>
        </div>
      </header>

      {/* ─── MAIN ─── */}
      <main className="app-main">
        <div className="hero">
          <div className="hero-eyebrow">
            <span>◈</span> Decentralized Storage — Sepolia Testnet
          </div>
          <h1 className="hero-title">Your Files on the Chain</h1>
          <p className="hero-sub">
            Upload files to IPFS, store references on-chain, and control access via smart contract.
          </p>
        </div>

        <FileUpload account={account} provider={provider} contract={contract} />
        <Display contract={contract} account={account} />
      </main>

      {/* ─── MODAL ─── */}
      {modalOpen && (
        <Modal setModalOpen={setModalOpen} contract={contract} />
      )}
    </div>
  );
}

export default App;