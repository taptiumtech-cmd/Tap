import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  UserProfile,
  Person,
  Project,
  Organization,
  Interaction,
  Opportunity,
  Introduction,
  NetworkEvent,
  FollowUp,
  JournalEntry,
  NetworkDiscovery,
  OrganizationMembership,
  ProjectTeamMember,
  ProjectMeeting,
  ProjectTask,
  ProjectMilestone,
  ProjectUpdate,
  ProjectReminderPreferences,
} from '../types';
import { StorageService } from '../services/storageService';
import { ReminderService } from '../services/reminderService';

export type ActiveTab =
  | 'home'
  | 'people'
  | 'projects'
  | 'network'
  | 'opportunities'
  | 'introductions'
  | 'organizations'
  | 'interactions'
  | 'assistant'
  | 'profile'
  | 'events'
  | 'journal'
  | 'settings';

interface ModalState {
  type:
    | 'ADD_PERSON'
    | 'EDIT_PERSON'
    | 'ADD_PROJECT'
    | 'EDIT_PROJECT'
    | 'ADD_INTERACTION'
    | 'ADD_OPPORTUNITY'
    | 'ADD_INTRODUCTION'
    | 'ADD_ORGANIZATION'
    | 'ADD_FOLLOWUP'
    | 'SCAN_CARD'
    | 'QR_PROFILE'
    | 'GLOBAL_SEARCH'
    | null;
  data?: any;
}

interface NetworkContextType {
  // State
  userProfile: UserProfile;
  people: Person[];
  projects: Project[];
  organizations: Organization[];
  organizationMemberships: OrganizationMembership[];
  interactions: Interaction[];
  opportunities: Opportunity[];
  introductions: Introduction[];
  events: NetworkEvent[];
  followUps: FollowUp[];
  journalEntries: JournalEntry[];
  projectMeetings: ProjectMeeting[];
  discoveries: NetworkDiscovery[];
  reminderPreferences: ProjectReminderPreferences;
  activeTab: ActiveTab;
  selectedPersonId: string | null;
  selectedProjectId: string | null;
  selectedOrganizationId: string | null;
  modalState: ModalState;
  theme: 'light' | 'dark';
  searchQuery: string;

  // Setters / Nav
  setActiveTab: (tab: ActiveTab) => void;
  setSelectedPersonId: (id: string | null) => void;
  setSelectedProjectId: (id: string | null) => void;
  setSelectedOrganizationId: (id: string | null) => void;
  openModal: (type: ModalState['type'], data?: any) => void;
  closeModal: () => void;
  toggleTheme: () => void;
  setSearchQuery: (query: string) => void;

  // CRUD Operations
  addPerson: (person: Omit<Person, 'id' | 'createdAt' | 'updatedAt' | 'scoreHistory'>) => Person;
  updatePerson: (id: string, updates: Partial<Person>) => Person | null;
  updateRelationshipScore: (id: string, newScore: number, reason?: string) => Person | null;
  deletePerson: (id: string) => boolean;
  findDuplicatePerson: (query: { name?: string; email?: string; phone?: string }) => Person | null;

