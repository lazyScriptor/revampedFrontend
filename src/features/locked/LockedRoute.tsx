import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";

import { FeatureLocked, useFeature } from "@/features/plan/usePlan";
import { useAuthStore } from "@/stores/useAuthStore";
import { LOCKED_SCREENS, type LockedDef } from "./screens";

/** Once the shop has the real screen, the locked address leads to it. */
function GoThere({ screen }: { screen: LockedDef }) {
  const navigate = useNavigate();
  useEffect(() => {
    navigate({ to: screen.to as any, search: screen.search as any, replace: true });
  }, [navigate, screen]);
  return null;
}

export function LockedRoute({ id }: { id: string }) {
  const screen = LOCKED_SCREENS.find((s) => s.id === id);
  const known = useAuthStore((s) => s.user?.plan !== undefined);
  const has = useFeature(screen?.feature ?? "");
  if (!screen) return <FeatureLocked />;
  if (!known) return null;
  return has ? <GoThere screen={screen} /> : <FeatureLocked feature={screen.feature} />;
}
