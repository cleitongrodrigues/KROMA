import { useState } from "react";
import type { Assignee } from "../types/kanban";
import { BrandLogoIcon, GithubIcon, MoonIcon, SunIcon } from "./icons";

interface LoginScreenProps {
  assignees: Assignee[];
  lastUserId: string;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onLogin: (userId: string) => void;
  onLoginSuperAdmin?: () => void;
}

export function LoginScreen({
  assignees,
  lastUserId,
  theme,
  onToggleTheme,
  onLogin,
  onLoginSuperAdmin,
}: LoginScreenProps) {
  const [selectedUserId, setSelectedUserId] = useState(
    assignees.some((a) => a.id === lastUserId)
      ? lastUserId
      : (assignees[0]?.id ?? ""),
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleGithubLogin() {
    if (!selectedUserId) return;
    onLogin(selectedUserId);
  }

  function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUserId) return;
    onLogin(selectedUserId);
  }

  const activeAccount =
    assignees.find((a) => a.id === selectedUserId) ?? assignees[0];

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

          {/* Account selector for GitHub OAuth simulation */}
          <div className="login-account-section">
            <span className="auto-mini-label">
              Selecione a conta GitHub para entrar
            </span>
            <div className="login-accounts-grid">
              {assignees.map((member) => {
                const isSelected = member.id === selectedUserId;
                return (
                  <button
                    key={member.id}
                    type="button"
                    className={`login-account-card${
                      isSelected ? " is-selected" : ""
                    }`}
                    onClick={() => setSelectedUserId(member.id)}
                  >
                    <span className="task-avatar">{member.initials}</span>
                    <div className="login-account-info">
                      <span className="login-account-name">{member.name}</span>
                      <span className="login-account-sub">
                        {member.githubUsername
                          ? `@${member.githubUsername}`
                          : member.role}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            className="primary-btn login-github-btn"
            onClick={handleGithubLogin}
          >
            <GithubIcon size={16} />
            <span>
              Continuar com GitHub
              {activeAccount?.githubUsername
                ? ` (@${activeAccount.githubUsername})`
                : ""}
            </span>
          </button>

          <div className="login-divider">
            <span>ou entre com e-mail corporativo</span>
          </div>

          <form className="login-form" onSubmit={handleEmailSubmit}>
            <label className="drawer-field">
              <span>E-mail</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  activeAccount?.githubUsername
                    ? `${activeAccount.githubUsername}@kroma.dev`
                    : "voce@empresa.com"
                }
              />
            </label>

            <label className="drawer-field">
              <span>Senha</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </label>

            <button type="submit" className="secondary-btn full-width-btn">
              Entrar com e-mail
            </button>
          </form>

          {onLoginSuperAdmin && (
            <button
              type="button"
              className="saas-owner-login-btn"
              onClick={onLoginSuperAdmin}
            >
              Entrar como Dono do SaaS (Super Admin)
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
