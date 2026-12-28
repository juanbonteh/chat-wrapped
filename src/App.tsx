import { useMemo, useState } from 'react';
import type { ParsedChat } from './types';
import { parseChatFile } from './lib/parser';
import { analyzeChat } from './lib/analyzer';
import { generateDemoChat } from './lib/demoData';
import { LandingView } from './components/LandingView';
import { StoryViewer } from './components/StoryViewer';
import { SummaryView } from './components/SummaryView';
import { ChatSettingsModal } from './components/ChatSettingsModal';
import { ExportVideoModal } from './components/ExportVideoModal';

type ViewMode = 'landing' | 'stories' | 'summary';

function pickDefaultYear(chat: ParsedChat): number | 'all' {
  // Si el año más reciente tiene al menos 25 mensajes (o >= 10% del chat), usarlo; si no, todo el historial
  const newest = chat.years[0];
  if (!newest) return 'all';
  if (chat.years.length === 1) return newest.year;
  if (newest.count >= 25 || newest.count >= chat.messages.length * 0.1) {
    return newest.year;
  }
  return 'all';
}

export function App() {
  const [view, setView] = useState<ViewMode>('landing');
  const [chat, setChat] = useState<ParsedChat | null>(null);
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

  const stats = useMemo(() => {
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

  const loadParsed = (parsed: ParsedChat) => {
    setChat(parsed);
    setSelectedYear(pickDefaultYear(parsed));
    setGroupNameOverride(parsed.groupName);
    setAliases({});
    setExcludedMembers([]);
    setError(null);
    setView('stories');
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
    setView('landing');
    setError(null);
    setProgress(0);
    setSettingsOpen(false);
    setVideoExportOpen(false);
  };

  if (view === 'landing' || !chat || !stats) {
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

  return (
    <>
      {view === 'stories' ? (
        <StoryViewer
          stats={stats}
          onOpenSummary={() => setView('summary')}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenVideoExport={() => setVideoExportOpen(true)}
          onResetFile={handleReset}
        />
      ) : (
        <SummaryView
          stats={stats}
          onReplayStories={() => setView('stories')}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenVideoExport={() => setVideoExportOpen(true)}
          onResetFile={handleReset}
        />
      )}

      {videoExportOpen && (
        <ExportVideoModal stats={stats} onClose={() => setVideoExportOpen(false)} />
      )}

      {settingsOpen && (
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
    setVideoExportOpen(false);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </>
  );
}

export default App;
