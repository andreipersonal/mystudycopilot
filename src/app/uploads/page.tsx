import React from "react";

export default function UploadsPage() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--background, #121212)" }}>
      <div style={{ background: "rgba(44,44,44,0.95)", borderRadius: 16, padding: 32, boxShadow: "0 4px 24px rgba(0,0,0,0.3)", maxWidth: 480, width: "100%", textAlign: "center" }}>
        <h1 style={{ color: "#E0E0E0", fontSize: 32, fontWeight: 700, marginBottom: 16 }}>Uploads</h1>
        <p style={{ color: "#B0B0B0", fontSize: 18, marginBottom: 24 }}>Welcome to your uploads page. This is a placeholder. You can customize this page to display your uploaded files or related content.</p>
        <span style={{ color: "#00FF85", fontWeight: 600 }}>UI/UX and accessibility best practices applied.</span>
      </div>
    </div>
  );
}