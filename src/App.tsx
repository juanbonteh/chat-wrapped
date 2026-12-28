import { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { GroupWrappedStats, ParsedChat } from './types';
import { parseChatFile } from './lib/parser';
import { analyzeChat } from './lib/analyzer';
import { generateDemoChat } from './lib/demoData';
import { LandingView } from './components/LandingView';
import { StoryViewer } from './components/StoryViewer';
import { SummaryView } from './components/SummaryView';
import { ChatSettingsModal } from './components/ChatSettingsModal';
import { ExportVideoModal } from './components/ExportVideoModal';

type ViewMode = 'landing' | 'stories' | 'summary';

const SHARED_SNAPSHOTS: Record<string, string> = {
  caracas: '/data/caracas.json',
  'caracas-el-martes': '/data/caracas.json',
};

function getRequestedSnapshotSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const pathSlug = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (pathSlug && SHARED_SNAPSHOTS[pathSlug]) return pathSlug;
  const params = new URLSearchParams(window.location.search);
  const q = params.get('chat')?.trim().toLowerCase();
  if (q && SHARED_SNAPSHOTS[q]) return q;
  const hash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (hash && SHARED_SNAPSHOTS[hash]) return hash;
  return null;
}

function pickDefaultYear(chat: ParsedChat): number | 'all' {
  const newest = chat.years[0];
  if (!newest) return 'all';
  if (chat.years.length === 1) return newest.year;
  if (newest.count >= 25 || newest.count >= chat.messages.length * 0.1) {
    return newest.year;
  }
  return 'all';
}

export function App() {
  const initialSlug = useMemo(() => getRequestedSnapshotSlug(), []);
  const [view, setView] = useState<ViewMode>('landing');
  const [chat, setChat] = useState<ParsedChat | null>(null);
  const [snapshotStats, setSnapshotStats] = useState<GroupWrappedStats | null>(null);
  const [snapshotLoading, setSnapshotLoading] = useState<boolean>(Boolean(initialSlug));
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [groupNameOverride, setGroupNameOverride] = useState<string>('');
  const [aliases, setAliases] = useState<Record<string, string>>({});
  const [excludedMembers, setExcludedMembers] = useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [videoExportOpen, setVideoExportOpen] = useState(false);

  // Si la URL es /caracas (o similar), cargar automáticamente el Wrapped precalculado
  useEffect(() => {
    if (!initialSlug) return;
    let active = true;

    // Evitar indexación en buscadores para enlaces compartidos de grupos privados
    let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'noindex, nofollow';

    fetch(SHARED_SNAPSHOTS[initialSlug])
      .then((res) => {
        if (!res.ok) throw new Error('No se encontró este Wrapped compartido.');
        return res.json() as Promise<GroupWrappedStats>;
      })
      .then((data) => {
        if (!active) return;
        setSnapshotStats(data);
        setView('stories');
        document.title = `${data.groupName} — Wrapped ${data.periodLabel}`;
      })
      .catch(() => {
        if (!active) return;
        setError('No pudimos cargar el Wrapped compartido. Intenta recargar la página.');
      })
      .finally(() => {
        if (active) setSnapshotLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialSlug]);

  const computedStats = useMemo(() => {
    if (!chat) return null;
    try {
      return analyzeChat(chat, {
        year: selectedYear,
        groupNameOverride,
        aliases,
        excludedMembers,
      });
    } catch {
      return null;
    }
  }, [chat, selectedYear, groupNameOverride, aliases, excludedMembers]);

  const stats = computedStats ?? snapshotStats;
  const isSnapshot = !chat && Boolean(snapshotStats);

  const loadParsed = (parsed: ParsedChat) => {
    setSnapshotStats(null);
    setChat(parsed);
    setSelectedYear(pickDefaultYear(parsed));
    setGroupNameOverride(parsed.groupName);
    setAliases({});
    setExcludedMembers([]);
    setError(null);
    setView('stories');
    document.title = `${parsed.groupName} — Chat Wrapped`;
  };

  const handleFileSelected = async (file: File) => {
    setLoading(true);
    setError(null);
    setProgress(5);
    setProgressLabel('Preparando archivo…');
    try {
      const parsed = await parseChatFile(file, (pct, label) => {
        setProgress(pct);
        setProgressLabel(label);
      });
      loadParsed(parsed);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al leer este archivo. Verifica que sea un chat exportado de WhatsApp.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStartDemo = () => {
    setError(null);
    const demo = generateDemoChat();
    loadParsed(demo);
  };

  const handleReset = () => {
    setChat(null);
    setSnapshotStats(null);
    setView('landing');
    setError(null);
    setProgress(0);
    setSettingsOpen(false);
    setVideoExportOpen(false);
    document.title = 'Chat Wrapped — Tu grupo de WhatsApp, resumido';
    if (window.location.pathname !== '/' || window.location.search || window.location.hash) {
      window.history.pushState({}, '', '/');
    }
  };

  if (snapshotLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#07060b] text-white">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1ed760] text-[#07060b]">
          <Sparkles className="h-6 w-6 animate-spin" />
        </div>
        <p className="font-display text-lg font-extrabold">Cargando su Wrapped…</p>
      </div>
    );
  }

  if (view === 'landing' || !stats) {
    return (
      <LandingView
        onFileSelected={handleFileSelected}
        onStartDemo={handleStartDemo}
        loading={loading}
        progress={progress}
        progressLabel={progressLabel}
        error={error}
      />
    );
  }

  const shareUrl = isSnapshot ? window.location.href : undefined;

  return (
    <>
      {view === 'stories' ? (
        <StoryViewer
          stats={stats}
          onOpenSummary={() => setView('summary')}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenVideoExport={() => setVideoExportOpen(true)}
          onResetFile={handleReset}
          hideSettings={isSnapshot}
        />
      ) : (
        <SummaryView
          stats={stats}
          onReplayStories={() => setView('stories')}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenVideoExport={() => setVideoExportOpen(true)}
          onResetFile={handleReset}
          hideSettings={isSnapshot}
          shareUrl={shareUrl}
        />
      )}

      {videoExportOpen && (
        <ExportVideoModal stats={stats} onClose={() => setVideoExportOpen(false)} />
      )}

      {settingsOpen && chat && (
        <ChatSettingsModal
          chat={chat}
          selectedYear={selectedYear}
          groupName={groupNameOverride || chat.groupName}
          aliases={aliases}
          excludedMembers={excludedMembers}
          onApply={(next) => {
            setSelectedYear(next.year);
            setGroupNameOverride(next.groupName);
            setAliases(next.aliases);
            setExcludedMembers(next.excludedMembers);
            setSettingsOpen(false);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </>
  );
}

export default App;
