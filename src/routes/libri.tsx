import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/libri")({
  component: () => <Outlet />,
});
