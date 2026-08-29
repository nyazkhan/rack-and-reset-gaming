import { useEffect, useState } from "react";
import { activeResources, loadRateRules, loadResources } from "@/lib/resources";
import type { RateRule, Resource } from "@/types";

export function useResources(): {
  resources: Resource[];
  rateRules: RateRule[];
  loading: boolean;
} {
  const [resources, setResources] = useState<Resource[]>([]);
  const [rateRules, setRateRules] = useState<RateRule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const [res, rules] = await Promise.all([loadResources(), loadRateRules()]);
      if (!alive) return;
      setResources(activeResources(res));
      setRateRules(rules);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  return { resources, rateRules, loading };
}
