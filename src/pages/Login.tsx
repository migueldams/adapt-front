import { useState } from "react";
import { useAuth } from "../lib/auth";
import { Icon } from "../components/icons";

export function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setErr(""); setBusy(true);
    try { await login(email, password); }
    catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="auth-bg">
      <div style={{ width: "100%", maxWidth: 400 }}>
        <div className="flex" style={{ justifyContent: "center", marginBottom: 26, gap: 12 }}>
          <div className="brand-mark" style={{ width: 46, height: 46, fontSize: 24 }}>A</div>
          <div>
            <div style={{ fontFamily: "var(--display)", fontWeight: 700, color: "#fff", fontSize: 24, letterSpacing: "-.01em" }}>ADAPT-EDT</div>
            <div style={{ color: "rgba(255,255,255,.5)", fontSize: 11, letterSpacing: ".14em", marginTop: 2, textTransform: "uppercase" }}>Emplois du temps</div>
          </div>
        </div>
        <div className="card" style={{ padding: 28 }}>
          <h2 style={{ fontSize: 20, marginBottom: 4 }}>Bienvenue</h2>
          <p className="hint" style={{ marginTop: 0, marginBottom: 22 }}>Connectez-vous pour accéder à votre espace.</p>
          <div className="field" style={{ marginBottom: 14 }}>
            <label>Email</label>
            <input className="input" type="email" value={email} autoFocus
              onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} placeholder="vous@ecole.cm" />
          </div>
          <div className="field" style={{ marginBottom: 20 }}>
            <label>Mot de passe</label>
            <input className="input" type="password" value={password}
              onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} placeholder="••••••••" />
          </div>
          {err && <div className="unplaced-item" style={{ marginBottom: 14 }}><div className="r">{err}</div></div>}
          <button className="btn accent" onClick={submit} disabled={busy} style={{ width: "100%", justifyContent: "center" }}>
            {busy ? <span className="spinner" /> : <Icon.check />} Se connecter
          </button>
        </div>
        <p style={{ color: "rgba(255,255,255,.45)", fontSize: 11.5, textAlign: "center", marginTop: 18, lineHeight: 1.7, fontFamily: "var(--mono)" }}>
          Démo après seed :<br />
          admin@ecole.cm · charge@ecole.cm · abena@ecole.cm<br />
          admin123 · charge123 · prof123
        </p>
      </div>
    </div>
  );
}
