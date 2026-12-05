import { clearQuizSession } from "@/lib/server/pv";

export async function openQuizPicker(
  navigate: (opts: { to: "/quiz"; search: { nuovo: true } }) => unknown,
) {
  await clearQuizSession();
  return navigate({ to: "/quiz", search: { nuovo: true } });
}
