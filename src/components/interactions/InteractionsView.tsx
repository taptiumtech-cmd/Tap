import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { InteractionType } from '../../types';
import { Plus, Search, MapPin } from 'lucide-react';
import { getScoreColor } from '../common/RelationshipSlider';

export const InteractionsView: React.FC = () => {
  const {
    interactions,
    people,
    projects,
    openModal,
    setSelectedPersonId,
    setActiveTab,
  } = useNetwork();

  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<string>('All');

  const types: InteractionType[] = [
    'Meeting',
    'Coffee',
    'Phone call',
    'Video call',
    'WhatsApp',
    'Email',
    'Event',
    'Conference',
    'Introduction',
    'Collaboration',
  ];

  const filteredInteractions = interactions.filter((int) => {
    if (selectedType !== 'All' && int.type !== selectedType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const person = people.find((p) => p.id === int.personId);
      const match =
        int.summary.toLowerCase().includes(q) ||
        (int.notes && int.notes.toLowerCase().includes(q)) ||
        (int.location && int.location.toLowerCase().includes(q)) ||
        (person && person.fullName.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC]">
            Relationship History & Interactions
          </h1>
          <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] mt-0.5">
            Chronological touchpoint log across all your network contacts ({filteredInteractions.length} logs)
          </p>
        </div>

        <button
          onClick={() => openModal('ADD_INTERACTION')}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#244B3B] hover:bg-[#1B3A2E] text-white text-xs font-semibold rounded-xl transition-all shadow-xs self-start sm:self-auto active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Log Interaction</span>
        </button>
      </div>

      {/* Filter and Search */}
      <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#737B75] dark:text-[#A8B2A9] absolute left-3.5 top-1/2 -translate-y-1/2 stroke-[1.8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search interactions by keyword, notes, person name, or location..."
            className="w-full pl-9 pr-4 py-2 bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] placeholder-[#737B75] dark:placeholder-[#A8B2A9] focus:outline-none focus:ring-1 focus:ring-[#527563]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 no-scrollbar">
          <span className="text-[#737B75] text-[11px] mr-1 shrink-0 font-medium">Type:</span>
          {['All', ...types].map((t) => (
            <button
              key={t}
              onClick={() => setSelectedType(t)}
              className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap text-xs ${
                selectedType === t
                  ? 'bg-[#244B3B] text-white dark:bg-[#A9D1B4] dark:text-[#151916] font-semibold shadow-2xs'
                  : 'bg-[#F0EFEA] text-[#737B75] dark:bg-[#1B211D] dark:text-[#A8B2A9] hover:bg-[#eae8e1]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Interactions Timeline */}
      <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-6 shadow-2xs">
        <div className="space-y-6 relative pl-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E6E5DF] dark:before:bg-[#354139]">
          {filteredInteractions.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#737B75] dark:text-[#A8B2A9]">
              No interactions matching your filters. Click "+ Log Interaction" to record a meeting or call.
            </div>
          ) : (
            filteredInteractions.map((int) => {
              const person = people.find((p) => p.id === int.personId);
              const project = projects.find((pr) => pr.id === int.projectId);

              return (
                <div key={int.id} className="relative space-y-1.5">
                  <div className="absolute -left-[27px] top-1 w-3 h-3 rounded-full bg-[#244B3B] dark:bg-[#A9D1B4] border-2 border-white dark:border-[#222A25]" />

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-[#737B75] dark:text-[#A8B2A9] tabular-nums">
                      {int.date}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#F0EFEA] dark:bg-[#1B211D] text-[#737B75] dark:text-[#A8B2A9] border border-[#E6E5DF]/70 dark:border-[#354139]/70">
                      {int.type}
                    </span>
                    {int.location && (
                      <span className="text-xs text-[#737B75] dark:text-[#A8B2A9] flex items-center gap-1">
                        <MapPin className="w-3 h-3 stroke-[1.8]" />
                        <span>{int.location}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {person && (
                      <button
                        onClick={() => {
                          setSelectedPersonId(person.id);
                          setActiveTab('people');
                        }}
                        className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC] hover:underline flex items-center gap-1.5"
                      >
                        <span className="font-serif text-sm font-normal">{person.fullName}</span>
                        <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono tabular-nums ${getScoreColor(person.relationshipScore)}`}>
                          {person.relationshipScore}/10
                        </span>
                      </button>
                    )}
                    {project && (
                      <span className="text-xs text-[#737B75] dark:text-[#A8B2A9]">
                        · Project: <span className="font-medium text-[#202723] dark:text-[#F1F2EC]">{project.name}</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-medium text-[#202723] dark:text-[#F1F2EC] leading-relaxed">
                    {int.summary}
                  </p>

                  {int.notes && (
                    <div className="text-xs text-[#737B75] dark:text-[#A8B2A9] p-3 rounded-xl bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF]/60 dark:border-[#354139]/60">
                      {int.notes}
                    </div>
                  )}

                  {int.outcome && (
                    <div className="text-[11px] text-[#527563] dark:text-[#A9D1B4] font-medium">
                      Outcome: {int.outcome}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
