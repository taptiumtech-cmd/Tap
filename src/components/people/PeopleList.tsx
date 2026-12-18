import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  ArrowRight,
  FolderKanban,
  Users2,
  Calendar,
} from 'lucide-react';
import { getScoreColor } from '../common/RelationshipSlider';

export const PeopleList: React.FC = () => {
  const { people, setSelectedPersonId, openModal } = useNetwork();

  const [search, setSearch] = useState('');
  const [minRelationship, setMinRelationship] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const categories = [
    'All',
    'Technology',
    'AI',
    'Architecture',
    'Construction',
    'Agriculture',
    'Finance',
    'Healthcare',
    'Startups',
    'Research',
  ];

  // Filter logic
  const filteredPeople = people.filter((p) => {
    if (p.isArchived) return false;

    // Search query
    const q = search.trim().toLowerCase();
    if (q) {
      const match =
        p.fullName.toLowerCase().includes(q) ||
        p.company.toLowerCase().includes(q) ||
        p.profession.toLowerCase().includes(q) ||
        p.industry.toLowerCase().includes(q) ||
        p.skills.some((s) => s.toLowerCase().includes(q)) ||
        p.tags.some((t) => t.toLowerCase().includes(q));
      if (!match) return false;
    }

    // Relationship slider filter
    if (p.relationshipScore < minRelationship) return false;

    // Category filter
    if (selectedCategory !== 'All') {
      if (!p.categories.includes(selectedCategory) && p.industry !== selectedCategory) {
        return false;
      }
    }

    // Status filter
    if (selectedStatus !== 'All' && p.relationshipStatus !== selectedStatus) {
      return false;
    }

    return true;
  });

  const getDaysAgo = (dateStr?: string) => {
    if (!dateStr) return 'No interactions yet';
    const d = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    return `${diff} days ago`;
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC]">
            People & Relationships
          </h1>
          <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] mt-0.5">
            Your human network ecosystem ({filteredPeople.length} contacts)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center bg-[#F0EFEA] dark:bg-[#1B211D] p-1 rounded-xl border border-[#E6E5DF] dark:border-[#354139]">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-[#222A25] text-[#202723] dark:text-[#F1F2EC] shadow-2xs font-medium'
                  : 'text-[#737B75] dark:text-[#A8B2A9] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5 stroke-[1.8]" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-[#222A25] text-[#202723] dark:text-[#F1F2EC] shadow-2xs font-medium'
                  : 'text-[#737B75] dark:text-[#A8B2A9] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
              }`}
              title="Table View"
            >
              <List className="w-3.5 h-3.5 stroke-[1.8]" />
            </button>
          </div>

          <button
            onClick={() => openModal('ADD_PERSON')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#244B3B] hover:bg-[#1B3A2E] text-white text-xs font-semibold rounded-xl transition-all shadow-xs active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Add Person</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#737B75] dark:text-[#A8B2A9] absolute left-3.5 top-1/2 -translate-y-1/2 stroke-[1.8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, company, skill (e.g. Python, Structural), tag..."
              className="w-full pl-9 pr-4 py-2 bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] placeholder-[#737B75] dark:placeholder-[#A8B2A9] focus:outline-none focus:ring-1 focus:ring-[#527563]"
            />
          </div>

          {/* Relationship score slider filter */}
          <div className="flex items-center gap-3 px-3.5 py-1.5 bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] rounded-xl">
            <span className="text-xs text-[#737B75] dark:text-[#A8B2A9] font-medium whitespace-nowrap">
              Relationship: ≥ <span className="font-mono font-bold text-[#202723] dark:text-[#F1F2EC]">{minRelationship}</span>/10
            </span>
            <input
              type="range"
              min="1"
              max="10"
              value={minRelationship}
              onChange={(e) => setMinRelationship(parseInt(e.target.value, 10))}
              className="w-24 h-1.5 bg-[#E6E5DF] dark:bg-[#354139] rounded-lg appearance-none cursor-pointer accent-[#244B3B] dark:accent-[#A9D1B4]"
            />
          </div>
        </div>

        {/* Categories Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
          <span className="text-[#737B75] text-[11px] mr-1 shrink-0 font-medium">Category:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap shrink-0 text-xs ${
                selectedCategory === cat
                  ? 'bg-[#244B3B] text-white dark:bg-[#A9D1B4] dark:text-[#151916] font-semibold shadow-2xs'
                  : 'bg-[#F0EFEA] text-[#737B75] dark:bg-[#1B211D] dark:text-[#A8B2A9] hover:bg-[#eae8e1] dark:hover:bg-[#26312a]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {filteredPeople.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#F0EFEA] dark:bg-[#1B211D] mx-auto flex items-center justify-center text-[#737B75] dark:text-[#A8B2A9]">
            <Search className="w-5 h-5 stroke-[1.8]" />
          </div>
          <div className="text-base font-serif font-normal text-[#202723] dark:text-[#F1F2EC]">
            No contacts match your filters
          </div>
          <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] max-w-sm mx-auto">
            Try adjusting your search criteria, reset the relationship score slider, or add a new person to your network.
          </p>
          <div className="pt-2">
            <button
              onClick={() => openModal('ADD_PERSON')}
              className="px-4 py-2 bg-[#244B3B] text-white text-xs font-semibold rounded-xl hover:bg-[#1B3A2E] transition-colors"
            >
              + Add Person
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPeople.map((person) => {
            const connectedProjectsCount = person.projectIds?.length || 0;
            const mutualCount = person.knownPersonIds?.length || 0;

            return (
              <div
                key={person.id}
                onClick={() => setSelectedPersonId(person.id)}
                className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-5 hover:border-[#527563] dark:hover:border-[#6F987E] transition-all cursor-pointer shadow-2xs flex flex-col justify-between group"
              >
                <div>
                  {/* Top card header */}
                  <div className="flex items-start gap-3.5 mb-3">
                    <div className="w-12 h-12 rounded-full bg-[#F0EFEA] dark:bg-[#1B211D] flex items-center justify-center overflow-hidden shrink-0 font-bold text-sm ring-1 ring-[#E6E5DF] dark:ring-[#354139]">
                      {person.photo ? (
                        <img
                          src={person.photo}
                          alt={person.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="font-serif text-[#244B3B] dark:text-[#A9D1B4]">
                          {person.fullName.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-base font-normal text-[#202723] dark:text-[#F1F2EC] truncate group-hover:text-[#244B3B] dark:group-hover:text-[#A9D1B4] transition-colors">
                          {person.fullName}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-bold tabular-nums ${getScoreColor(
                            person.relationshipScore
                          )}`}
                          title={`Relationship Strength: ${person.relationshipScore}/10`}
                        >
                          {person.relationshipScore}/10
                        </span>
                      </div>
                      <div className="text-xs text-[#737B75] dark:text-[#A8B2A9] truncate mt-0.5">
                        {person.profession}
                      </div>
                      <div className="text-[11px] text-[#737B75]/80 dark:text-[#A8B2A9]/80 truncate">
                        {person.company} · {person.industry}
                      </div>
                    </div>
                  </div>

                  {/* Skills tags */}
                  {person.skills && person.skills.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 my-3">
                      {person.skills.slice(0, 3).map((s, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-[#F0EFEA] dark:bg-[#1B211D] text-[#737B75] dark:text-[#A8B2A9] font-mono border border-[#E6E5DF]/70 dark:border-[#354139]/70"
                        >
                          {s}
                        </span>
                      ))}
                      {person.skills.length > 3 && (
                        <span className="text-[10px] text-[#737B75] dark:text-[#A8B2A9]">
                          +{person.skills.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer metrics */}
                <div className="pt-3 border-t border-[#E6E5DF]/60 dark:border-[#354139]/60 text-[11px] text-[#737B75] dark:text-[#A8B2A9] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[#737B75]">
                      <Calendar className="w-3 h-3 stroke-[1.8]" />
                      <span>Last contact</span>
                    </span>
                    <span className="font-medium text-[#202723] dark:text-[#F1F2EC]">
                      {getDaysAgo(person.lastInteractionDate)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[#737B75]">
                      <FolderKanban className="w-3 h-3 stroke-[1.8]" />
                      <span>Projects</span>
                    </span>
                    <span className="font-mono tabular-nums font-medium text-[#202723] dark:text-[#F1F2EC]">
                      {connectedProjectsCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[#737B75]">
                      <Users2 className="w-3 h-3 stroke-[1.8]" />
                      <span>Mutual</span>
                    </span>
                    <span className="font-mono tabular-nums font-medium text-[#202723] dark:text-[#F1F2EC]">
                      {mutualCount}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F0EFEA] dark:bg-[#1B211D] text-[#737B75] dark:text-[#A8B2A9] uppercase tracking-wider text-[10px] border-b border-[#E6E5DF] dark:border-[#354139]">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Role & Company</th>
                  <th className="px-4 py-3 font-medium">Relationship</th>
                  <th className="px-4 py-3 font-medium">Collab Potential</th>
                  <th className="px-4 py-3 font-medium">Last Contact</th>
                  <th className="px-4 py-3 font-medium">Cadence</th>
                  <th className="px-4 py-3 font-medium">Projects</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E5DF]/70 dark:divide-[#354139]/70">
                {filteredPeople.map((person) => (
                  <tr
                    key={person.id}
                    onClick={() => setSelectedPersonId(person.id)}
                    className="hover:bg-[#F6F5F1] dark:hover:bg-[#29332D] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-medium text-[#202723] dark:text-[#F1F2EC] flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-[#F0EFEA] dark:bg-[#1B211D] flex items-center justify-center font-bold text-[10px] overflow-hidden shrink-0 ring-1 ring-[#E6E5DF] dark:ring-[#354139]">
                        {person.photo ? (
                          <img src={person.photo} alt={person.fullName} className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-serif text-[#244B3B] dark:text-[#A9D1B4]">
                            {person.fullName.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <span className="truncate font-serif text-sm font-normal">{person.fullName}</span>
                    </td>
                    <td className="px-4 py-3.5 text-[#202723] dark:text-[#F1F2EC]">
                      <div>{person.profession}</div>
                      <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9]">{person.company}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${getScoreColor(
                          person.relationshipScore
                        )}`}
                      >
                        {person.relationshipScore}/10
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums text-[#202723] dark:text-[#F1F2EC]">
                      {person.collaborationPotential}/10
                    </td>
                    <td className="px-4 py-3.5 text-[#737B75] dark:text-[#A8B2A9] whitespace-nowrap">
                      {getDaysAgo(person.lastInteractionDate)}
                    </td>
                    <td className="px-4 py-3.5 text-[#737B75] dark:text-[#A8B2A9]">{person.cadence}</td>
                    <td className="px-4 py-3.5 font-mono tabular-nums text-[#202723] dark:text-[#F1F2EC]">
                      {person.projectIds?.length || 0}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <ArrowRight className="w-3.5 h-3.5 text-[#737B75] inline stroke-[1.8]" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
