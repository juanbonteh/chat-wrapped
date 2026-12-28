import { useState } from 'react';
import { X, Eye, EyeOff, RotateCcw, Calendar, Users } from 'lucide-react';
import type { ParsedChat } from '../types';
import { fmtNum } from '../lib/format';

interface ChatSettingsModalProps {
  chat: ParsedChat;
  selectedYear: number | 'all';
  groupName: string;
  aliases: Record<string, string>;
  excludedMembers: string[];
  onApply: (next: {
    year: number | 'all';
    groupName: string;
    aliases: Record<string, string>;
    excludedMembers: string[];
  }) => void;
  onClose: () => void;
}

export function ChatSettingsModal({
  chat,
  selectedYear,
  groupName,
  aliases,
  excludedMembers,
  onApply,
  onClose,
}: ChatSettingsModalProps) {
  const [year, setYear] = useState<number | 'all'>(selectedYear);
  const [name, setName] = useState(groupName);
  const [localAliases, setLocalAliases] = useState<Record<string, string>>({ ...aliases });
  const [localExcluded, setLocalExcluded] = useState<Set<string>>(new Set(excludedMembers));

  // Contar mensajes por participante para mostrar ordenados
  const counts = new Map<string, number>();
  for (const m of chat.messages) {
    if (year !== 'all' && m.year !== year) continue;
    counts.set(m.sender, (counts.get(m.sender) ?? 0) + 1);
  }
  const sortedParticipants = [...chat.participants].sort(
    (a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0)
  );

  const toggleExclude = (p: string) => {
    setLocalExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(p)) {
        next.delete(p);
      } else if (sortedParticipants.length - next.size > 1) {
        next.add(p);
      }
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[#12101c] shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-extrabold">Ajustar chat</h2>
            <p className="text-xs text-white/60">Cambia el año, renombra números o oculta bots</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Nombre del grupo */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/60">
              Nombre del grupo
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nuestro grupo"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-[#1ed760]"
            />
          </div>

          {/* Año */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/60">
              <Calendar className="h-3.5 w-3.5" />
              Periodo
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setYear('all')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  year === 'all'
                    ? 'bg-[#1ed760] text-[#08070d]'
                    : 'border border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                }`}
              >
                Todo ({fmtNum(chat.messages.length)})
              </button>
              {chat.years.map((y) => (
                <button
                  key={y.year}
                  type="button"
                  onClick={() => setYear(y.year)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    year === y.year
                      ? 'bg-[#1ed760] text-[#08070d]'
                      : 'border border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                  }`}
                >
                  {y.year} ({fmtNum(y.count)})
                </button>
              ))}
            </div>
          </div>

          {/* Participantes */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/60">
                <Users className="h-3.5 w-3.5" />
                Participantes ({sortedParticipants.length})
              </span>
              {(Object.keys(localAliases).length > 0 || localExcluded.size > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalAliases({});
                    setLocalExcluded(new Set());
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/60 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" /> Resetear
                </button>
              )}
            </div>

            <div className="space-y-2">
              {sortedParticipants.map((p) => {
                const isExcluded = localExcluded.has(p);
                const msgCount = counts.get(p) ?? 0;
                return (
                  <div
                    key={p}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition ${
                      isExcluded
                        ? 'border-white/5 bg-white/[0.02] opacity-50'
                        : 'border-white/10 bg-white/[0.05]'
                    }`}
                  >
                    <input
                      type="text"
                      value={localAliases[p] ?? ''}
                      onChange={(e) =>
                        setLocalAliases((prev) => ({ ...prev, [p]: e.target.value }))
                      }
                      placeholder={p}
                      disabled={isExcluded}
                      className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-white placeholder:text-white/75 outline-none"
                    />
                    <span className="shrink-0 font-mono-data text-[11px] text-white/50">
                      {fmtNum(msgCount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleExclude(p)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/80 hover:bg-white/20"
                      title={isExcluded ? 'Incluir' : 'Ocultar'}
                    >
                      {isExcluded ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 py-2 text-xs font-bold text-white/70 hover:text-white"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() =>
              onApply({
                year,
                groupName: name.trim() || chat.groupName,
                aliases: localAliases,
                excludedMembers: Array.from(localExcluded),
              })
            }
            className="rounded-full bg-[#1ed760] px-5 py-2 text-xs font-extrabold text-[#08070d] hover:brightness-110"
          >
            Aplicar cambios
          </button>
        </div>
      </div>
    </div>
  );
}
