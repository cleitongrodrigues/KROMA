import type { Assignee } from "../types/kanban";

interface UserAvatarProps {
  user?: Pick<Assignee, "name" | "initials" | "avatarUrl">;
  className?: string;
  title?: string;
}

export function UserAvatar({
  user,
  className = "task-avatar",
  title,
}: UserAvatarProps) {
  const label = title ?? user?.name ?? "Sem responsável";
  if (user?.avatarUrl) {
    return (
      <span className={`${className} has-photo`} title={label}>
        <img src={user.avatarUrl} alt={user.name} className="avatar-photo-img" />
      </span>
    );
  }
  return (
    <span className={className} title={label}>
      {user?.initials ?? "??"}
    </span>
  );
}
