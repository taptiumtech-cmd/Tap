import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { RelationshipSlider, getScoreColor } from '../common/RelationshipSlider';
import {
  ArrowLeft,
  Mail,
  Phone,
  MessageSquare,
  Globe,
  Linkedin,
  Twitter,
  Plus,
  Clock,
  FolderKanban,
  Lightbulb,
  Share2,
  Trash2,
  Edit,
  HeartHandshake,
  CheckCircle,
  Building2,
  MapPin,
  Calendar,
  Sparkles,
  Shield,
  Briefcase,
  Search,
  X,
  UserCheck,
  Cake,
} from 'lucide-react';

interface PersonDetailProps {
  personId: string;
  onBack: () => void;
}

export const PersonDetail: React.FC<PersonDetailProps> = ({ personId, onBack }) => {
  const {
    people,
    projects,
    organizations,
    interactions,
    opportunities,
    introductions,
    updateRelationshipScore,
    updatePerson,
    deletePerson,
    openModal,
    setSelectedPersonId,
    setSelectedProjectId,
    setActiveTab,
    addPersonToProject,
    updateProjectTeamMember,
    removePersonFromProject,
    claimOrLinkPersonAccount,
  } = useNetwork();

  const person = people.find((p) => p.id === personId);
  const [activeTab, setActiveDetailTab] = useState<'profile' | 'value' | 'network' | 'timeline' | 'opportunities'>('profile');

  // Assign to Project modal states (Section 1, 2, 3)
  const [showAssignProjectModal, setShowAssignProjectModal] = useState(false);
  const [assignProjectTab, setAssignProjectTab] = useState<'existing' | 'new'>('existing');
  const [selectedProjectIdToAssign, setSelectedProjectIdToAssign] = useState<string | null>(null);
  const [assignRole, setAddProjectRole] = useState('');
  const [assignResponsibilities, setAssignResponsibilities] = useState('');
  const [assignProjectSearch, setAssignProjectSearch] = useState('');

  // Claim/Link Account modal state (Section 14, 15, 16)
  const [showClaimAccountModal, setShowClaimAccountModal] = useState(false);
  const [claimEmail, setClaimEmail] = useState('');

  if (!person) {
    return (
      <div className="p-8 text-center space-y-3">
        <div className="text-sm font-semibold text-neutral-900 dark:text-white">Contact not found</div>
        <button
          onClick={onBack}
          className="px-3 py-1.5 bg-neutral-900 text-white rounded text-xs"
        >
          Return to People
        </button>
      </div>
    );
  }

  // Filter related entities
  const personInteractions = interactions.filter((i) => i.personId === person.id);
  const personProjects = projects.filter(
    (proj) => person.projectIds?.includes(proj.id) || proj.teamMembers?.some((tm) => tm.personId === person.id)
  );
  const personOrgs = organizations.filter((org) => person.organizationIds?.includes(org.id));
  const personOpportunities = opportunities.filter((opp) => opp.relatedPersonId === person.id);
  const personIntroductions = introductions.filter(
    (intro) => intro.personAId === person.id || intro.personBId === person.id
  );

  // Network connections (who they know)
  const knownPeople = people.filter((p) => person.knownPersonIds?.includes(p.id));

  const handleScoreChange = (newScore: number) => {
    updateRelationshipScore(person.id, newScore, 'Updated via profile slider');
  };

  const handleCollabScoreChange = (newScore: number) => {
    updatePerson(person.id, { collaborationPotential: newScore });
  };

  const handleDelete = () => {
    if (window.confirm(`Are you sure you want to delete ${person.fullName}? This action cannot be undone.`)) {
      deletePerson(person.id);
      onBack();
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Back button */}
      <div>
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to People</span>
        </button>
      </div>

      {/* Main Header Profile Card */}
      <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          {/* Identity & Basic Info */}
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-[#F0EFEA] dark:bg-[#1B211D] flex items-center justify-center overflow-hidden font-bold text-xl shrink-0 ring-1 ring-[#E6E5DF] dark:ring-[#354139]">
              {person.photo ? (
                <img src={person.photo} alt={person.fullName} className="w-full h-full object-cover" />
              ) : (
                <span className="font-serif text-[#244B3B] dark:text-[#A9D1B4]">
                  {person.fullName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl md:text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC]">
                  {person.fullName}
                </h1>
                {person.nickname && (
                  <span className="text-xs text-[#737B75] dark:text-[#A8B2A9]">({person.nickname})</span>
                )}
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#F0EFEA] dark:bg-[#1B211D] text-[#737B75] dark:text-[#A8B2A9] font-medium border border-[#E6E5DF] dark:border-[#354139]">
                  {person.relationshipStatus}
                </span>

                {/* Account Status Badge & Link Action */}
                {person.accountStatus === 'Linked Account' ? (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-[#E6EEE7] dark:bg-[#2A3A30] text-[#244B3B] dark:text-[#A9D1B4] border border-[#527563]/30 dark:border-[#6F987E]/40 font-medium"
                    title="Linked to verified user account. Private notes and relationship scores remain private."
                  >
                    <Shield className="w-3 h-3 text-[#244B3B] dark:text-[#A9D1B4]" />
                    <span>Linked Account</span>
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      setClaimEmail(person.email || '');
                      setShowClaimAccountModal(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-[#F0EFEA] dark:bg-[#1B211D] text-[#737B75] dark:text-[#A8B2A9] hover:text-[#202723] dark:hover:text-[#F1F2EC] border border-[#E6E5DF] dark:border-[#354139] font-medium transition-colors"
                    title="Account status: Private Record. Click to link or claim user profile."
                  >
                    <Shield className="w-3 h-3 text-[#737B75]" />
                    <span>Private Record · Connect Account</span>
                  </button>
                )}
              </div>

              <div className="text-sm font-medium text-[#737B75] dark:text-[#A8B2A9]">
                {person.profession} · <span className="text-[#202723] dark:text-[#F1F2EC] font-semibold">{person.company}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500 pt-0.5">
                {person.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{person.location}</span>
                  </span>
                )}
                <span>· Industry: {person.industry}</span>
                <span>· Cadence: {person.cadence}</span>
                {person.birthday && (
                  <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                    <Cake className="w-3.5 h-3.5" />
                    <span>Birthday: {person.birthday}</span>
                  </span>
                )}
              </div>

              {/* Contact Icons */}
              <div className="flex items-center gap-3 pt-2 text-neutral-500 dark:text-neutral-400">
                {person.email && (
                  <a
                    href={`mailto:${person.email}`}
                    className="hover:text-neutral-900 dark:hover:text-white p-1"
                    title={`Email ${person.email}`}
                  >
                    <Mail className="w-4 h-4" />
                  </a>
                )}
                {person.phone && (
                  <a
                    href={`tel:${person.phone}`}
                    className="hover:text-neutral-900 dark:hover:text-white p-1"
                    title={`Call ${person.phone}`}
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}
                {person.whatsapp && (
                  <a
                    href={`https://wa.me/${person.whatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-emerald-500 p-1"
                    title="WhatsApp"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </a>
                )}
                {person.linkedin && (
                  <a
                    href={/^https?:\/\//i.test(person.linkedin) ? person.linkedin : undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-blue-500 p-1"
                    title="LinkedIn"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                )}
                {person.twitter && (
                  <a
                    href={`https://twitter.com/${person.twitter.replace('@', '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-neutral-900 dark:hover:text-white p-1"
                    title="X / Twitter"
                  >
                    <Twitter className="w-4 h-4" />
                  </a>
                )}
                {person.website && (
                  <a
                    href={/^https?:\/\//i.test(person.website) ? person.website : undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-neutral-900 dark:hover:text-white p-1"
                    title="Website"
                  >
                    <Globe className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => openModal('ADD_INTERACTION', { personId: person.id })}
              className="px-3.5 py-2 bg-[#244B3B] hover:bg-[#1B3A2E] text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center gap-1.5 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Interaction</span>
            </button>
            <button
              onClick={() => openModal('EDIT_PERSON', { person })}
              className="px-3.5 py-2 bg-[#F0EFEA] hover:bg-[#e6e5df] dark:bg-[#1B211D] dark:hover:bg-[#26312a] text-[#202723] dark:text-[#F1F2EC] text-xs font-medium rounded-xl border border-[#E6E5DF] dark:border-[#354139] transition-colors flex items-center gap-1.5"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
            <button
              onClick={handleDelete}
              className="p-2 text-[#737B75] hover:text-red-500 rounded-xl transition-colors hover:bg-[#F0EFEA] dark:hover:bg-[#1B211D]"
              title="Delete Person"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sliders Grid: Relationship Strength (1-10) & Collaboration Potential (1-10) */}
        <div className="mt-6 pt-6 border-t border-[#E6E5DF] dark:border-[#354139] grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Critical Feature: Relationship Slider (1-10) */}
          <div className="p-4 bg-[#F6F5F1] dark:bg-[#1B211D] rounded-xl border border-[#E6E5DF] dark:border-[#354139]">
            <RelationshipSlider
              value={person.relationshipScore}
              onChange={handleScoreChange}
              showHistory={true}
              history={person.scoreHistory}
            />
          </div>

          {/* Separate Dimension: Collaboration Potential (1-10) */}
          <div className="p-4 bg-[#F6F5F1] dark:bg-[#1B211D] rounded-xl border border-[#E6E5DF] dark:border-[#354139] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-[#737B75] dark:text-[#A8B2A9]">
                  Collaboration Potential
                </span>
                <span className="text-xs text-[#737B75]/70 dark:text-[#A8B2A9]/70 block">
                  (Independent of personal relationship)
                </span>
              </div>
              <div className="font-mono text-sm font-bold tabular-nums text-[#202723] dark:text-[#F1F2EC]">
                {person.collaborationPotential} / 10
              </div>
            </div>

            <input
              type="range"
              min="1"
              max="10"
              step="1"
              value={person.collaborationPotential}
              onChange={(e) => handleCollabScoreChange(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-[#E6E5DF] dark:bg-[#354139] rounded-lg appearance-none cursor-pointer accent-[#244B3B] dark:accent-[#A9D1B4]"
            />

            <div className="flex items-center justify-between gap-1 pt-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => handleCollabScoreChange(score)}
                  className={`flex-1 py-1 text-xs font-mono tabular-nums font-medium rounded-lg transition-all ${
                    score === person.collaborationPotential
                      ? 'bg-[#244B3B] text-white dark:bg-[#A9D1B4] dark:text-[#151916] shadow-2xs font-bold'
                      : 'bg-[#F0EFEA] dark:bg-[#151916] text-[#737B75] dark:text-[#A8B2A9] hover:bg-[#e6e5df]'
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-1.5 border-b border-[#E6E5DF] dark:border-[#354139] overflow-x-auto pb-1 text-xs no-scrollbar">
        {[
          { id: 'profile', label: 'Intelligence Profile' },
          { id: 'value', label: 'Value Exchange' },
          { id: 'network', label: `Network & Projects (${knownPeople.length + personProjects.length})` },
          { id: 'timeline', label: `Timeline & History (${personInteractions.length})` },
          { id: 'opportunities', label: `Opportunities (${personOpportunities.length + personIntroductions.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveDetailTab(tab.id as any)}
            className={`px-3.5 py-2 rounded-xl font-medium transition-colors whitespace-nowrap text-xs ${
              activeTab === tab.id
                ? 'bg-[#E6EEE7] dark:bg-[#2A3A30] text-[#244B3B] dark:text-[#A9D1B4] font-semibold'
                : 'text-[#737B75] dark:text-[#A8B2A9] hover:bg-[#F0EFEA] dark:hover:bg-[#1B211D] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Intelligence Profile */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Who They Are */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Who They Are
            </h3>
            <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {person.whoTheyAre?.background || 'No background recorded.'}
            </p>
            {person.education && person.education.length > 0 && (
              <div className="text-xs pt-1">
                <span className="font-semibold text-neutral-500">Education:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">{person.education.join(', ')}</span>
              </div>
            )}
            {person.whoTheyAre?.communities && person.whoTheyAre.communities.length > 0 && (
              <div className="text-xs pt-1">
                <span className="font-semibold text-neutral-500">Communities:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">
                  {person.whoTheyAre.communities.join(' · ')}
                </span>
              </div>
            )}
            {person.languages && person.languages.length > 0 && (
              <div className="text-xs pt-1">
                <span className="font-semibold text-neutral-500">Languages:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">{person.languages.join(', ')}</span>
              </div>
            )}
          </div>

          {/* What They Care About */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              What They Care About
            </h3>
            {person.whatTheyCareAbout?.ambitions && (
              <div className="text-xs">
                <span className="font-semibold text-neutral-500">Ambitions:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">{person.whatTheyCareAbout.ambitions}</span>
              </div>
            )}
            {person.whatTheyCareAbout?.interests && person.whatTheyCareAbout.interests.length > 0 && (
              <div className="text-xs">
                <span className="font-semibold text-neutral-500">Interests & Hobbies:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">
                  {person.whatTheyCareAbout.interests.concat(person.whatTheyCareAbout.hobbies || []).join(', ')}
                </span>
              </div>
            )}
            {person.whatTheyCareAbout?.causes && person.whatTheyCareAbout.causes.length > 0 && (
              <div className="text-xs">
                <span className="font-semibold text-neutral-500">Causes:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">
                  {person.whatTheyCareAbout.causes.join(', ')}
                </span>
              </div>
            )}
            {person.whatTheyCareAbout?.frequentTopics && person.whatTheyCareAbout.frequentTopics.length > 0 && (
              <div className="text-xs">
                <span className="font-semibold text-neutral-500">Frequent Topics of Discussion:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">
                  {person.whatTheyCareAbout.frequentTopics.join(' · ')}
                </span>
              </div>
            )}
          </div>

          {/* What They're Good At */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              What They're Good At
            </h3>
            <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {person.whatTheyreGoodAt?.skillsSummary || 'No summary provided.'}
            </p>
            {person.whatTheyreGoodAt?.uniqueCapabilities && person.whatTheyreGoodAt.uniqueCapabilities.length > 0 && (
              <div className="text-xs">
                <span className="font-semibold text-neutral-500">Unique Capabilities:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">
                  {person.whatTheyreGoodAt.uniqueCapabilities.join('; ')}
                </span>
              </div>
            )}
            {person.whatTheyreGoodAt?.problemsTheyCanSolve && person.whatTheyreGoodAt.problemsTheyCanSolve.length > 0 && (
              <div className="text-xs">
                <span className="font-semibold text-neutral-500">Problems They Can Solve:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">
                  {person.whatTheyreGoodAt.problemsTheyCanSolve.join('; ')}
                </span>
              </div>
            )}
            {person.skills && (
              <div className="flex flex-wrap gap-1 pt-1">
                {person.skills.map((s, i) => (
                  <span
                    key={i}
                    className="text-[11px] px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-mono"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* What They're Building */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              What They're Building
            </h3>
            {person.whatTheyreBuilding?.currentProjects && person.whatTheyreBuilding.currentProjects.length > 0 && (
              <div className="text-xs">
                <span className="font-semibold text-neutral-500">Current Projects:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">
                  {person.whatTheyreBuilding.currentProjects.join(', ')}
                </span>
              </div>
            )}
            {person.whatTheyreBuilding?.startups && person.whatTheyreBuilding.startups.length > 0 && (
              <div className="text-xs">
                <span className="font-semibold text-neutral-500">Startups & Ventures:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">
                  {person.whatTheyreBuilding.startups.join(', ')}
                </span>
              </div>
            )}
            {person.whatTheyreBuilding?.goals && person.whatTheyreBuilding.goals.length > 0 && (
              <div className="text-xs">
                <span className="font-semibold text-neutral-500">Milestones & Goals:</span>{' '}
                <span className="text-neutral-700 dark:text-neutral-300">
                  {person.whatTheyreBuilding.goals.join('; ')}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Value Exchange */}
      {activeTab === 'value' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* How I can help them */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <HeartHandshake className="w-5 h-5" />
              <h3 className="text-sm font-bold tracking-tight">
                How I Can Help Them ("Give Value First")
              </h3>
            </div>
            <p className="text-xs text-neutral-500">
              Things you can provide, people you can introduce, knowledge you can share to build trust.
            </p>

            <div className="space-y-3 text-xs">
              {person.howICanHelpThem?.introductionsICanMake && person.howICanHelpThem.introductionsICanMake.length > 0 && (
                <div>
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Introductions I Can Make:
                  </span>
                  <ul className="list-disc pl-4 space-y-0.5 text-neutral-600 dark:text-neutral-400">
                    {person.howICanHelpThem.introductionsICanMake.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {person.howICanHelpThem?.resourcesICanProvide && person.howICanHelpThem.resourcesICanProvide.length > 0 && (
                <div>
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Resources I Can Provide:
                  </span>
                  <ul className="list-disc pl-4 space-y-0.5 text-neutral-600 dark:text-neutral-400">
                    {person.howICanHelpThem.resourcesICanProvide.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {person.howICanHelpThem?.notes && (
                <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl text-neutral-600 dark:text-neutral-400">
                  <span className="font-semibold block mb-0.5">Notes:</span>
                  {person.howICanHelpThem.notes}
                </div>
              )}
            </div>
          </div>

          {/* How they can help me */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <Sparkles className="w-5 h-5" />
              <h3 className="text-sm font-bold tracking-tight">
                How They Can Help Me
              </h3>
            </div>
            <p className="text-xs text-neutral-500">
              Unique capabilities, connections, resources, or knowledge they bring to your ecosystem.
            </p>

            <div className="space-y-3 text-xs">
              {person.howTheyCanHelpMe?.skillsTheyCanProvide && person.howTheyCanHelpMe.skillsTheyCanProvide.length > 0 && (
                <div>
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Skills They Can Provide:
                  </span>
                  <ul className="list-disc pl-4 space-y-0.5 text-neutral-600 dark:text-neutral-400">
                    {person.howTheyCanHelpMe.skillsTheyCanProvide.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {person.howTheyCanHelpMe?.connectionsTheyCanMake && person.howTheyCanHelpMe.connectionsTheyCanMake.length > 0 && (
                <div>
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Connections They Can Make:
                  </span>
                  <ul className="list-disc pl-4 space-y-0.5 text-neutral-600 dark:text-neutral-400">
                    {person.howTheyCanHelpMe.connectionsTheyCanMake.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {person.howTheyCanHelpMe?.notes && (
                <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl text-neutral-600 dark:text-neutral-400">
                  <span className="font-semibold block mb-0.5">Notes:</span>
                  {person.howTheyCanHelpMe.notes}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Their Network & Projects */}
      {activeTab === 'network' && (
        <div className="space-y-6">
          {/* Their Network (Who They Know) */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                  Their Network (Who {person.fullName.split(' ')[0]} Knows)
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Second-degree connection pathfinders & mutual relationships
                </p>
              </div>
            </div>

            {knownPeople.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-400">
                No direct connections recorded yet for this person.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {knownPeople.map((kp) => (
                  <button
                    key={kp.id}
                    onClick={() => setSelectedPersonId(kp.id)}
                    className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 text-left hover:border-neutral-400 transition-all flex items-center gap-3"
                  >
                    <div className="w-9 h-9 rounded-full bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                      {kp.photo ? (
                        <img src={kp.photo} alt={kp.fullName} className="w-full h-full object-cover" />
                      ) : (
                        kp.fullName.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                        {kp.fullName}
                      </div>
                      <div className="text-[11px] text-neutral-500 truncate">
                        {kp.profession} · {kp.company}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Connected Projects (Section 1, 2, 3, 11) */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <FolderKanban className="w-4 h-4 text-neutral-500" />
                  <span>Connected Projects ({personProjects.length})</span>
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Ventures and projects where {person.fullName.split(' ')[0]} is an active or previous contributor
                </p>
              </div>

              <button
                onClick={() => {
                  setSelectedProjectIdToAssign(null);
                  setAddProjectRole(person.profession || 'Collaborator');
                  setAssignResponsibilities('');
                  setAssignProjectSearch('');
                  setAssignProjectTab('existing');
                  setShowAssignProjectModal(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-xs self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Project</span>
              </button>
            </div>

            {personProjects.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl space-y-3">
                <div className="text-xs text-neutral-400">
                  Not attached to any active projects yet.
                </div>
                <button
                  onClick={() => {
                    setSelectedProjectIdToAssign(null);
                    setAddProjectRole(person.profession || 'Collaborator');
                    setAssignResponsibilities('');
                    setAssignProjectSearch('');
                    setAssignProjectTab('existing');
                    setShowAssignProjectModal(true);
                  }}
                  className="px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-medium rounded-lg hover:bg-neutral-200 transition-colors"
                >
                  + Add to Existing Project
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {personProjects.map((proj) => {
                  const teamMember = proj.teamMembers?.find((tm) => tm.personId === person.id);
                  return (
                    <div
                      key={proj.id}
                      className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 hover:border-neutral-400 transition-all flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            onClick={() => {
                              setSelectedProjectId(proj.id);
                              setActiveTab('projects');
                            }}
                            className="text-xs font-bold text-neutral-900 dark:text-white hover:underline text-left"
                          >
                            {proj.name}
                          </button>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-medium shrink-0 border border-neutral-200/60 dark:border-neutral-600">
                            {proj.status}
                          </span>
                        </div>

                        {/* Project-specific role (Section 11) */}
                        <div className="flex items-center gap-1.5 text-xs text-neutral-800 dark:text-neutral-200">
                          <Briefcase className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          <span className="font-semibold">{teamMember?.role || 'Collaborator'}</span>
                        </div>

                        {/* Project-specific responsibilities */}
                        {teamMember?.responsibilities && (
                          <p className="text-[11px] text-neutral-600 dark:text-neutral-400 italic line-clamp-2">
                            "{teamMember.responsibilities}"
                          </p>
                        )}

                        <p className="text-xs text-neutral-500 line-clamp-2">
                          {proj.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-neutral-200/60 dark:border-neutral-700/60 flex items-center justify-between">
                        <button
                          onClick={() => {
                            setSelectedProjectId(proj.id);
                            setActiveTab('projects');
                          }}
                          className="text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white inline-flex items-center gap-1"
                        >
                          <span>View Project</span>
                          <ArrowLeft className="w-3 h-3 rotate-180" />
                        </button>

                        <button
                          onClick={() => {
                            if (window.confirm(`Remove ${person.fullName} from ${proj.name}?`)) {
                              removePersonFromProject(proj.id, person.id);
                            }
                          }}
                          className="text-[11px] text-neutral-400 hover:text-red-500 transition-colors"
                          title="Unassign from project"
                        >
                          Unassign
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Interaction Timeline */}
      {activeTab === 'timeline' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
              Interaction Timeline & Relationship History
            </h3>
            <button
              onClick={() => openModal('ADD_INTERACTION', { personId: person.id })}
              className="text-xs font-semibold px-2.5 py-1 bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 rounded-md"
            >
              + Log Interaction
            </button>
          </div>

          {personInteractions.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-400">
              No interactions logged yet with {person.fullName}.
            </div>
          ) : (
            <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-neutral-200 dark:before:bg-neutral-800">
              {personInteractions.map((int) => (
                <div key={int.id} className="relative space-y-1">
                  <div className="absolute -left-[27px] top-0.5 w-3 h-3 rounded-full bg-neutral-900 dark:bg-white border-2 border-white dark:border-neutral-900" />
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-neutral-400 tabular-nums">{int.date}</span>
                    <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                      {int.type}
                    </span>
                    {int.location && (
                      <span className="text-xs text-neutral-400">· {int.location}</span>
                    )}
                  </div>
                  <div className="text-xs font-medium text-neutral-900 dark:text-white">
                    {int.summary}
                  </div>
                  {int.notes && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {int.notes}
                    </p>
                  )}
                  {int.outcome && (
                    <div className="text-[11px] text-teal-600 dark:text-teal-400">
                      Outcome: {int.outcome}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Opportunities & Introductions */}
      {activeTab === 'opportunities' && (
        <div className="space-y-6">
          {/* Opportunities */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                Opportunities Involving {person.fullName.split(' ')[0]}
              </h3>
              <button
                onClick={() => openModal('ADD_OPPORTUNITY', { relatedPersonId: person.id })}
                className="text-xs font-semibold text-teal-600 dark:text-teal-400"
              >
                + New Opportunity
              </button>
            </div>

            {personOpportunities.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-400">
                No active opportunities mapped to this person.
              </div>
            ) : (
              <div className="space-y-3">
                {personOpportunities.map((opp) => (
                  <div
                    key={opp.id}
                    className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs font-bold text-neutral-900 dark:text-white">
                        {opp.name}
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">{opp.description}</p>
                      {opp.nextAction && (
                        <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                          Next Action: {opp.nextAction}
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-neutral-700 font-medium shrink-0">
                      {opp.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Introductions */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                Introductions Connected
              </h3>
              <button
                onClick={() => openModal('ADD_INTRODUCTION', { personAId: person.id })}
                className="text-xs font-semibold text-teal-600 dark:text-teal-400"
              >
                + Make Introduction
              </button>
            </div>

            {personIntroductions.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-400">
                No active introductions mapped.
              </div>
            ) : (
              <div className="space-y-3">
                {personIntroductions.map((intro) => {
                  const personA = people.find((p) => p.id === intro.personAId);
                  const personB = people.find((p) => p.id === intro.personBId);
                  return (
                    <div
                      key={intro.id}
                      className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 flex items-start justify-between gap-4"
                    >
                      <div>
                        <div className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                          <span>{personA?.fullName}</span>
                          <span className="text-neutral-400">↔</span>
                          <span>{personB?.fullName}</span>
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5">{intro.reason}</p>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-neutral-700 font-medium shrink-0">
                        {intro.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ASSIGN PERSON TO PROJECT (Requirements 1, 2, 3)                     */}
      {/* ========================================================================= */}
      {showAssignProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                  Add {person.fullName} to Project
                </h3>
                <p className="text-xs text-neutral-500">
                  Connect this person to an existing venture or initialize a new project
                </p>
              </div>
              <button
                onClick={() => setShowAssignProjectModal(false)}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs for Add to Existing Project vs Create New Project */}
            <div className="flex border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 px-6">
              <button
                onClick={() => setAssignProjectTab('existing')}
                className={`py-2.5 px-3 text-xs font-semibold border-b-2 transition-colors ${
                  assignProjectTab === 'existing'
                    ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                1. Add to Existing Project
              </button>
              <button
                onClick={() => setAssignProjectTab('new')}
                className={`py-2.5 px-3 text-xs font-semibold border-b-2 transition-colors ${
                  assignProjectTab === 'new'
                    ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                2. Create New Project
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {assignProjectTab === 'existing' ? (
                <div className="space-y-4">
                  {/* Search Existing Projects */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={assignProjectSearch}
                      onChange={(e) => setAssignProjectSearch(e.target.value)}
                      placeholder="Search existing projects by name, industry, or description..."
                      className="w-full pl-9 pr-4 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                    />
                  </div>

                  {/* Projects List */}
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {projects
                      .filter((p) => {
                        if (!assignProjectSearch.trim()) return true;
                        const q = assignProjectSearch.toLowerCase();
                        return (
                          p.name.toLowerCase().includes(q) ||
                          p.industry.toLowerCase().includes(q) ||
                          p.description.toLowerCase().includes(q)
                        );
                      })
                      .map((proj) => {
                        const isAlreadyAssigned =
                          proj.teamMembers?.some((tm) => tm.personId === person.id) ||
                          person.projectIds?.includes(proj.id);
                        const isSelected = selectedProjectIdToAssign === proj.id;

                        return (
                          <div
                            key={proj.id}
                            onClick={() => {
                              if (!isAlreadyAssigned) {
                                setSelectedProjectIdToAssign(proj.id);
                              }
                            }}
                            className={`p-3.5 rounded-xl border transition-all ${
                              isAlreadyAssigned
                                ? 'bg-neutral-50/60 dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-800 cursor-default'
                                : isSelected
                                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-xs cursor-pointer'
                                : 'bg-white dark:bg-neutral-800/80 border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-bold text-xs flex items-center gap-2">
                                  <span>{proj.name}</span>
                                  <span
                                    className={`text-[10px] px-1.5 py-0.2 rounded font-normal ${
                                      isSelected
                                        ? 'bg-white/20 text-white dark:bg-neutral-900/20 dark:text-neutral-900'
                                        : 'bg-neutral-100 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-400'
                                    }`}
                                  >
                                    {proj.status}
                                  </span>
                                </div>
                                <div
                                  className={`text-[11px] truncate mt-0.5 ${
                                    isSelected
                                      ? 'text-neutral-300 dark:text-neutral-600'
                                      : 'text-neutral-500'
                                  }`}
                                >
                                  {proj.industry} · {proj.description}
                                </div>
                              </div>

                              {isAlreadyAssigned ? (
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                    <CheckCircle className="w-3.5 h-3.5" />
                                    <span>Already connected to this project</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setShowAssignProjectModal(false);
                                      setSelectedProjectId(proj.id);
                                      setActiveTab('projects');
                                    }}
                                    className="px-2 py-0.5 rounded text-[11px] bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 text-neutral-800 dark:text-neutral-200"
                                  >
                                    View Project
                                  </button>
                                </div>
                              ) : (
                                isSelected && (
                                  <span className="text-xs px-2 py-0.5 rounded bg-emerald-500 text-white font-semibold">
                                    Selected
                                  </span>
                                )
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {/* Assignment Parameters */}
                  {selectedProjectIdToAssign && (
                    <div className="p-4 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200/80 dark:border-neutral-700 space-y-3 animate-in fade-in duration-100">
                      <div className="font-semibold text-xs text-neutral-900 dark:text-white">
                        Assignment Details for {projects.find((p) => p.id === selectedProjectIdToAssign)?.name}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-neutral-500 mb-1 font-medium">
                            Role within this project *
                          </label>
                          <input
                            type="text"
                            required
                            value={assignRole}
                            onChange={(e) => setAddProjectRole(e.target.value)}
                            placeholder="e.g. Technical Advisor, Architect, Developer, Founder"
                            className="w-full px-3 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-neutral-500 mb-1 font-medium">
                            What they'll be doing (Responsibilities)
                          </label>
                          <input
                            type="text"
                            value={assignResponsibilities}
                            onChange={(e) => setAssignResponsibilities(e.target.value)}
                            placeholder="e.g. Lead spatial mesh algorithm and code audits"
                            className="w-full px-3 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                    <button
                      type="button"
                      onClick={() => setShowAssignProjectModal(false)}
                      className="px-3 py-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!selectedProjectIdToAssign}
                      onClick={() => {
                        if (!selectedProjectIdToAssign) return;
                        addPersonToProject(selectedProjectIdToAssign, {
                          personId: person.id,
                          role: assignRole.trim() || person.profession || 'Collaborator',
                          responsibilities: assignResponsibilities.trim(),
                          dateAdded: new Date().toISOString().split('T')[0],
                          status: 'Active',
                        });
                        setShowAssignProjectModal(false);
                      }}
                      className="px-4 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-lg font-semibold disabled:opacity-50 transition-colors"
                    >
                      Assign to Project
                    </button>
                  </div>
                </div>
              ) : (
                /* Tab 2: Create New Project */
                <div className="p-4 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-neutral-200/80 dark:border-neutral-700 space-y-4 text-center">
                  <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto text-neutral-700 dark:text-neutral-300">
                    <FolderKanban className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-neutral-900 dark:text-white">
                      Create New Project for {person.fullName}
                    </h4>
                    <p className="text-xs text-neutral-500 max-w-md mx-auto">
                      This will open the project creation workflow and automatically connect {person.fullName} as an initial team member.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAssignProjectModal(false);
                      openModal('ADD_PROJECT', {
                        defaultPersonId: person.id,
                        defaultPersonName: person.fullName,
                        stayInPerson: true,
                      });
                    }}
                    className="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-lg font-semibold inline-flex items-center gap-1.5 shadow-xs hover:bg-neutral-800 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create New Project</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CLAIM / LINK USER ACCOUNT (Sections 14, 15, 16)                     */}
      {/* ========================================================================= */}
      {showClaimAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-neutral-900 dark:text-white">
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">
                  Connect / Link User Account
                </h3>
                <div className="text-xs text-neutral-500">
                  {person.fullName}
                </div>
              </div>
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              When a manually created contact joins or claims their account, link their profile to synchronize shared contact data.
              <br /><br />
              <strong className="text-neutral-900 dark:text-white">Privacy Guarantee:</strong> All past interactions, project attachments, and network associations remain intact. Your private relationship scores, notes, and private observations will <span className="underline">never</span> be exposed to the connected user.
            </p>

            <div>
              <label className="block text-neutral-500 mb-1 font-medium text-xs">
                User Account Email
              </label>
              <input
                type="email"
                value={claimEmail}
                onChange={(e) => setClaimEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setShowClaimAccountModal(false)}
                className="px-3 py-1.5 text-xs text-neutral-500"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  claimOrLinkPersonAccount(person.id, claimEmail);
                  setShowClaimAccountModal(false);
                }}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                Confirm & Link Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
