import { useEffect, useState } from "react";
import { signOut } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { getAccess } from "@/lib/server/pv";

export function useAccess() {
  const { user, isPending } = useCurrentUserState();
  const [admin, setAdmin] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      setAdmin(false);
      setReady(true);
      return;
    }
    let live = true;
    getAccess()
      .then((a) => {
        if (!live) return;
        if (a.blocked) {
          void signOut();
          setAdmin(false);
        } else {
          setAdmin(Boolean(a.admin));
        }
        setReady(true);
      })
      .catch(() => {
        if (!live) return;
        setAdmin(false);
        setReady(true);
      });
    return () => {
      live = false;
    };
  }, [user?.id, isPending]);

  return { admin, ready };
}
