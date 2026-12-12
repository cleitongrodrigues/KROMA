import { createFileRoute } from "@tanstack/react-router";
import { KanbanBoard } from "@/components/kanban-board";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KROMA — Core Platform API" },
      {
        name: "description",
        content:
          "Organize o fluxo de trabalho da sua equipe em um quadro Kanban integrado ao GitHub.",
      },
      { property: "og:title", content: "KROMA — Core Platform API" },
      {
        property: "og:description",
        content:
          "Organize o fluxo de trabalho da sua equipe em um quadro Kanban integrado ao GitHub.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: KanbanBoard,
});
