import { useEffect, useRef, useState } from "react";
import type { Assignee } from "../types/kanban";
import { CloseIcon, EditIcon, GithubIcon, TrashIcon } from "./icons";
import { UserAvatar } from "./user-avatar";

interface UserProfileModalProps {
  user: Assignee;
  onClose: () => void;
  onSave: (patch: Partial<Assignee>) => void;
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserProfileModal({
  user,
  onClose,
  onSave,
}: UserProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [role, setRole] = useState(user.role);
  const [githubUsername, setGithubUsername] = useState(
    user.githubUsername ?? "",
  );
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(
    user.avatarUrl,
  );
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const normalizedGithub = githubUsername.trim().replace(/^@/, "");
  const isDirty =
    name.trim() !== user.name ||
    role.trim() !== user.role ||
    (normalizedGithub || undefined) !== user.githubUsername ||
    avatarUrl !== user.avatarUrl;

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Formato inválido. Use PNG, JPG ou WebP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoError("A imagem deve ter no máximo 2 MB.");
      return;
    }
    setPhotoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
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
      githubUsername: normalizedGithub || undefined,
      avatarUrl,
    });
    onClose();
  }

  return (
    <div className="overlay-backdrop overlay-center" onClick={onClose}>
      <div
        className="modal-card profile-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Meu Perfil"
      >
        {/* Subtle Cover Banner */}
        <div className="profile-cover-banner">
          <button
            type="button"
            className="icon-btn profile-close-btn"
            onClick={onClose}
            aria-label="Fechar"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {/* Hero Identity Strip overlapping the cover */}
        <div className="profile-hero-strip">
          <div className="profile-avatar-uploader">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handlePhotoChange}
            />
            <button
              type="button"
              className="profile-avatar-trigger"
              onClick={() => fileRef.current?.click()}
              title="Clique para alterar a foto de perfil"
            >
              <UserAvatar
                user={{
                  name: name || user.name,
                  initials: computeInitials(name || user.name),
                  avatarUrl,
                }}
                className="profile-avatar-hero"
              />
              <span className="profile-avatar-overlay">
                <EditIcon size={14} />
                <span>Foto</span>
              </span>
            </button>
          </div>

          <div className="profile-hero-meta">
            <div className="profile-hero-name-row">
              <h2>{name.trim() || user.name}</h2>
              <span className="admin-role-pill">
                {user.isAdmin ? "Administrador" : "Membro"}
              </span>
            </div>
            <p className="profile-hero-sub">
              <span>{role.trim() || "Sem cargo definido"}</span>
              {normalizedGithub && (
                <>
                  <span>·</span>
                  <span className="profile-hero-gh">
                    <GithubIcon size={12} />@{normalizedGithub}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="profile-hero-photo-controls">
            <button
              type="button"
              className="secondary-btn credential-btn"
              onClick={() => fileRef.current?.click()}
            >
              {avatarUrl ? "Alterar foto" : "Enviar foto"}
            </button>
            {avatarUrl && (
              <button
                type="button"
                className="icon-btn danger-icon-btn"
                title="Remover foto e usar iniciais"
                onClick={() => setAvatarUrl(undefined)}
              >
                <TrashIcon size={13} />
              </button>
            )}
          </div>
        </div>

        {photoError && <div className="profile-photo-err-bar">{photoError}</div>}

        <form className="profile-form-body" onSubmit={handleSubmit}>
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

          <div className="profile-form-grid">
            <label className="drawer-field">
              <span>Usuário do GitHub</span>
              <div className="profile-prefix-input">
                <span className="profile-input-prefix">@</span>
                <input
                  type="text"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  placeholder="seu-usuario"
                />
              </div>
            </label>

            <div className="drawer-field">
              <span>Acesso ao repositório</span>
              <div className="profile-readonly-status">
                <span
                  className={`collab-badge-btn${user.isRepoCollaborator ? " is-collab" : ""}`}
                >
                  {user.isRepoCollaborator
                    ? "Colaborador com push"
                    : "Sem push direto"}
                </span>
              </div>
            </div>
          </div>

          <div className="profile-modal-footer">
            <span className="profile-footer-hint">
              PNG, JPG ou WebP até 2 MB · visível em cards e comentários.
            </span>
            <div className="profile-footer-actions">
              <button type="button" className="secondary-btn" onClick={onClose}>
                Cancelar
              </button>
              <button
                type="submit"
                className="primary-btn"
                disabled={!isDirty || !name.trim()}
              >
                Salvar alterações
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
