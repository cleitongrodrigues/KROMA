import { useRef, useState } from "react";
import type { Assignee, ProjectInfo } from "../types/kanban";
import { PROJECT_GRADIENTS } from "../data/initial-data";
import {
  ArrowLeftIcon,
  BrandLogoIcon,
  GithubIcon,
  MoonIcon,
  SunIcon,
  TrashIcon,
} from "./icons";
import { UserAvatar } from "./user-avatar";

interface UserProfilePageProps {
  user: Assignee;
  projects: ProjectInfo[];
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onBack: () => void;
  onSave: (patch: Partial<Assignee>) => void;
}

const MAX_PHOTO_MB = 10;
const MAX_PHOTO_BYTES = MAX_PHOTO_MB * 1024 * 1024;

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function resizeImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Falha ao ler arquivo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(typeof reader.result === "string" ? reader.result : "");
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      if (typeof reader.result === "string") {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  });
}

export function UserProfilePage({
  user,
  projects,
  theme,
  onToggleTheme,
  onBack,
  onSave,
}: UserProfilePageProps) {
  const [name, setName] = useState(user.name);
  const [role, setRole] = useState(user.role);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(
    user.avatarUrl,
  );
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const isDirty =
    name.trim() !== user.name ||
    role.trim() !== user.role ||
    avatarUrl !== user.avatarUrl;

  const userProjects = user.isAdmin
    ? projects
    : projects.filter((p) => (user.projectIds ?? []).includes(p.id));

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Formato inválido. Selecione uma imagem PNG, JPG ou WebP.");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError(`A imagem deve ter no máximo ${MAX_PHOTO_MB} MB.`);
      return;
    }
    setPhotoError(null);
    try {
      const optimized = await resizeImageToDataUrl(file, 256);
      setAvatarUrl(optimized);
    } catch {
      setPhotoError("Não foi possível processar esta imagem.");
    }
    e.target.value = "";
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    onSave({
      name: trimmedName,
      initials: computeInitials(trimmedName),
      role: role.trim() || "Membro",
      avatarUrl,
    });
  }

  function handleLinkGithub() {
    const derived =
      (name.trim() || user.name)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "") || "devkroma";
    onSave({ githubUsername: derived });
  }

  function handleUnlinkGithub() {
    onSave({ githubUsername: undefined });
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <div className="selector-brand">
            <span className="brand-mark">
              <BrandLogoIcon size={18} />
            </span>
            <span className="brand-name">KROMA</span>
          </div>
          <button
            type="button"
            className="secondary-btn admin-back-btn"
            onClick={onBack}
          >
            <ArrowLeftIcon size={13} />
            <span>Voltar</span>
          </button>
        </div>

        <div className="admin-topbar-right">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={theme === "dark" ? "Tema claro" : "Tema escuro"}
            aria-label="Alternar tema"
          >
            {theme === "dark" ? <SunIcon size={15} /> : <MoonIcon size={15} />}
          </button>
        </div>
      </header>

      <main className="account-page-main">
        <div className="account-page-header">
          <h1>Perfil</h1>
          <p>Gerencie suas informações pessoais, foto e vínculo com o GitHub.</p>
        </div>

        {/* Section 1: Avatar */}
        <section className="panel-card account-section-card">
          <div className="account-avatar-row">
            <div className="account-avatar-left">
              <UserAvatar
                user={{
                  name: name || user.name,
                  initials: computeInitials(name || user.name),
                  avatarUrl,
                }}
                className="account-avatar-circle"
              />
              <div>
                <h2 className="account-section-title">Foto de perfil</h2>
                <p className="account-section-desc">
                  PNG, JPG ou WebP até {MAX_PHOTO_MB} MB. Otimizada
                  automaticamente para o quadro e comentários.
                </p>
              </div>
            </div>

            <div className="account-avatar-actions">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handlePhotoChange}
              />
              <button
                type="button"
                className="secondary-btn"
                onClick={() => fileRef.current?.click()}
              >
                {avatarUrl ? "Trocar foto" : "Enviar foto"}
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  className="icon-btn danger-icon-btn"
                  title="Remover foto"
                  onClick={() => setAvatarUrl(undefined)}
                >
                  <TrashIcon size={14} />
                </button>
              )}
            </div>
          </div>
          {photoError && (
            <div className="profile-photo-err-bar">{photoError}</div>
          )}
        </section>

        {/* Section 2: Personal Details */}
        <form
          className="panel-card account-section-card"
          onSubmit={handleSubmit}
        >
          <div className="account-section-head">
            <h2 className="account-section-title">Dados da conta</h2>
            <div className="account-status-badges">
              <span className="admin-role-pill">
                {user.isAdmin ? "Administrador" : "Membro"}
              </span>
              <span
                className={`collab-badge-btn${user.isRepoCollaborator ? " is-collab" : ""}`}
              >
                {user.isRepoCollaborator
                  ? "Colaborador GitHub"
                  : "Sem push direto"}
              </span>
            </div>
          </div>

          <div className="profile-form-grid">
            <label className="drawer-field">
              <span>Nome completo</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome"
              />
            </label>

            <label className="drawer-field">
              <span>Cargo / Função</span>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Ex: Senior Backend Engineer"
              />
            </label>
          </div>

          <div className="account-form-footer">
            <button type="button" className="secondary-btn" onClick={onBack}>
              Voltar
            </button>
            <button
              type="submit"
              className="primary-btn"
              disabled={!isDirty || !name.trim()}
            >
              Salvar alterações
            </button>
          </div>
        </form>

        {/* Section 3: GitHub OAuth Connection (Read-only) */}
        <section className="panel-card account-section-card">
          <div className="account-avatar-row">
            <div className="account-avatar-left">
              <span className="panel-icon-box">
                <GithubIcon size={18} />
              </span>
              <div>
                <h2 className="account-section-title">Conta do GitHub</h2>
                {user.githubUsername ? (
                  <p className="account-section-desc">
                    Conectado via OAuth como{" "}
                    <strong>@{user.githubUsername}</strong> · somente leitura.
                  </p>
                ) : (
                  <p className="account-section-desc">
                    Nenhuma conta vinculada. Vincule via GitHub para criar
                    branches e abrir Pull Requests pelo KROMA.
                  </p>
                )}
              </div>
            </div>

            <div className="account-avatar-actions">
              {user.githubUsername ? (
                <>
                  <span className="collab-badge-btn is-collab">Conectado</span>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={handleUnlinkGithub}
                  >
                    Desvincular
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="primary-btn"
                  onClick={handleLinkGithub}
                >
                  <GithubIcon size={14} />
                  <span>Vincular conta do GitHub</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Projects */}
        <section className="panel-card account-section-card">
          <div className="account-section-head">
            <div>
              <h2 className="account-section-title">
                Projetos vinculados ({userProjects.length})
              </h2>
              <p className="account-section-desc">
                {user.isAdmin
                  ? "Acesso total a todos os projetos da organização."
                  : "Projetos em que você participa atualmente."}
              </p>
            </div>
          </div>

          <div className="catalog-list">
            {userProjects.map((proj) => (
              <div key={proj.id} className="catalog-row">
                <div className="catalog-row-main">
                  <span
                    className="admin-proj-dot"
                    style={{
                      background:
                        proj.accentGradient ?? PROJECT_GRADIENTS[0].value,
                    }}
                  >
                    {proj.shortCode}
                  </span>
                  <div>
                    <strong>{proj.name}</strong>
                    <div className="admin-row-sub">
                      <GithubIcon size={11} /> {proj.repo}
                    </div>
                  </div>
                </div>
                <code className="catalog-code">{proj.prefix}</code>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
