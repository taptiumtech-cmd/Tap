import React, { useState, useMemo } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { Organization, OrganizationMembership, Person } from '../../types';
import {
  Building2,
  Plus,
  Search,
  MapPin,
  Globe,
  Users,
  ExternalLink,
  ArrowLeft,
  Trash2,
  Edit,
  UserPlus,
  Calendar,
  Briefcase,
  FolderKanban,
  Check,
  X,
  Mail,
  Phone,
  Linkedin,
  Shield,
  Clock,
  AlertCircle,
  Tag,
  ArrowRight,
} from 'lucide-react';

export const ROLE_SUGGESTIONS = [
  'Founder',
  'Co-Founder',
  'CEO',
  'Director',
  'Architect',
  'Engineer',
  'Developer',
  'Designer',
  'Project Manager',
  'Consultant',
  'Advisor',
  'Investor',
  'Partner',
  'Employee',
  'Intern',
  'Contractor',
  'Other',
];

export const OrganizationsView: React.FC = () => {
  const {
    organizations,
    people,
    projects,
    organizationMemberships,
    selectedOrganizationId,
    setSelectedOrganizationId,
    openModal,
    setSelectedPersonId,
    setSelectedProjectId,
    setActiveTab,
    addPersonToOrganization,
    updateOrganizationRole,
    removePersonFromOrganization,
    deleteOrganization,
  } = useNetwork();

  // Search state for main organization directory
  const [directorySearch, setDirectorySearch] = useState('');

  // Search and filter state within an organization profile
  const [peopleSearch, setPeopleSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Current' | 'Former' | 'Advisor' | 'Board'>('All');

  // Modals inside Organization Profile
  const [showAddExistingModal, setShowAddExistingModal] = useState(false);
  const [selectedPersonToAdd, setSelectedPersonToAdd] = useState<Person | null>(null);
  const [addPersonRole, setAddPersonRole] = useState('');
  const [addPersonStatus, setAddPersonStatus] = useState<'Current' | 'Former' | 'Advisor' | 'Board'>('Current');
  const [addPersonStartDate, setAddPersonStartDate] = useState('');
  const [addPersonEndDate, setAddPersonEndDate] = useState('');
  const [addPersonNotes, setAddPersonNotes] = useState('');
  const [modalPersonSearch, setModalPersonSearch] = useState('');

  // Editing existing affiliation
  const [editingMembership, setEditingMembership] = useState<{
    membership: OrganizationMembership;
    person: Person;
  } | null>(null);
  const [editRole, setEditRole] = useState('');
  const [editStatus, setEditStatus] = useState<'Current' | 'Former' | 'Advisor' | 'Board'>('Current');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Unlink / Remove confirmation dialog
  const [removingMembership, setRemovingMembership] = useState<{
    membership: OrganizationMembership;
    person: Person;
  } | null>(null);

  // Contextual Person Detail Window inside Organization (Section 8)
  const [contextualPerson, setContextualPerson] = useState<{
    membership: OrganizationMembership;
    person: Person;
  } | null>(null);

  // Delete Organization confirmation dialog
  const [showDeleteOrgConfirm, setShowDeleteOrgConfirm] = useState(false);

  // Active Organization (if viewing profile)
  const activeOrganization = useMemo(() => {
    if (!selectedOrganizationId) return null;
    return organizations.find((o) => o.id === selectedOrganizationId) || null;
  }, [selectedOrganizationId, organizations]);

  // Combined linked people for the active organization
  // Stored in organizationMemberships and synced with people
  const linkedPeopleData = useMemo(() => {
    if (!activeOrganization) return [];

    // Map memberships for this organization
    const orgMemberships = organizationMemberships.filter(
      (m) => m.organizationId === activeOrganization.id
    );

    const result: { membership: OrganizationMembership; person: Person }[] = [];
    const processedPersonIds = new Set<string>();

    orgMemberships.forEach((m) => {
      const p = people.find((item) => item.id === m.personId);
      if (p) {
        result.push({ membership: m, person: p });
        processedPersonIds.add(p.id);
      }
    });

    // Also support any person who has activeOrganization.id in their organizationIds but no membership row yet
    people.forEach((p) => {
      if (!processedPersonIds.has(p.id)) {
        if (p.organizationIds?.includes(activeOrganization.id)) {
          const virtualMem: OrganizationMembership = {
            id: `virtual-${p.id}-${activeOrganization.id}`,
            personId: p.id,
            organizationId: activeOrganization.id,
            role: p.jobTitle || p.profession || 'Member',
            status: 'Current',
            createdAt: p.createdAt || new Date().toISOString(),
          };
          result.push({ membership: virtualMem, person: p });
          processedPersonIds.add(p.id);
        }
      }
    });

    return result;
  }, [activeOrganization, organizationMemberships, people]);

  // Filtered linked people within active organization profile
  const filteredLinkedPeople = useMemo(() => {
    return linkedPeopleData.filter(({ person, membership }) => {
      // Status filter
      if (statusFilter !== 'All') {
        if ((membership.status || 'Current') !== statusFilter) return false;
      }

      // Query filter
      if (peopleSearch.trim()) {
        const q = peopleSearch.toLowerCase();
        const matchesName = person.fullName.toLowerCase().includes(q);
        const matchesRole = (membership.role || '').toLowerCase().includes(q);
        const matchesProfession = (person.profession || '').toLowerCase().includes(q);
        const matchesSkills = (person.skills || []).some((s) => s.toLowerCase().includes(q));
        const matchesNotes = (membership.notes || '').toLowerCase().includes(q);
        return matchesName || matchesRole || matchesProfession || matchesSkills || matchesNotes;
      }

      return true;
    });
  }, [linkedPeopleData, peopleSearch, statusFilter]);

  // Associated projects for active organization
  const associatedProjects = useMemo(() => {
    if (!activeOrganization) return [];
    return projects.filter((pr) => pr.organizationIds?.includes(activeOrganization.id));
  }, [activeOrganization, projects]);

  // Filtered organizations list for directory view
  const filteredOrgs = useMemo(() => {
    if (!directorySearch.trim()) return organizations;
    const q = directorySearch.toLowerCase();
    return organizations.filter(
      (org) =>
        org.name.toLowerCase().includes(q) ||
        org.industry.toLowerCase().includes(q) ||
        org.description.toLowerCase().includes(q) ||
        (org.location && org.location.toLowerCase().includes(q)) ||
        (org.tags && org.tags.some((t) => t.toLowerCase().includes(q)))
    );
  }, [organizations, directorySearch]);

  // People available to add to active organization (searchable in modal)
  const existingPeopleForModal = useMemo(() => {
    if (!activeOrganization) return [];
    const linkedIds = new Set(linkedPeopleData.map((lp) => lp.person.id));

    return people.map((p) => ({
      person: p,
      isAlreadyLinked: linkedIds.has(p.id),
    })).filter(({ person }) => {
      if (!modalPersonSearch.trim()) return true;
      const q = modalPersonSearch.toLowerCase();
      return (
        person.fullName.toLowerCase().includes(q) ||
        (person.profession && person.profession.toLowerCase().includes(q)) ||
        (person.company && person.company.toLowerCase().includes(q)) ||
        (person.skills && person.skills.some((s) => s.toLowerCase().includes(q))) ||
        (person.email && person.email.toLowerCase().includes(q))
      );
    });
  }, [activeOrganization, people, linkedPeopleData, modalPersonSearch]);

  // Helper to open Add Existing Person modal
  const handleOpenAddExistingModal = () => {
    setSelectedPersonToAdd(null);
    setAddPersonRole('');
    setAddPersonStatus('Current');
    setAddPersonStartDate('');
    setAddPersonEndDate('');
    setAddPersonNotes('');
    setModalPersonSearch('');
    setShowAddExistingModal(true);
  };

  // Helper to save linked person
  const handleSaveAddExistingPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrganization || !selectedPersonToAdd) return;

    addPersonToOrganization({
      personId: selectedPersonToAdd.id,
      organizationId: activeOrganization.id,
      role: addPersonRole.trim() || selectedPersonToAdd.profession || 'Member',
      status: addPersonStatus,
      startDate: addPersonStartDate.trim() || undefined,
      endDate: addPersonEndDate.trim() || undefined,
      notes: addPersonNotes.trim() || undefined,
    });

    setShowAddExistingModal(false);
    setSelectedPersonToAdd(null);
  };

  // Helper to trigger Create New Person from inside organization
  const handleCreateNewPersonFromOrg = () => {
    if (!activeOrganization) return;
    openModal('ADD_PERSON', {
      defaultOrganizationId: activeOrganization.id,
      defaultOrganizationName: activeOrganization.name,
      defaultOrganizationIndustry: activeOrganization.industry,
      stayInOrganization: true,
    });
  };

  // Helper to open edit affiliation modal
  const handleOpenEditAffiliation = (item: { membership: OrganizationMembership; person: Person }) => {
    setEditingMembership(item);
    setEditRole(item.membership.role || item.person.profession || 'Member');
    setEditStatus(item.membership.status || 'Current');
    setEditStartDate(item.membership.startDate || '');
    setEditEndDate(item.membership.endDate || '');
    setEditNotes(item.membership.notes || '');
  };

  // Helper to save edited affiliation
  const handleSaveEditAffiliation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMembership || !activeOrganization) return;

    // If membership was virtual, add it as a real membership
    if (editingMembership.membership.id.startsWith('virtual-')) {
      addPersonToOrganization({
        personId: editingMembership.person.id,
        organizationId: activeOrganization.id,
        role: editRole.trim() || 'Member',
        status: editStatus,
        startDate: editStartDate.trim() || undefined,
        endDate: editEndDate.trim() || undefined,
        notes: editNotes.trim() || undefined,
      });
    } else {
      updateOrganizationRole(editingMembership.membership.id, {
        role: editRole.trim() || 'Member',
        status: editStatus,
        startDate: editStartDate.trim() || undefined,
        endDate: editEndDate.trim() || undefined,
        notes: editNotes.trim() || undefined,
      });
    }

    // Also update contextualPerson if it was viewing this person
    if (contextualPerson && contextualPerson.person.id === editingMembership.person.id) {
      setContextualPerson({
        person: editingMembership.person,
        membership: {
          ...editingMembership.membership,
          role: editRole.trim() || 'Member',
          status: editStatus,
          startDate: editStartDate.trim() || undefined,
          endDate: editEndDate.trim() || undefined,
          notes: editNotes.trim() || undefined,
        },
      });
    }

    setEditingMembership(null);
  };

  // Helper to confirm unlink
  const handleConfirmRemovePerson = () => {
    if (!removingMembership || !activeOrganization) return;

    if (removingMembership.membership.id.startsWith('virtual-')) {
      // Remove from person's organizationIds array directly
      removePersonFromOrganization(removingMembership.membership.id);
      // Also ensure person's organizationIds is cleaned
      const updatedIds = (removingMembership.person.organizationIds || []).filter(
        (id) => id !== activeOrganization.id
      );
      // StorageService will sync via removePersonFromOrganization
    } else {
      removePersonFromOrganization(removingMembership.membership.id);
    }

    if (contextualPerson && contextualPerson.person.id === removingMembership.person.id) {
      setContextualPerson(null);
    }

    setRemovingMembership(null);
  };

  // Helper to delete the current organization
  const handleConfirmDeleteOrganization = () => {
    if (!activeOrganization) return;
    deleteOrganization(activeOrganization.id);
    setSelectedOrganizationId(null);
    setShowDeleteOrgConfirm(false);
  };

  // Helper to get status badge style
  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'Current':
        return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'Advisor':
        return 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800';
      case 'Board':
        return 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'Former':
        return 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700';
      default:
        return 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700';
    }
  };

  // =========================================================================
  // VIEW 1: DEDICATED ORGANIZATION PROFILE (When an organization is selected)
  // =========================================================================
  if (activeOrganization) {
    const currentTeamCount = linkedPeopleData.filter(
      (lp) => (lp.membership.status || 'Current') === 'Current'
    ).length;
    const advisorCount = linkedPeopleData.filter(
      (lp) => lp.membership.status === 'Advisor' || lp.membership.status === 'Board'
    ).length;

    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-150">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={() => setSelectedOrganizationId(null)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Organizations</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                openModal('EDIT_ORGANIZATION' as any, { organization: activeOrganization })
              }
              className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-medium rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit Info</span>
            </button>
            <button
              onClick={() => setShowDeleteOrgConfirm(true)}
              className="p-1.5 text-neutral-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              title="Delete Organization"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Organization Profile Header Card */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center font-bold text-xl text-neutral-700 dark:text-neutral-300 shrink-0 shadow-xs">
                <Building2 className="w-8 h-8 text-neutral-700 dark:text-neutral-200" />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                    {activeOrganization.name}
                  </h1>
                  {activeOrganization.website && (
                    <a
                      href={/^https?:\/\//i.test(activeOrganization.website) ? activeOrganization.website : undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white underline underline-offset-2 ml-1"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>{activeOrganization.website.replace(/^https?:\/\//, '')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="inline-flex items-center gap-1 font-medium text-neutral-700 dark:text-neutral-300">
                    <Briefcase className="w-3.5 h-3.5 text-neutral-400" />
                    {activeOrganization.industry}
                  </span>
                  {activeOrganization.location && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                        {activeOrganization.location}
                      </span>
                    </>
                  )}
                </div>

                {activeOrganization.description && (
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-3xl pt-1">
                    {activeOrganization.description}
                  </p>
                )}

                {activeOrganization.tags && activeOrganization.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {activeOrganization.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-200/60 dark:border-neutral-700/60"
                      >
                        <Tag className="w-2.5 h-2.5 text-neutral-400" />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Top Quick Actions */}
            <div className="flex flex-row md:flex-col gap-2 shrink-0 self-start md:self-auto">
              <button
                onClick={handleOpenAddExistingModal}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Person</span>
              </button>
              <button
                onClick={handleCreateNewPersonFromOrg}
                className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 text-xs font-semibold rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-700/70 transition-colors"
              >
                <UserPlus className="w-4 h-4 text-neutral-500" />
                <span>+ Create New Person</span>
              </button>
            </div>
          </div>

          {/* Quick Stats Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-neutral-100 dark:border-neutral-800/80">
            <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-100 dark:border-neutral-800">
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                Total People Linked
              </div>
              <div className="text-xl font-bold text-neutral-900 dark:text-white mt-0.5">
                {linkedPeopleData.length}
              </div>
            </div>

            <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-100 dark:border-neutral-800">
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                Active / Current Team
              </div>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {currentTeamCount}
              </div>
            </div>

            <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-100 dark:border-neutral-800">
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                Advisors & Board
              </div>
              <div className="text-xl font-bold text-purple-600 dark:text-purple-400 mt-0.5">
                {advisorCount}
              </div>
            </div>

            <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-100 dark:border-neutral-800">
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                Connected Projects
              </div>
              <div className="text-xl font-bold text-neutral-900 dark:text-white mt-0.5">
                {associatedProjects.length}
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PEOPLE SECTION — CORE REQUIREMENTS SECTION 2, 3, 4, 5                     */}
        {/* ========================================================================= */}
        <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-neutral-700 dark:text-neutral-300" />
                <h2 className="text-lg font-bold tracking-tight text-neutral-900 dark:text-white">
                  People
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-semibold">
                  {linkedPeopleData.length}
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Individuals from your network connected to {activeOrganization.name} and their specific organization roles
              </p>
            </div>

            {/* People Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleOpenAddExistingModal}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Person</span>
              </button>
              <button
                onClick={handleCreateNewPersonFromOrg}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-medium rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5 text-neutral-500" />
                <span>+ Create New Person</span>
              </button>
            </div>
          </div>

          {/* People Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={peopleSearch}
                onChange={(e) => setPeopleSearch(e.target.value)}
                placeholder="Search people in this organization by name, role, or skill..."
                className="w-full pl-9 pr-4 py-1.5 bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
              {(['All', 'Current', 'Advisor', 'Board', 'Former'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors shrink-0 ${
                    statusFilter === st
                      ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* People List / Cards */}
          {filteredLinkedPeople.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl space-y-3">
              <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto text-neutral-400">
                <Users className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">
                  {linkedPeopleData.length === 0
                    ? `No people linked to ${activeOrganization.name} yet`
                    : 'No matching people found'}
                </h4>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                  {linkedPeopleData.length === 0
                    ? 'Connect existing people from your network or create a new person affiliated with this organization.'
                    : 'Try changing your search query or status filter.'}
                </p>
              </div>

              {linkedPeopleData.length === 0 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    onClick={handleOpenAddExistingModal}
                    className="px-3 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 transition-colors"
                  >
                    + Add Existing Person
                  </button>
                  <button
                    onClick={handleCreateNewPersonFromOrg}
                    className="px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-medium rounded-lg hover:bg-neutral-200 transition-colors"
                  >
                    + Create New Person
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredLinkedPeople.map(({ person, membership }) => (
                <div
                  key={membership.id}
                  className="bg-neutral-50/70 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800 rounded-xl p-4 flex flex-col justify-between hover:border-neutral-300 dark:hover:border-neutral-700 transition-all space-y-3.5 group"
                >
                  <div className="space-y-3">
                    {/* Person Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          onClick={() => setContextualPerson({ person, membership })}
                          className="w-11 h-11 rounded-xl bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden cursor-pointer hover:ring-2 hover:ring-neutral-400 transition-all"
                          title="Click to view contextual detail"
                        >
                          {person.photo ? (
                            <img
                              src={person.photo}
                              alt={person.fullName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            person.fullName.slice(0, 2).toUpperCase()
                          )}
                        </div>

                        <div className="min-w-0">
                          <button
                            onClick={() => setContextualPerson({ person, membership })}
                            className="font-bold text-sm text-neutral-900 dark:text-white hover:underline text-left truncate block"
                            title="Click to view contextual detail"
                          >
                            {person.fullName}
                          </button>
                          <div className="text-[11px] text-neutral-500 truncate">
                            {person.profession} {person.company && person.company !== activeOrganization.name ? `· ${person.company}` : ''}
                          </div>
                        </div>
                      </div>

                      {/* Relationship score badge */}
                      <div
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 bg-neutral-100 dark:bg-neutral-700/80 text-neutral-700 dark:text-neutral-300 cursor-pointer"
                        onClick={() => setContextualPerson({ person, membership })}
                        title="Relationship Strength - Click for details"
                      >
                        {person.relationshipScore}/10 Score
                      </div>
                    </div>

                    {/* Role in this Organization (Requirement Section 2 & 5) */}
                    <div
                      onClick={() => setContextualPerson({ person, membership })}
                      className="p-2.5 bg-white dark:bg-neutral-800/90 rounded-lg border border-neutral-200/70 dark:border-neutral-700/60 space-y-1.5 cursor-pointer hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors"
                      title="Click to view affiliation details"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Briefcase className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                          <span className="font-semibold text-xs text-neutral-900 dark:text-white truncate">
                            {membership.role || 'Member'}
                          </span>
                        </div>

                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${getStatusBadge(
                            membership.status
                          )}`}
                        >
                          {membership.status || 'Current'}
                        </span>
                      </div>

                      {/* Dates if available */}
                      {(membership.startDate || membership.endDate) && (
                        <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 font-mono">
                          <Clock className="w-3 h-3 text-neutral-400" />
                          <span>
                            {membership.startDate || 'Start'} → {membership.endDate || 'Present'}
                          </span>
                        </div>
                      )}

                      {/* Relationship Notes */}
                      {membership.notes && (
                        <p className="text-[11px] text-neutral-600 dark:text-neutral-400 italic line-clamp-2">
                          "{membership.notes}"
                        </p>
                      )}
                    </div>

                    {/* Quick contacts */}
                    <div className="flex items-center gap-3 text-neutral-400 text-xs">
                      {person.email && (
                        <a
                          href={`mailto:${person.email}`}
                          className="hover:text-neutral-900 dark:hover:text-white transition-colors"
                          title={person.email}
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {person.phone && (
                        <a
                          href={`tel:${person.phone}`}
                          className="hover:text-neutral-900 dark:hover:text-white transition-colors"
                          title={person.phone}
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {person.linkedin && (
                        <a
                          href={/^https?:\/\//i.test(person.linkedin) ? person.linkedin : undefined}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-blue-500 transition-colors"
                          title="LinkedIn"
                        >
                          <Linkedin className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Card Actions Footer */}
                  <div className="pt-2 border-t border-neutral-200/60 dark:border-neutral-700/50 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setSelectedPersonId(person.id);
                        setActiveTab('people');
                      }}
                      className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                    >
                      <span>View Profile</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditAffiliation({ membership, person })}
                        className="px-2 py-1 text-[11px] text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white rounded hover:bg-neutral-200/50 dark:hover:bg-neutral-700/50 transition-colors inline-flex items-center gap-1"
                        title="Edit Role / Affiliation"
                      >
                        <Edit className="w-3 h-3" />
                        <span>Edit Role</span>
                      </button>
                      <button
                        onClick={() => setRemovingMembership({ membership, person })}
                        className="p-1 text-neutral-400 hover:text-red-500 rounded hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        title="Remove from Organization (Keeps in People)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Associated Projects Section */}
        {associatedProjects.length > 0 && (
          <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-5 h-5 text-neutral-700 dark:text-neutral-300" />
              <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                Associated Projects ({associatedProjects.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {associatedProjects.map((proj) => (
                <div
                  key={proj.id}
                  onClick={() => {
                    setSelectedProjectId(proj.id);
                    setActiveTab('projects');
                  }}
                  className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 transition-colors cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                      {proj.name}
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-medium">
                      {proj.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 line-clamp-2">
                    {proj.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* MODAL: CONTEXTUAL PERSON DETAIL WINDOW INSIDE ORGANIZATION (Section 8)   */}
        {/* ========================================================================= */}
        {contextualPerson && activeOrganization && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="w-full max-w-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  <Briefcase className="w-4 h-4 text-neutral-400" />
                  <span>Affiliation Details</span>
                </div>
                <button
                  onClick={() => setContextualPerson(null)}
                  className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-5 text-xs">
                {/* Person Identity Header */}
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center font-bold text-base text-neutral-700 dark:text-neutral-200 shrink-0 overflow-hidden shadow-xs">
                    {contextualPerson.person.photo ? (
                      <img
                        src={contextualPerson.person.photo}
                        alt={contextualPerson.person.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      contextualPerson.person.fullName.slice(0, 2).toUpperCase()
                    )}
                  </div>

                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-neutral-900 dark:text-white truncate">
                        {contextualPerson.person.fullName}
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                        Score: {contextualPerson.person.relationshipScore}/10
                      </span>
                    </div>

                    <div className="text-xs text-neutral-500 truncate">
                      {contextualPerson.person.profession}
                      {contextualPerson.person.company && ` · ${contextualPerson.person.company}`}
                    </div>

                    {contextualPerson.person.location && (
                      <div className="flex items-center gap-1 text-[11px] text-neutral-400">
                        <MapPin className="w-3 h-3 text-neutral-400" />
                        <span>{contextualPerson.person.location}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Current Organization-Specific Role Block */}
                <div className="p-4 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 space-y-3">
                  <div className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                    Role at {activeOrganization.name}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-neutral-600 dark:text-neutral-300" />
                      <span>{contextualPerson.membership.role || 'Member'}</span>
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getStatusBadge(
                        contextualPerson.membership.status
                      )}`}
                    >
                      {contextualPerson.membership.status || 'Current'}
                    </span>
                  </div>

                  {(contextualPerson.membership.startDate || contextualPerson.membership.endDate) && (
                    <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 font-mono">
                      <Clock className="w-3.5 h-3.5 text-neutral-400" />
                      <span>
                        {contextualPerson.membership.startDate || 'Start'} →{' '}
                        {contextualPerson.membership.endDate || 'Present'}
                      </span>
                    </div>
                  )}

                  {contextualPerson.membership.notes && (
                    <div className="text-xs text-neutral-600 dark:text-neutral-300 bg-white dark:bg-neutral-800/80 p-2.5 rounded-lg border border-neutral-200/50 dark:border-neutral-700/50">
                      <span className="font-medium text-neutral-500 block text-[10px] mb-0.5">Affiliation Notes:</span>
                      "{contextualPerson.membership.notes}"
                    </div>
                  )}
                </div>

                {/* Basic Existing Person Info (Contacts & Skills) */}
                <div className="space-y-3 pt-1">
                  <div className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                    Contact & Background
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {contextualPerson.person.email && (
                      <a
                        href={`mailto:${contextualPerson.person.email}`}
                        className="p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60 flex items-center gap-2 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span className="truncate">{contextualPerson.person.email}</span>
                      </a>
                    )}

                    {contextualPerson.person.phone && (
                      <a
                        href={`tel:${contextualPerson.person.phone}`}
                        className="p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60 flex items-center gap-2 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span className="truncate">{contextualPerson.person.phone}</span>
                      </a>
                    )}
                  </div>

                  {/* Skills */}
                  {contextualPerson.person.skills && contextualPerson.person.skills.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] text-neutral-500 font-medium">Core Skills:</div>
                      <div className="flex flex-wrap gap-1.5">
                        {contextualPerson.person.skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200/50 dark:border-neutral-700/50"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Actions (Section 8, 9, 10) */}
              <div className="px-6 py-3.5 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/60 dark:bg-neutral-900/60 gap-3">
                <button
                  onClick={() => {
                    const pId = contextualPerson.person.id;
                    setContextualPerson(null);
                    setSelectedPersonId(pId);
                    setActiveTab('people');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-xs"
                >
                  <span>Profile</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      handleOpenEditAffiliation(contextualPerson);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 text-xs font-medium rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit Role</span>
                  </button>

                  <button
                    onClick={() => {
                      setRemovingMembership(contextualPerson);
                    }}
                    className="p-1.5 text-neutral-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    title="Remove from Organization"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL 1: ADD EXISTING PERSON TO ORGANIZATION (Section 3)                  */}
        {/* ========================================================================= */}
        {showAddExistingModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="w-full max-w-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Add Existing Person to {activeOrganization.name}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Select a contact from your People database and define their organization role
                  </p>
                </div>
                <button
                  onClick={() => setShowAddExistingModal(false)}
                  className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Content */}
              <form onSubmit={handleSaveAddExistingPerson} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-6 overflow-y-auto space-y-5 text-xs">
                  {/* Step 1: Select person */}
                  <div className="space-y-2">
                    <label className="block font-semibold text-neutral-900 dark:text-white">
                      1. Select Person from People Database *
                    </label>

                    {/* Person Search */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={modalPersonSearch}
                        onChange={(e) => setModalPersonSearch(e.target.value)}
                        placeholder="Search by name, skills, profession, or email..."
                        className="w-full pl-8 pr-3 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                      />
                    </div>

                    {/* People Picker List */}
                    <div className="max-h-52 overflow-y-auto border border-neutral-200 dark:border-neutral-700 rounded-xl divide-y divide-neutral-100 dark:divide-neutral-800">
                      {existingPeopleForModal.length === 0 ? (
                        <div className="p-4 text-center text-xs text-neutral-400">
                          No people found in People database matching search.
                        </div>
                      ) : (
                        existingPeopleForModal.map(({ person, isAlreadyLinked }) => {
                          const isSelected = selectedPersonToAdd?.id === person.id;
                          return (
                            <div
                              key={person.id}
                              onClick={() => {
                                setSelectedPersonToAdd(person);
                                if (!addPersonRole) {
                                  setAddPersonRole(person.jobTitle || person.profession || '');
                                }
                              }}
                              className={`p-3 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                                  : isAlreadyLinked
                                  ? 'bg-neutral-50/50 dark:bg-neutral-800/30 opacity-70 hover:opacity-100'
                                  : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden ${
                                    isSelected
                                      ? 'bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900'
                                      : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300'
                                  }`}
                                >
                                  {person.photo ? (
                                    <img
                                      src={person.photo}
                                      alt={person.fullName}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    person.fullName.slice(0, 2).toUpperCase()
                                  )}
                                </div>

                                <div className="min-w-0">
                                  <div className="font-semibold text-xs truncate">
                                    {person.fullName}
                                  </div>
                                  <div
                                    className={`text-[11px] truncate ${
                                      isSelected
                                        ? 'text-neutral-300 dark:text-neutral-600'
                                        : 'text-neutral-500'
                                    }`}
                                  >
                                    {person.profession} {person.company ? `· ${person.company}` : ''}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {isAlreadyLinked && (
                                  <span
                                    className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                                      isSelected
                                        ? 'bg-white/20 text-white dark:bg-neutral-900/20 dark:text-neutral-900'
                                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                                    }`}
                                  >
                                    Already Linked
                                  </span>
                                )}
                                {isSelected && <Check className="w-4 h-4 text-emerald-400" />}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Step 2: Relationship parameters */}
                  {selectedPersonToAdd && (
                    <div className="p-4 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200/80 dark:border-neutral-700 space-y-4 animate-in fade-in duration-100">
                      <div className="font-semibold text-xs text-neutral-900 dark:text-white flex items-center justify-between">
                        <span>2. Relationship Parameters for {selectedPersonToAdd.fullName}</span>
                        <span className="text-[10px] text-neutral-500 font-mono">
                          ID: {selectedPersonToAdd.id}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-neutral-500 mb-1 font-medium">
                            Role at {activeOrganization.name} *
                          </label>
                          <input
                            type="text"
                            required
                            value={addPersonRole}
                            onChange={(e) => setAddPersonRole(e.target.value)}
                            placeholder="e.g. Software Engineer, Technical Advisor, Partner"
                            className="w-full px-3 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                          />
                          <div className="flex flex-wrap gap-1 mt-1.5 max-h-20 overflow-y-auto">
                            {ROLE_SUGGESTIONS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setAddPersonRole(preset)}
                                className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                                  addPersonRole === preset
                                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900 dark:border-white'
                                    : 'bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-neutral-500 mb-1 font-medium">
                            Status
                          </label>
                          <select
                            value={addPersonStatus}
                            onChange={(e) => setAddPersonStatus(e.target.value as any)}
                            className="w-full px-3 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                          >
                            <option value="Current">Current</option>
                            <option value="Advisor">Advisor</option>
                            <option value="Board">Board Member</option>
                            <option value="Former">Former</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-neutral-500 mb-1 font-medium">
                            Start Date (Optional)
                          </label>
                          <input
                            type="date"
                            value={addPersonStartDate}
                            onChange={(e) => setAddPersonStartDate(e.target.value)}
                            className="w-full px-3 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-neutral-500 mb-1 font-medium">
                            End Date (Optional)
                          </label>
                          <input
                            type="date"
                            value={addPersonEndDate}
                            onChange={(e) => setAddPersonEndDate(e.target.value)}
                            className="w-full px-3 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-neutral-500 mb-1 font-medium">
                          Affiliation Notes (Optional)
                        </label>
                        <input
                          type="text"
                          value={addPersonNotes}
                          onChange={(e) => setAddPersonNotes(e.target.value)}
                          placeholder="e.g. Leads European BIM integrations, contracted advisor"
                          className="w-full px-3 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div className="px-6 py-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/50 dark:bg-neutral-900">
                  <div className="text-[11px] text-neutral-500">
                    Links existing record without creating duplicate contacts.
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddExistingModal(false)}
                      className="px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-400 hover:text-neutral-900"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!selectedPersonToAdd}
                      className="px-4 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-100 disabled:opacity-50 transition-colors"
                    >
                      Add to Organization
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL 2: EDIT PERSON AFFILIATION                                          */}
        {/* ========================================================================= */}
        {editingMembership && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="w-full max-w-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Edit Affiliation: {editingMembership.person.fullName}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Update role and details at {activeOrganization.name}
                  </p>
                </div>
                <button
                  onClick={() => setEditingMembership(null)}
                  className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEditAffiliation} className="p-6 space-y-4 text-xs">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Role *</label>
                  <input
                    type="text"
                    required
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    placeholder="e.g. Software Engineer, Technical Advisor"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5 max-h-20 overflow-y-auto">
                    {ROLE_SUGGESTIONS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setEditRole(preset)}
                        className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                          editRole === preset
                            ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900 dark:border-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  >
                    <option value="Current">Current</option>
                    <option value="Advisor">Advisor</option>
                    <option value="Board">Board Member</option>
                    <option value="Former">Former</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-neutral-500 mb-1 font-medium">Start Date</label>
                    <input
                      type="date"
                      value={editStartDate}
                      onChange={(e) => setEditStartDate(e.target.value)}
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-500 mb-1 font-medium">End Date</label>
                    <input
                      type="date"
                      value={editEndDate}
                      onChange={(e) => setEditEndDate(e.target.value)}
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Notes</label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Notes regarding responsibilities or tenure..."
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setEditingMembership(null)}
                    className="px-3 py-1.5 text-neutral-500"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-lg font-semibold"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL 3: REMOVE PERSON CONFIRMATION (Unlinks without deleting person)     */}
        {/* ========================================================================= */}
        {removingMembership && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 space-y-4">
              <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
                <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Unlink Person from Organization?
                  </h3>
                  <div className="text-xs text-neutral-500">
                    {removingMembership.person.fullName}
                  </div>
                </div>
              </div>

              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Are you sure you want to remove <strong>{removingMembership.person.fullName}</strong> from <strong>{activeOrganization.name}</strong>?
                <br /><br />
                <span className="text-neutral-500 dark:text-neutral-400">
                  This only removes the organization affiliation. Their full contact profile, interactions, relationship scores, and notes will remain safely in your People database.
                </span>
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRemovingMembership(null)}
                  className="px-3 py-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRemovePerson}
                  className="px-4 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition-colors"
                >
                  Remove from Organization
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Organization Confirm Modal */}
        {showDeleteOrgConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 space-y-4">
              <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
                <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/60 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Delete Organization?
                  </h3>
                  <div className="text-xs text-neutral-500">
                    {activeOrganization.name}
                  </div>
                </div>
              </div>

              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Are you sure you want to permanently delete <strong>{activeOrganization.name}</strong>?
                <br /><br />
                This removes the organization profile and unlinks memberships, but will not delete any associated people from your People database.
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteOrgConfirm(false)}
                  className="px-3 py-1.5 text-xs text-neutral-500"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteOrganization}
                  className="px-4 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition-colors"
                >
                  Delete Organization
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: ORGANIZATIONS DIRECTORY (When no organization is selected)
  // =========================================================================
  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC]">
            Organizations & Institutions
          </h1>
          <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] mt-0.5">
            Companies, startups, universities, funds, and communities in your network
          </p>
        </div>

        <button
          onClick={() => openModal('ADD_ORGANIZATION')}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#244B3B] hover:bg-[#1B3A2E] text-white text-xs font-semibold rounded-xl transition-all shadow-xs self-start sm:self-auto active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Organization</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-4 shadow-2xs">
        <div className="relative">
          <Search className="w-4 h-4 text-[#737B75] dark:text-[#A8B2A9] absolute left-3.5 top-1/2 -translate-y-1/2 stroke-[1.8]" />
          <input
            type="text"
            value={directorySearch}
            onChange={(e) => setDirectorySearch(e.target.value)}
            placeholder="Search organizations by name, industry, description, or tag..."
            className="w-full pl-9 pr-4 py-2 bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] placeholder-[#737B75] dark:placeholder-[#A8B2A9] focus:outline-none focus:ring-1 focus:ring-[#527563]"
          />
        </div>
      </div>

      {/* Organizations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredOrgs.map((org) => {
          // Find people linked via memberships or organizationIds
          const orgMembers = organizationMemberships.filter((m) => m.organizationId === org.id);
          const memberPersonIds = new Set(orgMembers.map((m) => m.personId));
          const affiliatedPeople = people.filter(
            (p) => memberPersonIds.has(p.id) || p.organizationIds?.includes(org.id)
          );

          return (
            <div
              key={org.id}
              className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-6 shadow-2xs flex flex-col justify-between space-y-4 hover:border-[#527563] dark:hover:border-[#6F987E] transition-all group"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div
                    onClick={() => setSelectedOrganizationId(org.id)}
                    className="w-10 h-10 rounded-xl bg-[#F0EFEA] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] flex items-center justify-center font-bold text-sm text-[#202723] dark:text-[#F1F2EC] cursor-pointer hover:border-[#527563] transition-all"
                  >
                    <Building2 className="w-5 h-5 text-[#527563] dark:text-[#A9D1B4] stroke-[1.8]" />
                  </div>
                  {org.website && (
                    <a
                      href={/^https?:\/\//i.test(org.website) ? org.website : undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] transition-colors"
                      title="Website"
                    >
                      <ExternalLink className="w-4 h-4 stroke-[1.8]" />
                    </a>
                  )}
                </div>

                <div>
                  <h3
                    onClick={() => setSelectedOrganizationId(org.id)}
                    className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC] leading-snug cursor-pointer group-hover:text-[#244B3B] dark:group-hover:text-[#A9D1B4] transition-colors"
                  >
                    {org.name}
                  </h3>
                  <div className="text-xs text-[#737B75] dark:text-[#A8B2A9] flex items-center gap-1.5 mt-0.5">
                    <span>{org.industry}</span>
                    {org.location && <span>· {org.location}</span>}
                  </div>
                </div>

                <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] leading-relaxed line-clamp-3">
                  {org.description}
                </p>

                {org.tags && org.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {org.tags.map((t, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-[#F0EFEA] dark:bg-[#1B211D] text-[#737B75] dark:text-[#A8B2A9] border border-[#E6E5DF]/60 dark:border-[#354139]/60"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Connected Contacts in Org */}
              <div className="pt-3 border-t border-[#E6E5DF]/60 dark:border-[#354139]/60 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#737B75] dark:text-[#A8B2A9] uppercase tracking-wider">
                  <span>Connected People ({affiliatedPeople.length})</span>
                  <button
                    onClick={() => setSelectedOrganizationId(org.id)}
                    className="text-[11px] font-semibold text-[#244B3B] dark:text-[#A9D1B4] hover:underline flex items-center gap-0.5"
                  >
                    <span>View Profile</span>
                    <ArrowRight className="w-3 h-3 stroke-[1.8]" />
                  </button>
                </div>

                {affiliatedPeople.length === 0 ? (
                  <div className="text-xs text-[#737B75] dark:text-[#A8B2A9]">No contacts mapped yet.</div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {affiliatedPeople.slice(0, 5).map((p, idx) => {
                      const mem = orgMembers.find((m) => m.personId === p.id);
                      return (
                        <button
                          key={`${org.id}-${p.id}-${idx}`}
                          onClick={() => {
                            setSelectedPersonId(p.id);
                            setActiveTab('people');
                          }}
                          className="text-xs px-2.5 py-1 rounded-lg bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] text-[#202723] dark:text-[#F1F2EC] hover:border-[#527563] transition-colors"
                          title={mem?.role ? `${p.fullName} (${mem.role})` : p.fullName}
                        >
                          {p.fullName}
                        </button>
                      );
                    })}
                    {affiliatedPeople.length > 5 && (
                      <span className="text-xs px-1.5 py-0.5 text-[#737B75] dark:text-[#A8B2A9]">
                        +{affiliatedPeople.length - 5} more
                      </span>
                    )}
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
