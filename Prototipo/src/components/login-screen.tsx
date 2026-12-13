import { useState } from "react";
import { ASSIGNEES } from "../data/initial-data";
import type { Assignee } from "../types/kanban";
import { BrandLogoIcon, MoonIcon, SunIcon } from "./icons";

interface LoginScreenProps {
  assignees: Assignee[];
  lastUserId: string;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onLogin: (userId: string) => void;
  onLoginSuperAdmin?: () => void;
}

const DEFAULT_PASSWORDS: Record<string, string> = {
  cleiton: "12345678",
  luana: "12345678",
};

export function LoginScreen({
  assignees,
  theme,
  onToggleTheme,
  onLogin,
}: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = username.trim().toLowerCase();
    const cleanedPass = password.trim();
    if (!cleaned || !cleanedPass) {
      setError("Informe usuário e senha para entrar.");
      return;
    }

    const pool = assignees.some(
      (a) => a.id === "cleiton" || a.id === "luana",
    )
      ? assignees
      : ASSIGNEES;

    const matched = pool.find((a) => {
      const n = a.name.toLowerCase();
      const gh = (a.githubUsername ?? "").toLowerCase();
      return (
        cleaned === n ||
        cleaned === gh ||
        cleaned === a.id.toLowerCase() ||
        cleaned === `${gh}@kroma.dev` ||
        cleaned === `${n}@kroma.app`
      );
    });

    if (!matched) {
      setError("Usuário ou senha inválidos.");
      return;
    }

    const expectedPass =
      DEFAULT_PASSWORDS[matched.id.toLowerCase()] ?? "12345678";
    if (cleanedPass !== expectedPass) {
      setError("Usuário ou senha inválidos.");
      return;
    }

    setError(null);
    onLogin(matched.id);
  }

  return (
    <div className="project-hub login-page">
      <header className="hub-topbar">
        <div className="sidebar-brand">
          <span className="brand-square">
            <BrandLogoIcon size={16} />
          </span>
          <span className="brand-name">KROMA</span>
        </div>

        <button
          type="button"
          className="hub-icon-pill"
          onClick={onToggleTheme}
          title={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
        >
          {theme === "dark" ? <SunIcon size={14} /> : <MoonIcon size={14} />}
          <span>{theme === "dark" ? "Tema claro" : "Tema escuro"}</span>
        </button>
      </header>

      <main className="login-stage">
        <div className="login-card">
          <div className="login-card-head">
            <span className="brand-square login-brand-lg">
              <BrandLogoIcon size={22} />
            </span>
            <h1>Entrar no KROMA</h1>
            <p>
              Controle de demandas de desenvolvimento integrado a branches e
              Pull Requests do GitHub.
            </p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <label className="drawer-field">
              <span>Usuário</span>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError(null);
                }}
                placeholder="Digite seu usuário"
                autoComplete="username"
                autoFocus
              />
            </label>

            <label className="drawer-field">
              <span>Senha</span>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </label>

            {error && (
              <div className="backup-status-msg backup-status-err" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="primary-btn full-width-btn">
              Entrar
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
