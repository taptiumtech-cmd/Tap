import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { Introduction, IntroductionStatus } from '../../types';
import { Share2, Plus } from 'lucide-react';

export const IntroductionsView: React.FC = () => {
  const {
    introductions,
    people,
    projects,
    updateIntroduction,
    openModal,
    setSelectedPersonId,
    setActiveTab,
  } = useNetwork();

  const [selectedStatus, setSelectedStatus] = useState<string>('All');

  const statuses: IntroductionStatus[] = [
    'Potential',
    'Requested',
    'Accepted',
    'Introduced',
    'Connected',
    'Outcome',
  ];

  const filteredIntroductions = introductions.filter((intro) => {
    if (selectedStatus !== 'All' && intro.status !== selectedStatus) return false;
    return true;
  });

  const getStatusColor = (status: IntroductionStatus) => {
    if (status === 'Outcome' || status === 'Connected')
      return 'bg-[#E6EEE7] text-[#244B3B] dark:bg-[#2A3A30] dark:text-[#A9D1B4]';
    if (status === 'Introduced')
      return 'bg-[#E6EEE7]/80 text-[#527563] dark:bg-[#2A3A30]/80 dark:text-[#6F987E]';
    if (status === 'Accepted' || status === 'Requested')
      return 'bg-[#E8EDF3] text-[#334e68] dark:bg-[#293642] dark:text-[#b0c8de]';
    return 'bg-[#F0EFEA] text-[#737B75] dark:bg-[#1B211D] dark:text-[#A8B2A9]';
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC]">
            Introduction Manager
          </h1>
          <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] mt-0.5">
            Connecting relationships, facilitating high-value introductions, and tracking outcomes
          </p>
        </div>

        <button
          onClick={() => openModal('ADD_INTRODUCTION')}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#244B3B] hover:bg-[#1B3A2E] text-white text-xs font-semibold rounded-xl transition-all shadow-xs self-start sm:self-auto active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Make Introduction</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 border-b border-[#E6E5DF] dark:border-[#354139] no-scrollbar">
        {['All', ...statuses].map((st) => (
          <button
            key={st}
            onClick={() => setSelectedStatus(st)}
            className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap text-xs ${
              selectedStatus === st
                ? 'bg-[#244B3B] text-white dark:bg-[#A9D1B4] dark:text-[#151916] font-semibold shadow-2xs'
                : 'text-[#737B75] dark:text-[#A8B2A9] hover:bg-[#F0EFEA] dark:hover:bg-[#1B211D] hover:text-[#202723]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Introductions List */}
      <div className="space-y-4">
        {filteredIntroductions.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl text-xs text-[#737B75] dark:text-[#A8B2A9]">
            No introductions in this state. Click "+ Make Introduction" to bridge two people.
          </div>
        ) : (
          filteredIntroductions.map((intro) => {
            const personA = people.find((p) => p.id === intro.personAId);
            const personB = people.find((p) => p.id === intro.personBId);
            const project = projects.find((pr) => pr.id === intro.relatedProjectId);

            return (
              <div
                key={intro.id}
                className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-[#527563] dark:hover:border-[#6F987E] transition-all"
              >
                {/* Visual Connection: Person A <-> Person B */}
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Person A cardlet */}
                    <div
                      onClick={() => {
                        if (personA) {
                          setSelectedPersonId(personA.id);
                          setActiveTab('people');
                        }
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] flex items-center gap-3 cursor-pointer hover:border-[#527563] transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#F0EFEA] dark:bg-[#29332D] flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-[#E6E5DF] dark:ring-[#354139]">
                        {personA?.photo ? (
                          <img src={personA.photo} alt={personA.fullName} className="w-full h-full object-cover rounded-full" />
                        ) : (
                          <span className="font-serif text-[#244B3B] dark:text-[#A9D1B4]">
                            {personA?.fullName.slice(0, 2).toUpperCase() || 'PA'}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="font-serif text-sm font-normal text-[#202723] dark:text-[#F1F2EC]">
                          {personA?.fullName || 'Person A'}
                        </div>
                        <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9]">
                          {personA?.profession} · {personA?.company}
                        </div>
                      </div>
                    </div>

                    <div className="w-8 h-8 rounded-full bg-[#E6EEE7] dark:bg-[#2A3A30] flex items-center justify-center text-[#244B3B] dark:text-[#A9D1B4] shrink-0">
                      <Share2 className="w-4 h-4 stroke-[1.8]" />
                    </div>

                    {/* Person B cardlet */}
                    <div
                      onClick={() => {
                        if (personB) {
                          setSelectedPersonId(personB.id);
                          setActiveTab('people');
                        }
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] flex items-center gap-3 cursor-pointer hover:border-[#527563] transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#F0EFEA] dark:bg-[#29332D] flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-[#E6E5DF] dark:ring-[#354139]">
                        {personB?.photo ? (
                          <img src={personB.photo} alt={personB.fullName} className="w-full h-full object-cover rounded-full" />
                        ) : (
                          <span className="font-serif text-[#244B3B] dark:text-[#A9D1B4]">
                            {personB?.fullName.slice(0, 2).toUpperCase() || 'PB'}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="font-serif text-sm font-normal text-[#202723] dark:text-[#F1F2EC]">
                          {personB?.fullName || 'Person B'}
                        </div>
                        <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9]">
                          {personB?.profession} · {personB?.company}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Reason & Notes */}
                  <div className="text-xs text-[#737B75] dark:text-[#A8B2A9] leading-relaxed">
                    <span className="font-semibold text-[#202723] dark:text-[#F1F2EC]">Reason:</span> {intro.reason}
                  </div>

                  {intro.outcome && (
                    <div className="text-xs text-[#244B3B] dark:text-[#A9D1B4] font-medium">
                      ✓ Outcome: {intro.outcome}
                    </div>
                  )}

                  {project && (
                    <div className="text-[11px] text-[#737B75] dark:text-[#A8B2A9]">
                      Related Project: <span className="font-medium text-[#202723] dark:text-[#F1F2EC]">{project.name}</span>
                    </div>
                  )}
                </div>

                {/* Right Status Pipeline & Date */}
                <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#737B75] dark:text-[#A8B2A9]">Status:</span>
                    <select
                      value={intro.status}
                      onChange={(e) =>
                        updateIntroduction(intro.id, {
                          status: e.target.value as IntroductionStatus,
                        })
                      }
                      className={`text-xs font-semibold px-2.5 py-1 rounded-lg border border-transparent focus:outline-none cursor-pointer ${getStatusColor(
                        intro.status
                      )}`}
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="font-mono text-[11px] text-[#737B75] dark:text-[#A8B2A9] tabular-nums">
                    Created {intro.date}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
