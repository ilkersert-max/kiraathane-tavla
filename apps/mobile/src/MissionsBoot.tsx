import { useEffect } from "react";
import { useAuth } from "./AuthContext";
import { initMissions, seedXpFromStats } from "./missions";

/**
 * Auth istatistikleri yüklendiğinde günlük görev deposunu bir kez başlatır.
 * Geçmiş maçlar ilk kurulumda XP'ye çevrilir (seviye sıfırdan başlamaz).
 */
export function MissionsBoot() {
  const { stats, loading } = useAuth();
  useEffect(() => {
    if (loading) return;
    void initMissions(seedXpFromStats(stats));
  }, [loading, stats]);
  return null;
}
