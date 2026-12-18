import React, { useState, useEffect, useRef } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { Search, User, FolderKanban, Building2, Lightbulb, ArrowRight, X } from 'lucide-react';

export const GlobalSearchModal: React.FC = () => {
  const {
    people,
    projects,
    organizations,
    opportunities,
    modalState,
    closeModal,
    setActiveTab,
    setSelectedPersonId,
    setSelectedProjectId,
  } = useNetwork();

  const isOpen = modalState.type === 'GLOBAL_SEARCH';
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Global keyboard shortcut Cmd+K or / to open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) closeModal();
        else modalState.type !== 'GLOBAL_SEARCH';
      }
      if (e.key === 'Escape' && isOpen) {
        closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();

  const matchingPeople = q
    ? people.filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.company.toLowerCase().includes(q) ||
          p.profession.toLowerCase().includes(q) ||
          p.industry.toLowerCase().includes(q) ||
          p.skills.some((s) => s.toLowerCase().includes(q)) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      )
    : people.slice(0, 4);

  const matchingProjects = q
    ? projects.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.industry.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.requiredSkills.some((s) => s.toLowerCase().includes(q))
      )
    : projects.slice(0, 3);

  const matchingOrgs = q
    ? organizations.filter(
        (o) =>
          o.name.toLowerCase().includes(q) ||
          o.industry.toLowerCase().includes(q) ||
          o.tags.some((t) => t.toLowerCase().includes(q))
      )
    : organizations.slice(0, 2);

  const matchingOpps = q
    ? opportunities.filter(
        (o) =>
          o.name.toLowerCase().includes(q) ||
          o.description.toLowerCase().includes(q) ||
          o.industry.toLowerCase().includes(q)
      )
    : opportunities.slice(0, 2);

  const handleSelectPerson = (id: string) => {
    setSelectedPersonId(id);
    setActiveTab('people');
    closeModal();
  };

  const handleSelectProject = (id: string) => {
    setSelectedProjectId(id);
    setActiveTab('projects');
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-[#E6E5DF] dark:border-[#2A352E]">
          <Search className="w-5 h-5 text-[#737B75] mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, skills (e.g. Python), projects, organizations, tags..."
            className="w-full bg-transparent text-sm text-[#202723] dark:text-[#F1F2EC] placeholder-[#737B75] focus:outline-none"
          />
          <button
            onClick={closeModal}
            className="text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results Area */}
        <div className="overflow-y-auto p-3 space-y-4 text-sm divide-y divide-[#E6E5DF]/60 dark:divide-[#2A352E]">
          {/* People Results */}
          {matchingPeople.length > 0 && (
            <div className="pt-2 first:pt-0">
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
                People ({matchingPeople.length})
              </div>
              <div className="space-y-1">
                {matchingPeople.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSelectPerson(p.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F6F5F1] dark:hover:bg-[#222A25] transition-colors text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#E6EEE7] dark:bg-[#2A352E] flex items-center justify-center overflow-hidden shrink-0 font-medium text-xs text-[#244B3B] dark:text-[#A9D1B4]">
                        {p.photo ? (
                          <img src={p.photo} alt={p.fullName} className="w-full h-full object-cover" />
                        ) : (
                          p.fullName.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[#202723] dark:text-[#F1F2EC] truncate">
                          {p.fullName}
                        </div>
                        <div className="text-xs text-[#737B75] dark:text-[#9DA6A0] truncate">
                          {p.profession} · {p.company}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs tabular-nums text-[#737B75]">
                        {p.relationshipScore}/10
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#737B75] group-hover:text-[#244B3B] dark:group-hover:text-[#A9D1B4]" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Projects Results */}
          {matchingProjects.length > 0 && (
            <div className="pt-3">
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
                Projects ({matchingProjects.length})
              </div>
              <div className="space-y-1">
                {matchingProjects.map((proj) => (
                  <button
                    key={proj.id}
                    onClick={() => handleSelectProject(proj.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F6F5F1] dark:hover:bg-[#222A25] transition-colors text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#E6EEE7] dark:bg-[#2A352E] flex items-center justify-center shrink-0">
                        <FolderKanban className="w-4 h-4 text-[#244B3B] dark:text-[#A9D1B4]" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[#202723] dark:text-[#F1F2EC] truncate">
                          {proj.name}
                        </div>
                        <div className="text-xs text-[#737B75] dark:text-[#9DA6A0] truncate">
                          {proj.industry} · {proj.status}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#737B75] group-hover:text-[#244B3B] dark:group-hover:text-[#A9D1B4]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Organizations Results */}
          {matchingOrgs.length > 0 && (
            <div className="pt-3">
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
                Organizations ({matchingOrgs.length})
              </div>
              <div className="space-y-1">
                {matchingOrgs.map((org) => (
                  <div
                    key={org.id}
                    onClick={() => {
                      setActiveTab('organizations');
                      closeModal();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F6F5F1] dark:hover:bg-[#222A25] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#F1EBDD] dark:bg-[#2A352E] flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4 text-[#527563] dark:text-[#E6EEE7]" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[#202723] dark:text-[#F1F2EC] truncate">
                          {org.name}
                        </div>
                        <div className="text-xs text-[#737B75] dark:text-[#9DA6A0] truncate">
                          {org.industry} · {org.location}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Opportunities */}
          {matchingOpps.length > 0 && (
            <div className="pt-3">
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
                Opportunities ({matchingOpps.length})
              </div>
              <div className="space-y-1">
                {matchingOpps.map((opp) => (
                  <div
                    key={opp.id}
                    onClick={() => {
                      setActiveTab('opportunities');
                      closeModal();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F6F5F1] dark:hover:bg-[#222A25] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#F5E8E1] dark:bg-[#2A352E] flex items-center justify-center shrink-0">
                        <Lightbulb className="w-4 h-4 text-[#A85B32] dark:text-[#F5E8E1]" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[#202723] dark:text-[#F1F2EC] truncate">
                          {opp.name}
                        </div>
                        <div className="text-xs text-[#737B75] dark:text-[#9DA6A0] truncate">
                          {opp.industry} · {opp.status}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {q &&
            matchingPeople.length === 0 &&
            matchingProjects.length === 0 &&
            matchingOrgs.length === 0 &&
            matchingOpps.length === 0 && (
              <div className="p-8 text-center text-[#737B75] dark:text-[#9DA6A0]">
                No matching results found for "{query}".
              </div>
            )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-[#F6F5F1] dark:bg-[#151916] border-t border-[#E6E5DF] dark:border-[#2A352E] text-xs text-[#737B75] dark:text-[#9DA6A0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>Navigation:</span>
            <kbd className="px-1.5 py-0.5 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded text-[10px] text-[#202723] dark:text-[#F1F2EC]">
              ESC to close
            </kbd>
          </div>
          <div className="font-serif italic text-xs text-[#244B3B] dark:text-[#A9D1B4]">TapConnet search</div>
        </div>
      </div>
    </div>
  );
};