  addProject: (proj: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => Project;
  updateProject: (id: string, updates: Partial<Project>) => Project | null;
  deleteProject: (id: string) => boolean;

  // Project Tasks, Milestones, Updates
  addTaskToProject: (
    projectId: string,
    task: Omit<ProjectTask, 'id' | 'createdAt'> & { id?: string }
  ) => ProjectTask | null;
  updateProjectTask: (projectId: string, taskId: string, updates: Partial<ProjectTask>) => boolean;
  deleteProjectTask: (projectId: string, taskId: string) => boolean;

  addMilestoneToProject: (
    projectId: string,
    milestone: Omit<ProjectMilestone, 'id'> & { id?: string }
  ) => ProjectMilestone | null;
  updateProjectMilestone: (
    projectId: string,
    milestoneId: string,
    updates: Partial<ProjectMilestone>
  ) => boolean;
  deleteProjectMilestone: (projectId: string, milestoneId: string) => boolean;

  addProjectUpdate: (
    projectId: string,
    content: string,
    authorName?: string
  ) => ProjectUpdate | null;

  // Reminder preferences
  updateReminderPreferences: (prefs: Partial<ProjectReminderPreferences>) => void;

  addPersonToProject: (
    projectId: string,
    memberData: {
      personId: string;
      role: string;
      responsibilities?: string;
      dateAdded?: string;
      status?: string;
      notes?: string;
    }
  ) => boolean;
  updateProjectTeamMember: (
    projectId: string,
    personId: string,
    updates: Partial<ProjectTeamMember>
  ) => boolean;
  removePersonFromProject: (projectId: string, personId: string) => boolean;
  connectPersonToProjects: (
    personId: string,
    projectIds: string[],
    defaultRole?: string
  ) => boolean;
  claimOrLinkPersonAccount: (
    personId: string,
    accountEmail?: string
  ) => Person | null;

  addOrganization: (org: Omit<Organization, 'id' | 'createdAt'>) => Organization;
  updateOrganization: (id: string, updates: Partial<Organization>) => Organization | null;
  deleteOrganization: (id: string) => boolean;

  addPersonToOrganization: (data: {
    personId: string;
    organizationId: string;
    role: string;
    status?: 'Current' | 'Former' | 'Advisor' | 'Board';
    notes?: string;
    startDate?: string;
    endDate?: string;
  }) => { membership: OrganizationMembership; alreadyExists: boolean };
  updateOrganizationRole: (
    membershipId: string,
    roleOrUpdates: string | Partial<OrganizationMembership>,
    notes?: string
  ) => OrganizationMembership | null;
  removePersonFromOrganization: (membershipId: string) => boolean;

  addInteraction: (int: Omit<Interaction, 'id' | 'createdAt'>) => Interaction;
  deleteInteraction: (id: string) => boolean;

  addOpportunity: (opp: Omit<Opportunity, 'id' | 'createdAt'>) => Opportunity;
  updateOpportunity: (id: string, updates: Partial<Opportunity>) => Opportunity | null;
  deleteOpportunity: (id: string) => boolean;

  addIntroduction: (intro: Omit<Introduction, 'id' | 'createdAt'>) => Introduction;
  updateIntroduction: (id: string, updates: Partial<Introduction>) => Introduction | null;
  deleteIntroduction: (id: string) => boolean;

  addFollowUp: (fu: Omit<FollowUp, 'id' | 'createdAt'>) => FollowUp;
  toggleFollowUp: (id: string) => FollowUp | null;
  deleteFollowUp: (id: string) => boolean;

  addEvent: (evt: Omit<NetworkEvent, 'id' | 'createdAt'>) => NetworkEvent;
  deleteEvent: (id: string) => boolean;

  addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt'>) => JournalEntry;
  deleteJournalEntry: (id: string) => boolean;

  addProjectMeeting: (meeting: Omit<ProjectMeeting, 'id' | 'createdAt'>) => ProjectMeeting;
  updateProjectMeeting: (id: string, updates: Partial<ProjectMeeting>) => ProjectMeeting | null;
  deleteProjectMeeting: (id: string) => boolean;

  updateUserProfile: (profile: UserProfile) => void;

  // Data management
  resetToDefaultData: () => void;
  exportAllData: () => string;
  exportPeopleCSV: () => string;
  importData: (jsonStr: string) => { success: boolean; error?: string };
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined);

export const NetworkProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [userProfile, setUserProfile] = useState<UserProfile>(() => StorageService.getUserProfile());
  const [people, setPeople] = useState<Person[]>(() => StorageService.getPeople());
  const [projects, setProjects] = useState<Project[]>(() => StorageService.getProjects());
  const [organizations, setOrganizations] = useState<Organization[]>(() => StorageService.getOrganizations());
  const [organizationMemberships, setOrganizationMemberships] = useState<OrganizationMembership[]>(() =>
    StorageService.getOrganizationMemberships()
  );
  const [interactions, setInteractions] = useState<Interaction[]>(() => StorageService.getInteractions());
  const [opportunities, setOpportunities] = useState<Opportunity[]>(() => StorageService.getOpportunities());
  const [introductions, setIntroductions] = useState<Introduction[]>(() => StorageService.getIntroductions());
  const [events, setEvents] = useState<NetworkEvent[]>(() => StorageService.getEvents());
  const [followUps, setFollowUps] = useState<FollowUp[]>(() => StorageService.getFollowUps());
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => StorageService.getJournalEntries());
  const [projectMeetings, setProjectMeetings] = useState<ProjectMeeting[]>(() => StorageService.getProjectMeetings());
  const [discoveries, setDiscoveries] = useState<NetworkDiscovery[]>(() => StorageService.getDiscoveries());
  const [reminderPreferences, setReminderPreferences] = useState<ProjectReminderPreferences>(() =>
    ReminderService.getPreferences()
  );

  const [activeTab, setActiveTabState] = useState<ActiveTab>('home');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedOrganizationId, setSelectedOrganizationId] = useState<string | null>(null);
  const [modalState, setModalState] = useState<ModalState>({ type: null });
  const [searchQuery, setSearchQuery] = useState('');

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('kith_theme_v1');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  // Apply dark class to document root
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('kith_theme_v1', theme);
  }, [theme]);

  // Periodic reminder checker (checks every 30 seconds for due task/milestone/meeting reminders)
  useEffect(() => {
    ReminderService.checkAndTriggerDueReminders();
    const interval = setInterval(() => {
      ReminderService.checkAndTriggerDueReminders();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Refresh discoveries whenever people or projects change
  useEffect(() => {
    setDiscoveries(StorageService.getDiscoveries());
  }, [people, projects, interactions]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const updateReminderPreferences = (prefs: Partial<ProjectReminderPreferences>) => {
    const saved = ReminderService.savePreferences(prefs);
    setReminderPreferences(saved);
  };

  const setActiveTab = (tab: ActiveTab) => {
    if(tab==='assistant'){window.dispatchEvent(new CustomEvent('open-assistant'));return}
    window.dispatchEvent(new Event('close-assistant'));
    setActiveTabState(tab);
    // If switching main views, reset selected details unless explicitly drilling down
    if (tab !== 'people') setSelectedPersonId(null);
    if (tab !== 'projects') setSelectedProjectId(null);
    if (tab !== 'organizations') setSelectedOrganizationId(null);
  };

  const openModal = (type: ModalState['type'], data?: any) => {
    setModalState({ type, data });
  };

  const closeModal = () => {
    setModalState({ type: null });
  };

  // --- CRUD Wrappers ---
  const addPerson = (personData: Omit<Person, 'id' | 'createdAt' | 'updatedAt' | 'scoreHistory'>) => {
    const created = StorageService.addPerson(personData);
    setPeople(StorageService.getPeople());
    return created;
  };

  const updatePerson = (id: string, updates: Partial<Person>) => {
    const updated = StorageService.updatePerson(id, updates);
    if (updated) {
      setPeople(StorageService.getPeople());
    }
    return updated;
  };

  const updateRelationshipScore = (id: string, newScore: number, reason?: string) => {
    const updated = StorageService.updateRelationshipScore(id, newScore, reason);
    if (updated) {
      setPeople(StorageService.getPeople());
    }
    return updated;
  };

  const deletePerson = (id: string) => {
    const ok = StorageService.deletePerson(id);
    if (ok) {
      setPeople(StorageService.getPeople());
      setOrganizationMemberships(StorageService.getOrganizationMemberships());
      if (selectedPersonId === id) setSelectedPersonId(null);
    }
    return ok;
  };

  const findDuplicatePerson = (q: { name?: string; email?: string; phone?: string }) => {
    return StorageService.findDuplicatePerson(q);
  };

  const addProject = (projData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => {
    const created = StorageService.addProject(projData);
    setProjects(StorageService.getProjects());
    return created;
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    const updated = StorageService.updateProject(id, updates);
    if (updated) {
      setProjects(StorageService.getProjects());
    }
    return updated;
  };

  const deleteProject = (id: string) => {
    const ok = StorageService.deleteProject(id);
    if (ok) {
      setProjects(StorageService.getProjects());
      if (selectedProjectId === id) setSelectedProjectId(null);
    }
    return ok;
  };

  const addTaskToProject = (
    projectId: string,
    task: Omit<ProjectTask, 'id' | 'createdAt'> & { id?: string }
  ) => {
    const created = StorageService.addTaskToProject(projectId, task);
    if (created) {
      setProjects(StorageService.getProjects());
    }
    return created;
  };

  const updateProjectTask = (projectId: string, taskId: string, updates: Partial<ProjectTask>) => {
    const ok = StorageService.updateProjectTask(projectId, taskId, updates);
    if (ok) {
      setProjects(StorageService.getProjects());
    }
    return ok;
  };

  const deleteProjectTask = (projectId: string, taskId: string) => {
    const ok = StorageService.deleteProjectTask(projectId, taskId);
    if (ok) {
      setProjects(StorageService.getProjects());
    }
    return ok;
  };

  const addMilestoneToProject = (
    projectId: string,
    milestone: Omit<ProjectMilestone, 'id'> & { id?: string }
  ) => {
    const created = StorageService.addMilestoneToProject(projectId, milestone);
    if (created) {
      setProjects(StorageService.getProjects());
    }
    return created;
  };

  const updateProjectMilestone = (
    projectId: string,
    milestoneId: string,
    updates: Partial<ProjectMilestone>
  ) => {
    const ok = StorageService.updateProjectMilestone(projectId, milestoneId, updates);
    if (ok) {
      setProjects(StorageService.getProjects());
    }
    return ok;
  };

  const deleteProjectMilestone = (projectId: string, milestoneId: string) => {
    const ok = StorageService.deleteProjectMilestone(projectId, milestoneId);
    if (ok) {
      setProjects(StorageService.getProjects());
    }
    return ok;
  };

  const addProjectUpdate = (projectId: string, content: string, authorName?: string) => {
    const created = StorageService.addProjectUpdate(projectId, content, authorName);
    if (created) {
      setProjects(StorageService.getProjects());
    }
    return created;
  };

  const addPersonToProject = (
    projectId: string,
    memberData: {
      personId: string;
      role: string;
      responsibilities?: string;
      dateAdded?: string;
      status?: string;
      notes?: string;
    }
  ) => {
    const ok = StorageService.addPersonToProject(projectId, memberData);
    if (ok) {
      setProjects(StorageService.getProjects());
      setPeople(StorageService.getPeople());
    }
    return ok;
  };

  const updateProjectTeamMember = (
    projectId: string,
    personId: string,
    updates: Partial<ProjectTeamMember>
  ) => {
    const ok = StorageService.updateProjectTeamMember(projectId, personId, updates);
    if (ok) {
      setProjects(StorageService.getProjects());
      setPeople(StorageService.getPeople());
    }
    return ok;
  };

  const removePersonFromProject = (projectId: string, personId: string) => {
    const ok = StorageService.removePersonFromProject(projectId, personId);
    if (ok) {
      setProjects(StorageService.getProjects());
      setPeople(StorageService.getPeople());
    }
    return ok;
  };

  const connectPersonToProjects = (
    personId: string,
    projectIds: string[],
    defaultRole?: string
  ) => {
    const ok = StorageService.connectPersonToProjects(personId, projectIds, defaultRole);
    if (ok) {
      setProjects(StorageService.getProjects());
      setPeople(StorageService.getPeople());
    }
    return ok;
  };

  const claimOrLinkPersonAccount = (personId: string, accountEmail?: string) => {
    const updated = StorageService.claimOrLinkPersonAccount(personId, accountEmail);
    if (updated) {
      setPeople(StorageService.getPeople());
    }
    return updated;
  };

  const addOrganization = (orgData: Omit<Organization, 'id' | 'createdAt'>) => {
    const created = StorageService.addOrganization(orgData);
    setOrganizations(StorageService.getOrganizations());
    return created;
  };

  const updateOrganization = (id: string, updates: Partial<Organization>) => {
    const updated = StorageService.updateOrganization(id, updates);
    if (updated) {
      setOrganizations(StorageService.getOrganizations());
    }
    return updated;
  };

  const deleteOrganization = (id: string) => {
    const ok = StorageService.deleteOrganization(id);
    if (ok) {
      setOrganizations(StorageService.getOrganizations());
      setOrganizationMemberships(StorageService.getOrganizationMemberships());
      if (selectedOrganizationId === id) setSelectedOrganizationId(null);
    }
    return ok;
  };

  const addPersonToOrganization = (data: {
    personId: string;
    organizationId: string;
    role: string;
    status?: 'Current' | 'Former' | 'Advisor' | 'Board';
    notes?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    const res = StorageService.addPersonToOrganization(data);
    setOrganizationMemberships(StorageService.getOrganizationMemberships());
    setPeople(StorageService.getPeople());
    return res;
  };

  const updateOrganizationRole = (
    membershipId: string,
    roleOrUpdates: string | Partial<OrganizationMembership>,
    notes?: string
  ) => {
    const updated = StorageService.updateOrganizationRole(membershipId, roleOrUpdates as any, notes);
    if (updated) {
      setOrganizationMemberships(StorageService.getOrganizationMemberships());
    }
    return updated;
  };

  const removePersonFromOrganization = (membershipId: string) => {
    const ok = StorageService.removePersonFromOrganization(membershipId);
    if (ok) {
      setOrganizationMemberships(StorageService.getOrganizationMemberships());
      setPeople(StorageService.getPeople());
    }
    return ok;
  };

  const addInteraction = (intData: Omit<Interaction, 'id' | 'createdAt'>) => {
    const created = StorageService.addInteraction(intData);
    setInteractions(StorageService.getInteractions());
    setPeople(StorageService.getPeople());
    setFollowUps(StorageService.getFollowUps());
    return created;
  };

  const deleteInteraction = (id: string) => {
    const ok = StorageService.deleteInteraction(id);
    if (ok) setInteractions(StorageService.getInteractions());
    return ok;
  };

  const addOpportunity = (oppData: Omit<Opportunity, 'id' | 'createdAt'>) => {
    const created = StorageService.addOpportunity(oppData);
    setOpportunities(StorageService.getOpportunities());
    return created;
  };

  const updateOpportunity = (id: string, updates: Partial<Opportunity>) => {
    const updated = StorageService.updateOpportunity(id, updates);
    if (updated) setOpportunities(StorageService.getOpportunities());
    return updated;
  };

  const deleteOpportunity = (id: string) => {
    const ok = StorageService.deleteOpportunity(id);
    if (ok) setOpportunities(StorageService.getOpportunities());
    return ok;
  };

  const addIntroduction = (introData: Omit<Introduction, 'id' | 'createdAt'>) => {
    const created = StorageService.addIntroduction(introData);
    setIntroductions(StorageService.getIntroductions());
    return created;
  };

  const updateIntroduction = (id: string, updates: Partial<Introduction>) => {
    const updated = StorageService.updateIntroduction(id, updates);
    if (updated) setIntroductions(StorageService.getIntroductions());
    return updated;
  };

  const deleteIntroduction = (id: string) => {
    const ok = StorageService.deleteIntroduction(id);
    if (ok) setIntroductions(StorageService.getIntroductions());
    return ok;
  };

  const addFollowUp = (fuData: Omit<FollowUp, 'id' | 'createdAt'>) => {
    const created = StorageService.addFollowUp(fuData);
    setFollowUps(StorageService.getFollowUps());
    return created;
  };

  const toggleFollowUp = (id: string) => {
    const updated = StorageService.toggleFollowUpComplete(id);
    if (updated) setFollowUps(StorageService.getFollowUps());
    return updated;
  };

  const deleteFollowUp = (id: string) => {
    const ok = StorageService.deleteFollowUp(id);
    if (ok) setFollowUps(StorageService.getFollowUps());
    return ok;
  };

  const addEvent = (evtData: Omit<NetworkEvent, 'id' | 'createdAt'>) => {
    const created = StorageService.addEvent(evtData);
    setEvents(StorageService.getEvents());
    return created;
  };

  const deleteEvent = (id: string) => {
    const ok = StorageService.deleteEvent(id);
    if (ok) setEvents(StorageService.getEvents());
    return ok;
  };

  const addJournalEntry = (entryData: Omit<JournalEntry, 'id' | 'createdAt'>) => {
    const created = StorageService.addJournalEntry(entryData);
    setJournalEntries(StorageService.getJournalEntries());
    return created;
  };

  const deleteJournalEntry = (id: string) => {
    const ok = StorageService.deleteJournalEntry(id);
    if (ok) setJournalEntries(StorageService.getJournalEntries());
    return ok;
  };

  const addProjectMeeting = (meetingData: Omit<ProjectMeeting, 'id' | 'createdAt'>) => {
    const created = StorageService.addProjectMeeting(meetingData);
    setProjectMeetings(StorageService.getProjectMeetings());
    return created;
  };

  const updateProjectMeeting = (id: string, updates: Partial<ProjectMeeting>) => {
    const updated = StorageService.updateProjectMeeting(id, updates);
    if (updated) setProjectMeetings(StorageService.getProjectMeetings());
    return updated;
  };

  const deleteProjectMeeting = (id: string) => {
    const ok = StorageService.deleteProjectMeeting(id);
    if (ok) setProjectMeetings(StorageService.getProjectMeetings());
    return ok;
  };

  const updateUserProfile = (profile: UserProfile) => {
    StorageService.saveUserProfile(profile);
    setUserProfile(profile);
  };

  const refreshAllState = () => {
    setUserProfile(StorageService.getUserProfile());
    setPeople(StorageService.getPeople());
    setProjects(StorageService.getProjects());
    setOrganizations(StorageService.getOrganizations());
    setOrganizationMemberships(StorageService.getOrganizationMemberships());
    setInteractions(StorageService.getInteractions());
    setOpportunities(StorageService.getOpportunities());
    setIntroductions(StorageService.getIntroductions());
    setEvents(StorageService.getEvents());
    setFollowUps(StorageService.getFollowUps());
    setJournalEntries(StorageService.getJournalEntries());
    setProjectMeetings(StorageService.getProjectMeetings());
    setDiscoveries(StorageService.getDiscoveries());
  };

  const resetToDefaultData = () => {
    StorageService.resetToDefaultData();
    refreshAllState();
  };

  const exportAllData = () => StorageService.exportAllData();
  const exportPeopleCSV = () => StorageService.exportPeopleCSV();

  const importData = (jsonStr: string) => {
    const res = StorageService.importData(jsonStr);
    if (res.success) {
      refreshAllState();
    }
    return res;
  };

  return (
    <NetworkContext.Provider
      value={{
        userProfile,
        people,
        projects,
        organizations,
        organizationMemberships,
        interactions,
        opportunities,
        introductions,
        events,
        followUps,
        journalEntries,
        projectMeetings,
        discoveries,
        reminderPreferences,
        updateReminderPreferences,
        activeTab,
        selectedPersonId,
        selectedProjectId,
        selectedOrganizationId,
        modalState,
        theme,
        searchQuery,
        setActiveTab,
        setSelectedPersonId,
        setSelectedProjectId,
        setSelectedOrganizationId,
        openModal,
        closeModal,
        toggleTheme,
        setSearchQuery,
        addPerson,
        updatePerson,
        updateRelationshipScore,
        deletePerson,
        findDuplicatePerson,
        addProject,
        updateProject,
        deleteProject,
        addTaskToProject,
        updateProjectTask,
        deleteProjectTask,
        addMilestoneToProject,
        updateProjectMilestone,
        deleteProjectMilestone,
        addProjectUpdate,
        addPersonToProject,
        updateProjectTeamMember,
        removePersonFromProject,
        connectPersonToProjects,
        claimOrLinkPersonAccount,
        addOrganization,
        updateOrganization,
        deleteOrganization,
        addPersonToOrganization,
        updateOrganizationRole,
        removePersonFromOrganization,
        addInteraction,
        deleteInteraction,
        addOpportunity,
        updateOpportunity,
        deleteOpportunity,
        addIntroduction,
        updateIntroduction,
        deleteIntroduction,
        addFollowUp,
        toggleFollowUp,
        deleteFollowUp,
        addEvent,
        deleteEvent,
        addJournalEntry,
        deleteJournalEntry,
        addProjectMeeting,
        updateProjectMeeting,
        deleteProjectMeeting,
        updateUserProfile,
        resetToDefaultData,
        exportAllData,
        exportPeopleCSV,
        importData,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
};

export const useNetwork = (): NetworkContextType => {
  const context = useContext(NetworkContext);
  if (!context) {
    throw new Error('useNetwork must be used within a NetworkProvider');
  }
  return context;
};
