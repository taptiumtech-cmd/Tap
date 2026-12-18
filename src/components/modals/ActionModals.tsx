import React, { useState, useEffect } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { Person, ProjectRole, InteractionType, CadenceType, RelationshipType, RelationshipStatus } from '../../types';
import { X, AlertTriangle, Plus } from 'lucide-react';
import { RelationshipSlider } from '../common/RelationshipSlider';

export const ActionModals: React.FC = () => {
  const {
    modalState,
    closeModal,
    people,
    projects,
    organizations,
    addPerson,
    updatePerson,
    findDuplicatePerson,
    addProject,
    updateProject,
    addInteraction,
    addOpportunity,
    addIntroduction,
    addOrganization,
    updateOrganization,
    addPersonToOrganization,
    addPersonToProject,
    addFollowUp,
    setSelectedPersonId,
    setActiveTab,
  } = useNetwork();

  // --- Add/Edit Person State ---
  const isPersonModal = modalState.type === 'ADD_PERSON' || modalState.type === 'EDIT_PERSON';
  const editingPerson: Person | undefined = modalState.data?.person;

  const [personName, setPersonName] = useState('');
  const [personProfession, setPersonProfession] = useState('');
  const [personCompany, setPersonCompany] = useState('');
  const [personIndustry, setPersonIndustry] = useState('Technology');
  const [personEmail, setPersonEmail] = useState('');
  const [personPhone, setPersonPhone] = useState('');
  const [personBirthday, setPersonBirthday] = useState('');
  const [personLocation, setPersonLocation] = useState('');
  const [personScore, setPersonScore] = useState(6);
  const [personCollabScore, setPersonCollabScore] = useState(6);
  const [personCadence, setPersonCadence] = useState<CadenceType>('Monthly');
  const [personSkills, setPersonSkills] = useState('');
  const [personHowICanHelp, setPersonHowICanHelp] = useState('');
  const [personHowTheyCanHelp, setPersonHowTheyCanHelp] = useState('');
  const [showDetailedFields, setShowDetailedFields] = useState(false);
  const [duplicatePerson, setDuplicatePerson] = useState<Person | null>(null);

  // --- Project Modal State ---
  const isProjectModal = modalState.type === 'ADD_PROJECT' || modalState.type === 'EDIT_PROJECT';
  const editingProject = modalState.data?.project;
  const [projName, setProjName] = useState('');
  const [projIndustry, setProjIndustry] = useState('Technology');
  const [projDesc, setProjDesc] = useState('');
  const [projObjective, setProjObjective] = useState('');
  const [projStatus, setProjStatus] = useState<any>('Active');
  const [projStartDate, setProjStartDate] = useState('');
  const [projTargetDate, setProjTargetDate] = useState('');
  const [projSkills, setProjSkills] = useState('');

  // --- Interaction Modal State ---
  const isInteractionModal = modalState.type === 'ADD_INTERACTION';
  const [intPersonId, setIntPersonId] = useState('');
  const [intType, setIntType] = useState<InteractionType>('Meeting');
  const [intDate, setIntDate] = useState(new Date().toISOString().split('T')[0]);
  const [intSummary, setIntSummary] = useState('');
  const [intNotes, setIntNotes] = useState('');
  const [intLocation, setIntLocation] = useState('');
  const [intFollowUpDate, setIntFollowUpDate] = useState('');
  const [intFollowUpReason, setIntFollowUpReason] = useState('');

  // --- Opportunity Modal State ---
  const isOppModal = modalState.type === 'ADD_OPPORTUNITY';
  const [oppName, setOppName] = useState('');
  const [oppDesc, setOppDesc] = useState('');
  const [oppPersonId, setOppPersonId] = useState('');
  const [oppProjectId, setOppProjectId] = useState('');
  const [oppIndustry, setOppIndustry] = useState('Technology');

  // --- Introduction Modal State ---
  const isIntroModal = modalState.type === 'ADD_INTRODUCTION';
  const [introPersonA, setIntroPersonA] = useState('');
  const [introPersonB, setIntroPersonB] = useState('');
  const [introReason, setIntroReason] = useState('');

  // --- Organization Modal State ---
  const isOrgModal = modalState.type === 'ADD_ORGANIZATION' || (modalState.type as any) === 'EDIT_ORGANIZATION';
  const editingOrg = modalState.data?.organization;
  const [orgName, setOrgName] = useState('');
  const [orgIndustry, setOrgIndustry] = useState('Technology');
  const [orgDesc, setOrgDesc] = useState('');
  const [orgLocation, setOrgLocation] = useState('');
  const [orgWebsite, setOrgWebsite] = useState('');

  // --- FollowUp Modal State ---
  const isFollowUpModal = modalState.type === 'ADD_FOLLOWUP';
  const [fuPersonId, setFuPersonId] = useState('');
  const [fuReason, setFuReason] = useState('');
  const [fuDueDate, setFuDueDate] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  // Sync state on open
  useEffect(() => {
    if (editingPerson) {
      setPersonName(editingPerson.fullName || '');
      setPersonProfession(editingPerson.profession || '');
      setPersonCompany(editingPerson.company || '');
      setPersonIndustry(editingPerson.industry || 'Technology');
      setPersonEmail(editingPerson.email || '');
      setPersonPhone(editingPerson.phone || '');
      setPersonBirthday(editingPerson.birthday || '');
      setPersonLocation(editingPerson.location || '');
      setPersonScore(editingPerson.relationshipScore || 6);
      setPersonCollabScore(editingPerson.collaborationPotential || 6);
      setPersonCadence(editingPerson.cadence || 'Monthly');
      setPersonSkills((editingPerson.skills || []).join(', '));
      setPersonHowICanHelp(editingPerson.howICanHelpThem?.notes || '');
      setPersonHowTheyCanHelp(editingPerson.howTheyCanHelpMe?.notes || '');
      setShowDetailedFields(true);
    } else {
      setPersonName('');
      setPersonProfession('');
      setPersonCompany(modalState.data?.defaultOrganizationName || '');
      setPersonIndustry(modalState.data?.defaultOrganizationIndustry || 'Technology');
      setPersonEmail('');
      setPersonPhone('');
      setPersonBirthday('');
      setPersonLocation('');
      setPersonScore(6);
      setPersonCollabScore(6);
      setPersonCadence('Monthly');
      setPersonSkills('');
      setPersonHowICanHelp('');
      setPersonHowTheyCanHelp('');
      setShowDetailedFields(false);
    }
    setDuplicatePerson(null);

    if (modalState.data?.personId) {
      setIntPersonId(modalState.data.personId);
      setOppPersonId(modalState.data.personId);
      setFuPersonId(modalState.data.personId);
      setIntroPersonA(modalState.data.personId);
    } else if (people.length > 0) {
      setIntPersonId(people[0].id);
      setOppPersonId(people[0].id);
      setFuPersonId(people[0].id);
      setIntroPersonA(people[0].id);
      if (people.length > 1) setIntroPersonB(people[1].id);
    }

    if (editingOrg) {
      setOrgName(editingOrg.name || '');
      setOrgIndustry(editingOrg.industry || 'Technology');
      setOrgDesc(editingOrg.description || '');
      setOrgLocation(editingOrg.location || '');
      setOrgWebsite(editingOrg.website || '');
    } else {
      setOrgName('');
      setOrgIndustry('Technology');
      setOrgDesc('');
      setOrgLocation('');
      setOrgWebsite('');
    }

    if (editingProject) {
      setProjName(editingProject.name || '');
      setProjIndustry(editingProject.industry || 'Technology');
      setProjDesc(editingProject.description || '');
      setProjObjective(editingProject.objective || '');
      setProjStatus(editingProject.status || 'Active');
      setProjStartDate(editingProject.startDate || '');
      setProjTargetDate(editingProject.targetDate || '');
      setProjSkills((editingProject.requiredSkills || []).join(', '));
    } else {
      setProjName('');
      setProjIndustry('Technology');
      setProjDesc('');
      setProjObjective('');
      setProjStatus('Active');
      setProjStartDate('');
      setProjTargetDate('');
      setProjSkills('');
    }
  }, [modalState]);

  if (!modalState.type || modalState.type === 'SCAN_CARD' || modalState.type === 'QR_PROFILE' || modalState.type === 'GLOBAL_SEARCH') {
    return null;
  }

  // Duplicate detection on name / email / phone blur
  const checkDuplicates = () => {
    if (modalState.type === 'EDIT_PERSON') return;
    const dup = findDuplicatePerson({
      name: personName,
      email: personEmail,
      phone: personPhone,
    });
    setDuplicatePerson(dup);
  };

  const handleSavePerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personName.trim()) return;

    const skillsArray = personSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingPerson) {
      updatePerson(editingPerson.id, {
        fullName: personName.trim(),
        profession: personProfession.trim(),
        company: personCompany.trim(),
        industry: personIndustry,
        email: personEmail.trim(),
        phone: personPhone.trim(),
        birthday: personBirthday.trim() || undefined,
        location: personLocation.trim(),
        relationshipScore: personScore,
        collaborationPotential: personCollabScore,
        cadence: personCadence,
        skills: skillsArray,
        howICanHelpThem: {
          ...editingPerson.howICanHelpThem,
          notes: personHowICanHelp,
        },
        howTheyCanHelpMe: {
          ...editingPerson.howTheyCanHelpMe,
          notes: personHowTheyCanHelp,
        },
      });
    } else {
      const orgIds = modalState.data?.defaultOrganizationId
        ? [modalState.data.defaultOrganizationId]
        : [];

      const created = addPerson({
        fullName: personName.trim(),
        profession: personProfession.trim() || 'Professional',
        company: personCompany.trim() || modalState.data?.defaultOrganizationName || 'Independent',
        industry: personIndustry,
        relationshipScore: personScore,
        collaborationPotential: personCollabScore,
        relationshipTypes: ['Professional'],
        relationshipStatus: 'Active',
        cadence: personCadence,
        email: personEmail.trim(),
        phone: personPhone.trim(),
        birthday: personBirthday.trim() || undefined,
        location: personLocation.trim(),
        tags: [personIndustry],
        categories: [personIndustry],
        projectIds: [],
        organizationIds: orgIds,
        knownPersonIds: [],
        skills: skillsArray,
        languages: ['English'],
        whoTheyAre: { background: '', communities: [] },
        whatTheyCareAbout: { interests: [], hobbies: [], ambitions: '', causes: [], frequentTopics: [] },
        whatTheyreGoodAt: { skillsSummary: '', uniqueCapabilities: [], problemsTheyCanSolve: [], resources: [] },
        whatTheyreBuilding: { currentProjects: [], startups: [], goals: [] },
        howICanHelpThem: { introductionsICanMake: [], resourcesICanProvide: [], skillsICanProvide: [], notes: personHowICanHelp },
        howTheyCanHelpMe: { skillsTheyCanProvide: [], connectionsTheyCanMake: [], resourcesTheyCanProvide: [], notes: personHowTheyCanHelp },
      });

      if (modalState.data?.defaultOrganizationId) {
        addPersonToOrganization({
          personId: created.id,
          organizationId: modalState.data.defaultOrganizationId,
          role: modalState.data?.defaultRole || personProfession.trim() || 'Member',
          status: 'Current',
          notes: modalState.data?.defaultOrganizationName ? `Member at ${modalState.data.defaultOrganizationName}` : '',
        });
      }

      if (modalState.data?.defaultProjectId) {
        addPersonToProject(modalState.data.defaultProjectId, {
          personId: created.id,
          role: personProfession.trim() || 'Team member',
          dateAdded: new Date().toISOString().split('T')[0],
          status: 'Active',
          responsibilities: modalState.data.defaultResponsibilities || '',
        });
      }

      if (!modalState.data?.stayInOrganization && !modalState.data?.stayInProject) {
        setSelectedPersonId(created.id);
        setActiveTab('people');
      }
    }
    closeModal();
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;

    const skillsArray = projSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingProject) {
      updateProject(editingProject.id, {
        name: projName.trim(),
        industry: projIndustry,
        description: projDesc.trim(),
        objective: projObjective.trim(),
        status: projStatus,
        startDate: projStartDate.trim() || undefined,
        targetDate: projTargetDate.trim() || undefined,
        requiredSkills: skillsArray,
      });
    } else {
      const initialTeam = [{ personId: 'me', role: 'Founder' }];
      if (modalState.data?.defaultPersonId) {
        initialTeam.push({
          personId: modalState.data.defaultPersonId,
          role: modalState.data.defaultPersonRole || 'Collaborator',
        });
      }

      const created = addProject({
        name: projName.trim(),
        industry: projIndustry,
        description: projDesc.trim(),
        objective: projObjective.trim(),
        status: projStatus,
        startDate: projStartDate.trim() || undefined,
        targetDate: projTargetDate.trim() || undefined,
        requiredSkills: skillsArray,
        requiredResources: [],
        opportunities: [],
        teamMembers: initialTeam as any,
        organizationIds: [],
      });

      if (modalState.data?.defaultPersonId) {
        addPersonToProject(created.id, {
          personId: modalState.data.defaultPersonId,
          role: modalState.data.defaultPersonRole || 'Collaborator',
          dateAdded: new Date().toISOString().split('T')[0],
          status: 'Active',
        });
      }
    }
    closeModal();
  };

  const handleSaveInteraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intPersonId || !intSummary.trim()) return;

    addInteraction({
      personId: intPersonId,
      date: intDate,
      type: intType,
      summary: intSummary.trim(),
      notes: intNotes.trim(),
      location: intLocation.trim(),
      followUpDate: intFollowUpDate || undefined,
      followUpReason: intFollowUpReason || undefined,
    });
    closeModal();
  };

  const handleSaveOpportunity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppName.trim()) return;

    addOpportunity({
      name: oppName.trim(),
      description: oppDesc.trim(),
      relatedPersonId: oppPersonId || undefined,
      relatedProjectId: oppProjectId || undefined,
      industry: oppIndustry,
      requiredSkills: [],
      potentialCollaboratorIds: [],
      status: 'Identified',
    });
    closeModal();
  };

  const handleSaveIntroduction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!introPersonA || !introPersonB || !introReason.trim()) return;

    addIntroduction({
      personAId: introPersonA,
      personBId: introPersonB,
      reason: introReason.trim(),
      date: new Date().toISOString().split('T')[0],
      status: 'Introduced',
    });
    closeModal();
  };

  const handleSaveOrganization = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) return;

    if (editingOrg) {
      updateOrganization(editingOrg.id, {
        name: orgName.trim(),
        industry: orgIndustry,
        description: orgDesc.trim(),
        location: orgLocation.trim(),
        website: orgWebsite.trim() || undefined,
        tags: [orgIndustry],
      });
    } else {
      addOrganization({
        name: orgName.trim(),
        industry: orgIndustry,
        description: orgDesc.trim(),
        location: orgLocation.trim(),
        website: orgWebsite.trim() || undefined,
        tags: [orgIndustry],
      });
    }
    closeModal();
  };

  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fuPersonId || !fuReason.trim()) return;

    addFollowUp({
      personId: fuPersonId,
      reason: fuReason.trim(),
      dueDate: fuDueDate,
      isCompleted: false,
    });
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E6E5DF] dark:border-[#2A352E] flex items-center justify-between">
          <h2 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC]">
            {isPersonModal && (editingPerson ? 'Edit Person Record' : 'Add Person Record')}
            {isProjectModal && (editingProject ? 'Edit Project' : 'Create Project')}
            {isInteractionModal && 'Log Network Interaction'}
            {isOppModal && 'Record Opportunity'}
            {isIntroModal && 'Create Introduction'}
            {isOrgModal && (editingOrg ? 'Edit Organization' : 'Add Organization')}
            {isFollowUpModal && 'Schedule Follow-up Task'}
          </h2>
          <button onClick={closeModal} className="text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          {/* ================= PERSON FORM ================= */}
          {isPersonModal && (
            <form onSubmit={handleSavePerson} className="space-y-4">
              {duplicatePerson && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-900 dark:text-amber-300 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Possible duplicate found: {duplicatePerson.fullName} ({duplicatePerson.company})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      closeModal();
                      setSelectedPersonId(duplicatePerson.id);
                      setActiveTab('people');
                    }}
                    className="underline text-[11px] font-medium"
                  >
                    Open existing record instead
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-neutral-500 mb-1 font-medium">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={personName}
                    onChange={(e) => setPersonName(e.target.value)}
                    onBlur={checkDuplicates}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Profession / Title</label>
                  <input
                    type="text"
                    value={personProfession}
                    onChange={(e) => setPersonProfession(e.target.value)}
                    placeholder="e.g. AI Systems Architect"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Company</label>
                  <input
                    type="text"
                    value={personCompany}
                    onChange={(e) => setPersonCompany(e.target.value)}
                    placeholder="e.g. Constrag"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Industry</label>
                  <select
                    value={personIndustry}
                    onChange={(e) => setPersonIndustry(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg cursor-pointer"
                  >
                    <option value="Technology">Technology</option>
                    <option value="AI">AI</option>
                    <option value="Architecture">Architecture</option>
                    <option value="Construction">Construction</option>
                    <option value="Agriculture">Agriculture</option>
                    <option value="Finance">Finance</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Startups">Startups</option>
                    <option value="Research">Research</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Interaction Cadence</label>
                  <select
                    value={personCadence}
                    onChange={(e) => setPersonCadence(e.target.value as CadenceType)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg cursor-pointer"
                  >
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Occasionally">Occasionally</option>
                    <option value="None">None</option>
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Email</label>
                  <input
                    type="email"
                    value={personEmail}
                    onChange={(e) => setPersonEmail(e.target.value)}
                    onBlur={checkDuplicates}
                    placeholder="rahul@example.com"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Phone / WhatsApp</label>
                  <input
                    type="text"
                    value={personPhone}
                    onChange={(e) => setPersonPhone(e.target.value)}
                    onBlur={checkDuplicates}
                    placeholder="+91 98220 00000"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Birthday (YYYY-MM-DD or MM-DD)</label>
                  <input
                    type="text"
                    value={personBirthday}
                    onChange={(e) => setPersonBirthday(e.target.value)}
                    placeholder="e.g. 1997-10-02 or 10-02"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>
              </div>

              {/* Relationship Score Slider */}
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-700">
                <RelationshipSlider
                  value={personScore}
                  onChange={(s) => setPersonScore(s)}
                />
              </div>

              {/* Progressive Disclosure Toggle */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowDetailedFields(!showDetailedFields)}
                  className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline"
                >
                  {showDetailedFields ? 'Hide extra details' : '+ Add more details (Skills, Value Exchange, Location)'}
                </button>
              </div>

              {showDetailedFields && (
                <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <label className="block text-neutral-500 mb-1 font-medium">Location</label>
                    <input
                      type="text"
                      value={personLocation}
                      onChange={(e) => setPersonLocation(e.target.value)}
                      placeholder="e.g. Pune, India"
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-500 mb-1 font-medium">
                      Skills (comma separated)
                    </label>
                    <input
                      type="text"
                      value={personSkills}
                      onChange={(e) => setPersonSkills(e.target.value)}
                      placeholder="e.g. Python, PyTorch, Geometric Deep Learning"
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-500 mb-1 font-medium">
                      How I Can Help Them (Give Value)
                    </label>
                    <textarea
                      rows={2}
                      value={personHowICanHelp}
                      onChange={(e) => setPersonHowICanHelp(e.target.value)}
                      placeholder="Introductions, resources, advisory..."
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-500 mb-1 font-medium">
                      How They Can Help Me
                    </label>
                    <textarea
                      rows={2}
                      value={personHowTheyCanHelp}
                      onChange={(e) => setPersonHowTheyCanHelp(e.target.value)}
                      placeholder="Specialized advice, talent access..."
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E5DF] dark:border-[#2A352E]">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-3.5 py-1.5 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg font-semibold transition-colors shadow-xs cursor-pointer"
                >
                  {editingPerson ? 'Save Changes' : 'Create Person'}
                </button>
              </div>
            </form>
          )}

          {/* ================= PROJECT FORM ================= */}
          {isProjectModal && (
            <form onSubmit={handleSaveProject} className="space-y-4">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Project Name *</label>
                <input
                  type="text"
                  required
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="e.g. Constrag"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Industry</label>
                  <input
                    type="text"
                    value={projIndustry}
                    onChange={(e) => setProjIndustry(e.target.value)}
                    placeholder="e.g. Construction & AI"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Status</label>
                  <select
                    value={projStatus}
                    onChange={(e) => setProjStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  >
                    <option value="Idea">Idea</option>
                    <option value="Research">Research</option>
                    <option value="Planning">Planning</option>
                    <option value="Active">Active</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Start Date</label>
                  <input
                    type="date"
                    value={projStartDate}
                    onChange={(e) => setProjStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Target Completion Date</label>
                  <input
                    type="date"
                    value={projTargetDate}
                    onChange={(e) => setProjTargetDate(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Description</label>
                <textarea
                  rows={3}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="What is this project building?"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Primary Objective</label>
                <input
                  type="text"
                  value={projObjective}
                  onChange={(e) => setProjObjective(e.target.value)}
                  placeholder="e.g. Reduce structural carbon waste by 25%"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">
                  Required Skills (comma separated)
                </label>
                <input
                  type="text"
                  value={projSkills}
                  onChange={(e) => setProjSkills(e.target.value)}
                  placeholder="e.g. AI/Machine Learning, Python, Structural Engineering"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg font-mono text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E5DF] dark:border-[#2A352E]">
                <button type="button" onClick={closeModal} className="px-3.5 py-1.5 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] font-medium cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg font-semibold transition-colors shadow-xs cursor-pointer"
                >
                  {editingProject ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          )}

          {/* ================= INTERACTION FORM ================= */}
          {isInteractionModal && (
            <form onSubmit={handleSaveInteraction} className="space-y-4">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Contact Person *</label>
                <select
                  required
                  value={intPersonId}
                  onChange={(e) => setIntPersonId(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                >
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.company})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Interaction Type</label>
                  <select
                    value={intType}
                    onChange={(e) => setIntType(e.target.value as InteractionType)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  >
                    <option value="Meeting">Meeting</option>
                    <option value="Coffee">Coffee</option>
                    <option value="Phone call">Phone call</option>
                    <option value="Video call">Video call</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Email">Email</option>
                    <option value="Event">Event</option>
                    <option value="Conference">Conference</option>
                    <option value="Collaboration">Collaboration</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Date</label>
                  <input
                    type="date"
                    value={intDate}
                    onChange={(e) => setIntDate(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Summary *</label>
                <input
                  type="text"
                  required
                  value={intSummary}
                  onChange={(e) => setIntSummary(e.target.value)}
                  placeholder="e.g. Reviewed Canary Wharf BIM files and agreed to run pilot."
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Notes & Context</label>
                <textarea
                  rows={2}
                  value={intNotes}
                  onChange={(e) => setIntNotes(e.target.value)}
                  placeholder="Key takeaways, quotes, ideas..."
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Location</label>
                  <input
                    type="text"
                    value={intLocation}
                    onChange={(e) => setIntLocation(e.target.value)}
                    placeholder="e.g. Zurich / Zoom"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Follow-up Due Date</label>
                  <input
                    type="date"
                    value={intFollowUpDate}
                    onChange={(e) => setIntFollowUpDate(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg font-mono text-xs"
                  />
                </div>
              </div>

              {intFollowUpDate && (
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Follow-up Reason</label>
                  <input
                    type="text"
                    value={intFollowUpReason}
                    onChange={(e) => setIntFollowUpReason(e.target.value)}
                    placeholder="e.g. Send NDA and BIM sample"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E5DF] dark:border-[#2A352E]">
                <button type="button" onClick={closeModal} className="px-3.5 py-1.5 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] font-medium cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg font-semibold transition-colors shadow-xs cursor-pointer"
                >
                  Record Interaction
                </button>
              </div>
            </form>
          )}

          {/* ================= OPPORTUNITY FORM ================= */}
          {isOppModal && (
            <form onSubmit={handleSaveOpportunity} className="space-y-4">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Opportunity Name *</label>
                <input
                  type="text"
                  required
                  value={oppName}
                  onChange={(e) => setOppName(e.target.value)}
                  placeholder="e.g. London Architectural Pilot"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Description</label>
                <textarea
                  rows={2}
                  value={oppDesc}
                  onChange={(e) => setOppDesc(e.target.value)}
                  placeholder="What is the potential value and mechanism?"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Related Person</label>
                  <select
                    value={oppPersonId}
                    onChange={(e) => setOppPersonId(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  >
                    <option value="">None</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Related Project</label>
                  <select
                    value={oppProjectId}
                    onChange={(e) => setOppProjectId(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  >
                    <option value="">None</option>
                    {projects.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E5DF] dark:border-[#2A352E]">
                <button type="button" onClick={closeModal} className="px-3.5 py-1.5 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] font-medium cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg font-semibold transition-colors shadow-xs cursor-pointer"
                >
                  Create Opportunity
                </button>
              </div>
            </form>
          )}

          {/* ================= INTRODUCTION FORM ================= */}
          {isIntroModal && (
            <form onSubmit={handleSaveIntroduction} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Person A *</label>
                  <select
                    required
                    value={introPersonA}
                    onChange={(e) => setIntroPersonA(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  >
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Person B *</label>
                  <select
                    required
                    value={introPersonB}
                    onChange={(e) => setIntroPersonB(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  >
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">
                  Introduction Reason & Thesis *
                </label>
                <textarea
                  rows={3}
                  required
                  value={introReason}
                  onChange={(e) => setIntroReason(e.target.value)}
                  placeholder="Why should these two people connect? How can they help each other?"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E5DF] dark:border-[#2A352E]">
                <button type="button" onClick={closeModal} className="px-3.5 py-1.5 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] font-medium cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg font-semibold transition-colors shadow-xs cursor-pointer"
                >
                  Create Introduction
                </button>
              </div>
            </form>
          )}

          {/* ================= ORGANIZATION FORM ================= */}
          {isOrgModal && (
            <form onSubmit={handleSaveOrganization} className="space-y-4">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">
                  Organization Name *
                </label>
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Apex Urban Labs"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Industry</label>
                  <input
                    type="text"
                    value={orgIndustry}
                    onChange={(e) => setOrgIndustry(e.target.value)}
                    placeholder="e.g. Architecture"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Location</label>
                  <input
                    type="text"
                    value={orgLocation}
                    onChange={(e) => setOrgLocation(e.target.value)}
                    placeholder="e.g. London / Zurich"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Website</label>
                <input
                  type="url"
                  value={orgWebsite}
                  onChange={(e) => setOrgWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Description</label>
                <textarea
                  rows={2}
                  value={orgDesc}
                  onChange={(e) => setOrgDesc(e.target.value)}
                  placeholder="Overview of the company, fund, or institution..."
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E5DF] dark:border-[#2A352E]">
                <button type="button" onClick={closeModal} className="px-3.5 py-1.5 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] font-medium cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg font-semibold transition-colors shadow-xs cursor-pointer"
                >
                  {editingOrg ? 'Save Changes' : 'Create Organization'}
                </button>
              </div>
            </form>
          )}

          {/* ================= FOLLOW-UP FORM ================= */}
          {isFollowUpModal && (
            <form onSubmit={handleSaveFollowUp} className="space-y-4">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Person *</label>
                <select
                  required
                  value={fuPersonId}
                  onChange={(e) => setFuPersonId(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                >
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.company})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Reason / Task *</label>
                <input
                  type="text"
                  required
                  value={fuReason}
                  onChange={(e) => setFuReason(e.target.value)}
                  placeholder="e.g. Send updated Canary Wharf model"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Due Date</label>
                <input
                  type="date"
                  value={fuDueDate}
                  onChange={(e) => setFuDueDate(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg font-mono text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E5DF] dark:border-[#2A352E]">
                <button type="button" onClick={closeModal} className="px-3.5 py-1.5 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] font-medium cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg font-semibold transition-colors shadow-xs cursor-pointer"
                >
                  Schedule Follow-up
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
