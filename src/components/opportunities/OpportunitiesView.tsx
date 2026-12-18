import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { Opportunity, OpportunityStatus } from '../../types';
import { Plus, Search } from 'lucide-react';

export const OpportunitiesView: React.FC = () => {
  const {
    opportunities,
    people,
    projects,
    updateOpportunity,
    openModal,
    setSelectedPersonId,
    setSelectedProjectId,
    setActiveTab,
  } = useNetwork();

  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');

  const statuses: OpportunityStatus[] = [
    'Identified',
    'Exploring',
    'Contacted',
    'Active',
    'Converted',
    'Closed',
  ];

  const filteredOpportunities = opportunities.filter((opp) => {
    if (selectedStatus !== 'All' && opp.status !== selectedStatus) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const match =
        opp.name.toLowerCase().includes(q) ||
        opp.description.toLowerCase().includes(q) ||
        opp.industry.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const getStatusBadge = (status: OpportunityStatus) => {
    if (status === 'Active' || status === 'Converted')
      return 'bg-[#E6EEE7] text-[#244B3B] dark:bg-[#2A3A30] dark:text-[#A9D1B4]';
    if (status === 'Exploring')
      return 'bg-[#F1EBDD] text-[#6d5b32] dark:bg-[#3B352A] dark:text-[#e8d5b5]';
    if (status === 'Identified')
      return 'bg-[#E8EDF3] text-[#334e68] dark:bg-[#293642] dark:text-[#b0c8de]';
    return 'bg-[#F0EFEA] text-[#737B75] dark:bg-[#1B211D] dark:text-[#A8B2A9]';
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC]">
            Opportunities & Collaborations
          </h1>
          <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] mt-0.5">
            Value creation, deals, pilots, and potential partnerships across your network
          </p>
        </div>

        <button
          onClick={() => openModal('ADD_OPPORTUNITY')}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#244B3B] hover:bg-[#1B3A2E] text-white text-xs font-semibold rounded-xl transition-all shadow-xs self-start sm:self-auto active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Opportunity</span>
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
            placeholder="Search opportunities by name, industry, description..."
            className="w-full pl-9 pr-4 py-2 bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] placeholder-[#737B75] dark:placeholder-[#A8B2A9] focus:outline-none focus:ring-1 focus:ring-[#527563]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 no-scrollbar">
          <span className="text-[#737B75] text-[11px] mr-1 shrink-0 font-medium">Status:</span>
          {['All', ...statuses].map((st) => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap text-xs ${
                selectedStatus === st
                  ? 'bg-[#244B3B] text-white dark:bg-[#A9D1B4] dark:text-[#151916] font-semibold shadow-2xs'
                  : 'bg-[#F0EFEA] text-[#737B75] dark:bg-[#1B211D] dark:text-[#A8B2A9] hover:bg-[#eae8e1]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Opportunities List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredOpportunities.map((opp) => {
          const person = people.find((p) => p.id === opp.relatedPersonId);
          const project = projects.find((pr) => pr.id === opp.relatedProjectId);

          return (
            <div
              key={opp.id}
              className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-5 shadow-2xs flex flex-col justify-between space-y-4 hover:border-[#527563] dark:hover:border-[#6F987E] transition-all"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] uppercase font-semibold tracking-wider text-[#737B75] dark:text-[#A8B2A9]">
                    {opp.industry}
                  </span>
                  {/* Status Dropdown */}
                  <select
                    value={opp.status}
                    onChange={(e) =>
                      updateOpportunity(opp.id, { status: e.target.value as OpportunityStatus })
                    }
                    className={`text-[10px] font-medium px-2 py-0.5 rounded-md border border-transparent focus:outline-none cursor-pointer ${getStatusBadge(
                      opp.status
                    )}`}
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <h3 className="font-serif text-base font-normal text-[#202723] dark:text-[#F1F2EC] leading-snug">
                  {opp.name}
                </h3>

                <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] leading-relaxed">
                  {opp.description}
                </p>

                {opp.nextAction && (
                  <div className="p-3 bg-[#F1EBDD]/60 dark:bg-[#3B352A]/40 border border-[#F1EBDD] dark:border-[#3B352A] rounded-xl text-xs text-[#6d5b32] dark:text-[#e8d5b5]">
                    <span className="font-semibold block text-[11px] mb-0.5">Next Action:</span>
                    {opp.nextAction}
                  </div>
                )}
              </div>

              {/* Connected entities footer */}
              <div className="pt-3 border-t border-[#E6E5DF]/60 dark:border-[#354139]/60 text-xs text-[#737B75] dark:text-[#A8B2A9] space-y-1.5">
                {person && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#737B75]">Related Person</span>
                    <button
                      onClick={() => {
                        setSelectedPersonId(person.id);
                        setActiveTab('people');
                      }}
                      className="font-medium text-[#202723] dark:text-[#F1F2EC] hover:underline truncate max-w-[160px]"
                    >
                      {person.fullName}
                    </button>
                  </div>
                )}

                {project && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#737B75]">Related Project</span>
                    <button
                      onClick={() => {
                        setSelectedProjectId(project.id);
                        setActiveTab('projects');
                      }}
                      className="font-medium text-[#202723] dark:text-[#F1F2EC] hover:underline truncate max-w-[160px]"
                    >
                      {project.name}
                    </button>
                  </div>
                )}

                {opp.deadline && (
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#737B75]">Target Deadline</span>
                    <span className="font-mono tabular-nums text-[#202723] dark:text-[#F1F2EC]">
                      {opp.deadline}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
