import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import {
  Users,
  FolderKanban,
  Building2,
  Lightbulb,
  Share2,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  Plus,
  Compass,
  TrendingUp,
  MoreHorizontal,
} from 'lucide-react';
import { getScoreColor } from '../common/RelationshipSlider';
import { BirthdaysSection } from '../birthdays/BirthdaysSection';

export const HomeDashboard: React.FC = () => {
  const {
    userProfile,
    people,
    projects,
    organizations,
    opportunities,
    introductions,
    followUps,
    discoveries,
    interactions,
    openModal,
    setActiveTab,
    setSelectedPersonId,
    setSelectedProjectId,
    toggleFollowUp,
  } = useNetwork();

  const [aiInput, setAiInput] = useState('');

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    window.dispatchEvent(new CustomEvent('open-assistant',{detail:aiInput}));setAiInput('');
  };

  const executeSamplePrompt = (prompt: string) => {
    window.dispatchEvent(new CustomEvent('open-assistant',{detail:prompt}));
  };

  const activePeopleCount = people.filter((p) => !p.isArchived).length;
  const activeProjectsCount = projects.filter((p) => p.status === 'Active').length;
  const openOpportunitiesCount = opportunities.filter((o) => o.status !== 'Closed' && o.status !== 'Archived').length;
  const pendingIntroductionsCount = introductions.filter((i) => i.status !== 'Outcome').length;
  const pendingFollowUps = followUps.filter((f) => !f.isCompleted);

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-7">
      {/* 1. Large Forest Green Hero Panel (Exact replica of Image 1) */}
      <div className="relative bg-[#244B3B] dark:bg-[#1B3629] text-white rounded-3xl p-6 md:p-10 overflow-hidden shadow-xs border border-[#1e4032] dark:border-[#264a39]">
        {/* Architectural Concentric Arcs Decoration in Background */}
        <svg
          className="absolute right-0 top-0 h-full w-[55%] pointer-events-none opacity-20 hidden sm:block"
          viewBox="0 0 600 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="550" cy="200" r="160" stroke="#ffffff" strokeWidth="1.25" />
          <circle cx="550" cy="200" r="240" stroke="#ffffff" strokeWidth="1.25" />
          <circle cx="550" cy="200" r="320" stroke="#ffffff" strokeWidth="1.25" />
          <circle cx="550" cy="200" r="400" stroke="#ffffff" strokeWidth="1.25" />
          <circle cx="550" cy="200" r="480" stroke="#ffffff" strokeWidth="1.25" />
        </svg>

        {/* Content Container */}
        <div className="relative z-10 max-w-2xl">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A9D1B4] mb-3">
            Your network, with intention
          </div>

          <h1 className="font-serif text-3xl md:text-4xl lg:text-[42px] font-normal leading-[1.18] tracking-tight text-white text-balance">
            Good things happen when the right people find each other.
          </h1>

          <p className="text-emerald-100/80 text-sm md:text-[15px] font-light mt-3 max-w-xl leading-relaxed">
            Keep your relationships close, your projects connected, and your next meaningful move in view.
          </p>

          {/* Interactive Actions Row */}
          <div className="flex flex-wrap items-center gap-3 mt-7">
            <button
              onClick={() => setActiveTab('assistant')}
              className="px-5 py-2.5 bg-[#E6EEE7] hover:bg-white text-[#244B3B] text-xs font-semibold rounded-full transition-all flex items-center gap-1.5 shadow-xs active:scale-95"
            >
              <span>Ask your network assistant</span>
              <span aria-hidden="true">→</span>
            </button>

            <form onSubmit={handleAskSubmit} className="relative flex-1 min-w-[200px] max-w-xs">
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Type direct question"
                className="w-full py-2 px-4 pr-8 bg-white/10 hover:bg-white/15 focus:bg-white/20 text-xs text-white placeholder-emerald-100/60 rounded-full border border-white/20 focus:outline-none focus:ring-1 focus:ring-white/40 transition-colors"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white"
                title="Review in assistant"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* 2. Network Snapshot Metric Cards (4 Cards matching Image 1) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* People */}
        <div
          onClick={() => setActiveTab('people')}
          className="relative bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-5 hover:border-[#527563] dark:hover:border-[#6F987E] transition-all cursor-pointer overflow-hidden shadow-2xs group flex flex-col justify-between h-36"
        >
          <div>
            <div className="text-xs text-[#737B75] dark:text-[#A8B2A9] font-medium">People</div>
            <div className="font-serif text-3xl md:text-4xl font-normal text-[#202723] dark:text-[#F1F2EC] my-1">
              {activePeopleCount}
            </div>
            <div className="text-[12px] text-[#737B75] dark:text-[#A8B2A9]">
              Relationships in your orbit
            </div>
          </div>
          {/* Subtle soft-green quarter-circle in bottom right */}
          <div className="absolute -bottom-6 -right-6 w-20 h-20 rounded-full bg-[#E6EEE7] dark:bg-[#2A3A30] opacity-80 pointer-events-none transition-transform group-hover:scale-110" />
        </div>

        {/* Projects */}
        <div
          onClick={() => setActiveTab('projects')}
          className="relative bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-5 hover:border-[#527563] dark:hover:border-[#6F987E] transition-all cursor-pointer overflow-hidden shadow-2xs group flex flex-col justify-between h-36"
        >
          <div>
            <div className="text-xs text-[#737B75] dark:text-[#A8B2A9] font-medium">Projects</div>
            <div className="font-serif text-3xl md:text-4xl font-normal text-[#202723] dark:text-[#F1F2EC] my-1">
              {activeProjectsCount}
            </div>
            <div className="text-[12px] text-[#737B75] dark:text-[#A8B2A9]">
              Things you're building
            </div>
          </div>
          {/* Subtle soft-beige quarter-circle in bottom right */}
          <div className="absolute -bottom-6 -right-6 w-20 h-20 rounded-full bg-[#F1EBDD] dark:bg-[#3B352A] opacity-80 pointer-events-none transition-transform group-hover:scale-110" />
        </div>

        {/* Open opportunities */}
        <div
          onClick={() => setActiveTab('opportunities')}
          className="relative bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-5 hover:border-[#527563] dark:hover:border-[#6F987E] transition-all cursor-pointer overflow-hidden shadow-2xs group flex flex-col justify-between h-36"
        >
          <div>
            <div className="text-xs text-[#737B75] dark:text-[#A8B2A9] font-medium">Open opportunities</div>
            <div className="font-serif text-3xl md:text-4xl font-normal text-[#202723] dark:text-[#F1F2EC] my-1">
              {openOpportunitiesCount}
            </div>
            <div className="text-[12px] text-[#737B75] dark:text-[#A8B2A9]">
              Possibilities to explore
            </div>
          </div>
          {/* Subtle soft-blue quarter-circle in bottom right */}
          <div className="absolute -bottom-6 -right-6 w-20 h-20 rounded-full bg-[#E8EDF3] dark:bg-[#293642] opacity-80 pointer-events-none transition-transform group-hover:scale-110" />
        </div>

        {/* Reconnect / Follow-ups */}
        <div
          onClick={() => openModal('ADD_FOLLOWUP')}
          className="relative bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-5 hover:border-[#527563] dark:hover:border-[#6F987E] transition-all cursor-pointer overflow-hidden shadow-2xs group flex flex-col justify-between h-36"
        >
          <div>
            <div className="text-xs text-[#737B75] dark:text-[#A8B2A9] font-medium">Reconnect</div>
            <div className="font-serif text-3xl md:text-4xl font-normal text-[#202723] dark:text-[#F1F2EC] my-1">
              {pendingFollowUps.length}
            </div>
            <div className="text-[12px] text-[#737B75] dark:text-[#A8B2A9]">
              People worth checking in with
            </div>
          </div>
          {/* Subtle soft-peach quarter-circle in bottom right */}
          <div className="absolute -bottom-6 -right-6 w-20 h-20 rounded-full bg-[#F5E8E1] dark:bg-[#3D302C] opacity-80 pointer-events-none transition-transform group-hover:scale-110" />
        </div>
      </div>

      {/* 3. Primary Two-Column Editorial Layout (Recent Interactions & On Your Radar) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Recent interactions */}
        <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-1">
            <h2 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC]">
              Recent interactions
            </h2>
            <button
              onClick={() => setActiveTab('interactions')}
              className="text-xs font-medium text-[#737B75] hover:text-[#202723] dark:text-[#A8B2A9] dark:hover:text-[#F1F2EC] transition-colors"
            >
              View all →
            </button>
          </div>

          <div className="divide-y divide-[#E6E5DF]/70 dark:divide-[#354139]/70">
            {interactions.slice(0, 3).map((int) => {
              const person = people.find((p) => p.id === int.personId);
              return (
                <div key={int.id} className="py-4 first:pt-2 last:pb-0 group">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC]">
                      <span>{int.type}</span>
                      <span className="mx-1.5 text-[#737B75]">·</span>
                      {person ? (
                        <button
                          onClick={() => {
                            setSelectedPersonId(person.id);
                            setActiveTab('people');
                          }}
                          className="hover:underline font-semibold"
                        >
                          {person.fullName}
                        </button>
                      ) : (
                        <span>Network contact</span>
                      )}
                    </div>
                    <button
                      onClick={() => setActiveTab('interactions')}
                      className="text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] p-1 rounded transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] mt-1 line-clamp-2 leading-relaxed">
                    {int.summary}
                  </p>
                  <div className="text-[11px] text-[#737B75]/70 dark:text-[#A8B2A9]/70 mt-1.5">
                    {int.date}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: On your radar (Opportunities) */}
        <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-1">
            <h2 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC]">
              On your radar
            </h2>
            <button
              onClick={() => setActiveTab('opportunities')}
              className="text-xs font-medium text-[#737B75] hover:text-[#202723] dark:text-[#A8B2A9] dark:hover:text-[#F1F2EC] transition-colors"
            >
              See opportunities →
            </button>
          </div>

          <div className="divide-y divide-[#E6E5DF]/70 dark:divide-[#354139]/70">
            {opportunities.slice(0, 3).map((opp) => {
              const person = people.find((p) => p.id === opp.relatedPersonId);
              const getStatusBadge = (status: string) => {
                switch (status) {
                  case 'Active':
                    return 'bg-[#E6EEE7] text-[#244B3B] dark:bg-[#2A3A30] dark:text-[#A9D1B4]';
                  case 'Exploring':
                    return 'bg-[#F1EBDD] text-[#6d5b32] dark:bg-[#3B352A] dark:text-[#e8d5b5]';
                  default:
                    return 'bg-[#E8EDF3] text-[#334e68] dark:bg-[#293642] dark:text-[#b0c8de]';
                }
              };

              return (
                <div key={opp.id} className="py-4 first:pt-2 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC] truncate">
                      {opp.name}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-medium shrink-0 ${getStatusBadge(
                        opp.status
                      )}`}
                    >
                      {opp.status}
                    </span>
                  </div>
                  <div className="text-xs text-[#737B75] dark:text-[#A8B2A9] mt-1 flex items-center gap-1.5 truncate">
                    <span>{opp.industry || 'Strategy & Tech'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{person ? person.fullName : 'Key Partner'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Quick Actions Grid */}
      <div className="space-y-3">
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#737B75] dark:text-[#A8B2A9]">
          Quick Actions
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            onClick={() => openModal('ADD_PERSON')}
            className="p-3.5 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl hover:border-[#527563] dark:hover:border-[#6F987E] transition-all text-left flex flex-col justify-between group shadow-2xs"
          >
            <Users className="w-4 h-4 text-[#737B75] dark:text-[#A8B2A9] mb-2 group-hover:text-[#244B3B] dark:group-hover:text-[#A9D1B4] transition-colors" />
            <div>
              <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC]">+ Person</div>
              <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9]">Add contact</div>
            </div>
          </button>

          <button
            onClick={() => openModal('ADD_PROJECT')}
            className="p-3.5 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl hover:border-[#527563] dark:hover:border-[#6F987E] transition-all text-left flex flex-col justify-between group shadow-2xs"
          >
            <FolderKanban className="w-4 h-4 text-[#737B75] dark:text-[#A8B2A9] mb-2 group-hover:text-[#244B3B] dark:group-hover:text-[#A9D1B4] transition-colors" />
            <div>
              <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC]">+ Project</div>
              <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9]">Track venture</div>
            </div>
          </button>

          <button
            onClick={() => openModal('ADD_INTERACTION')}
            className="p-3.5 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl hover:border-[#527563] dark:hover:border-[#6F987E] transition-all text-left flex flex-col justify-between group shadow-2xs"
          >
            <Clock className="w-4 h-4 text-[#737B75] dark:text-[#A8B2A9] mb-2 group-hover:text-[#244B3B] dark:group-hover:text-[#A9D1B4] transition-colors" />
            <div>
              <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC]">+ Interaction</div>
              <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9]">Log meeting / call</div>
            </div>
          </button>

          <button
            onClick={() => openModal('ADD_OPPORTUNITY')}
            className="p-3.5 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl hover:border-[#527563] dark:hover:border-[#6F987E] transition-all text-left flex flex-col justify-between group shadow-2xs"
          >
            <Lightbulb className="w-4 h-4 text-[#527563] dark:text-[#A9D1B4] mb-2 group-hover:scale-105 transition-transform" />
            <div>
              <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC]">+ Opportunity</div>
              <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9]">New lead / pilot</div>
            </div>
          </button>

          <button
            onClick={() => openModal('ADD_ORGANIZATION')}
            className="p-3.5 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl hover:border-[#527563] dark:hover:border-[#6F987E] transition-all text-left flex flex-col justify-between group shadow-2xs"
          >
            <Building2 className="w-4 h-4 text-[#737B75] dark:text-[#A8B2A9] mb-2 group-hover:text-[#244B3B] dark:group-hover:text-[#A9D1B4] transition-colors" />
            <div>
              <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC]">+ Organization</div>
              <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9]">Company / firm</div>
            </div>
          </button>

          <button
            onClick={() => openModal('ADD_INTRODUCTION')}
            className="p-3.5 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl hover:border-[#527563] dark:hover:border-[#6F987E] transition-all text-left flex flex-col justify-between group shadow-2xs"
          >
            <Share2 className="w-4 h-4 text-[#737B75] dark:text-[#A8B2A9] mb-2 group-hover:text-[#244B3B] dark:group-hover:text-[#A9D1B4] transition-colors" />
            <div>
              <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC]">+ Introduction</div>
              <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9]">Connect people</div>
            </div>
          </button>
        </div>
      </div>

      {/* 5. Birthdays & Celebrations */}
      <BirthdaysSection />

      {/* 6. Today's Follow-ups & Network Intersections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Follow-ups */}
        <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#737B75] dark:text-[#A8B2A9]" />
              <h3 className="font-serif text-base font-normal text-[#202723] dark:text-[#F1F2EC]">
                Follow-ups & Cadence Due
              </h3>
            </div>
            <button
              onClick={() => openModal('ADD_FOLLOWUP')}
              className="text-xs font-medium text-[#244B3B] dark:text-[#A9D1B4] hover:underline"
            >
              + New Task
            </button>
          </div>

          <div className="space-y-2">
            {pendingFollowUps.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#737B75] dark:text-[#A8B2A9]">
                All follow-ups completed. You're fully caught up!
              </div>
            ) : (
              pendingFollowUps.slice(0, 4).map((fu) => {
                const person = people.find((p) => p.id === fu.personId);
                return (
                  <div
                    key={fu.id}
                    className="flex items-start gap-3 p-3 rounded-xl bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139]"
                  >
                    <button
                      onClick={() => toggleFollowUp(fu.id)}
                      className="mt-0.5 text-[#737B75] hover:text-[#244B3B] dark:hover:text-[#A9D1B4] transition-colors"
                      title="Mark as completed"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-[#202723] dark:text-[#F1F2EC]">
                        {fu.reason}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#737B75] dark:text-[#A8B2A9] mt-1">
                        {person && (
                          <button
                            onClick={() => {
                              setSelectedPersonId(person.id);
                              setActiveTab('people');
                            }}
                            className="font-medium hover:underline text-[#202723] dark:text-[#F1F2EC] truncate"
                          >
                            {person.fullName}
                          </button>
                        )}
                        <span>· Due {fu.dueDate}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Network Discoveries */}
        <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#527563] dark:text-[#A9D1B4]" />
              <h3 className="font-serif text-base font-normal text-[#202723] dark:text-[#F1F2EC]">
                Network Discoveries & Intersections
              </h3>
            </div>
            <span className="text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded bg-[#E6EEE7] text-[#244B3B] dark:bg-[#2A3A30] dark:text-[#A9D1B4]">
              AI Synthesized
            </span>
          </div>

          <div className="space-y-3">
            {discoveries.slice(0, 2).map((disc) => (
              <div
                key={disc.id}
                className="p-4 rounded-xl border border-[#E6E5DF] dark:border-[#354139] bg-[#F6F5F1] dark:bg-[#1B211D] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC]">
                    {disc.title}
                  </div>
                  {disc.type === 'cadence_warning' ? (
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium bg-[#F1EBDD] dark:bg-[#3B352A] px-2 py-0.5 rounded">
                      Cadence
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#244B3B] dark:text-[#A9D1B4] font-medium bg-[#E6EEE7] dark:bg-[#2A3A30] px-2 py-0.5 rounded">
                      Synergy
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] leading-relaxed">
                  {disc.description}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  {Array.from(new Set(disc.personIds)).map((pid, idx) => {
                    const person = people.find((p) => p.id === pid);
                    if (!person) return null;
                    return (
                      <button
                        key={`${disc.id}-${pid}-${idx}`}
                        onClick={() => {
                          setSelectedPersonId(person.id);
                          setActiveTab('people');
                        }}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] text-[#202723] dark:text-[#F1F2EC] font-medium hover:border-[#527563] transition-colors"
                      >
                        {person.fullName}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
