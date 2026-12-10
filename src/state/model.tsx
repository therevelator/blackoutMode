import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { MODEL_CATALOGUE, type ModelEntry } from '@/core/models';
import { deleteModel, downloadModel, isInstalled, type ModelProgress } from '@/services/model-download';
import { unload } from '@/services/llm';
import { readJson, writeJson } from '@/services/store';

type ModelState = {
  catalogue: ModelEntry[];
  installed: Record<string, boolean>;
  active: ModelEntry | null;
  setActive: (id: string) => void;
  downloading: { id: string; progress: ModelProgress } | null;
  download: (id: string) => Promise<void>;
  cancel: () => void;
  remove: (id: string) => Promise<void>;
};

const Ctx = createContext<ModelState | null>(null);

const scanInstalled = () => Object.fromEntries(MODEL_CATALOGUE.map((m) => [m.id, isInstalled(m)]));

export function ModelProvider({ children }: { children: ReactNode }) {
  const [installed, setInstalled] = useState<Record<string, boolean>>(scanInstalled);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<ModelState['downloading']>(null);
  const abort = useRef<AbortController | null>(null);

  const refresh = useCallback(() => setInstalled(scanInstalled()), []);

  useEffect(() => {
    readJson<string | null>('activeModel', null).then(setActiveId);
  }, []);

  const setActive = useCallback((id: string) => {
    setActiveId(id);
    writeJson('activeModel', id);
  }, []);

  const download = useCallback(
    async (id: string) => {
      const m = MODEL_CATALOGUE.find((x) => x.id === id)!;
      abort.current = new AbortController();
      setDownloading({ id, progress: { bytes: 0, total: 1 } });
      try {
        await downloadModel(m, (progress) => setDownloading({ id, progress }), abort.current.signal);
        refresh();
        setActive(id);
      } finally {
        setDownloading(null);
        abort.current = null;
      }
    },
    [refresh, setActive],
  );

  const remove = useCallback(
    async (id: string) => {
      await unload();
      deleteModel(MODEL_CATALOGUE.find((x) => x.id === id)!);
      refresh();
    },
    [refresh],
  );

  const value = useMemo<ModelState>(() => {
    const active =
      MODEL_CATALOGUE.find((m) => m.id === activeId && installed[m.id]) ??
      MODEL_CATALOGUE.find((m) => installed[m.id]) ??
      null;
    return {
      catalogue: MODEL_CATALOGUE,
      installed,
      active,
      setActive,
      downloading,
      download,
      cancel: () => abort.current?.abort(),
      remove,
    };
  }, [installed, activeId, setActive, downloading, download, remove]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useModel(): ModelState {
  const c = useContext(Ctx);
  if (!c) throw new Error('useModel must be used inside ModelProvider');
  return c;
}
