import {cloud} from './cloud';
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
} from '../types';
import { ReminderService } from './reminderService';
import {
  initialUserProfile,
  initialPeople,
  initialProjects,
  initialOrganizations,
  initialOrganizationMemberships,
  initialInteractions,
  initialOpportunities,
  initialIntroductions,
  initialEvents,
  initialFollowUps,
  initialJournalEntries,
  initialProjectMeetings,
} from '../data/initialData';

const STORAGE_KEYS = {
  USER_PROFILE: 'kith_user_profile_v1',
  PEOPLE: 'kith_people_v1',
  PROJECTS: 'kith_projects_v1',
  ORGANIZATIONS: 'kith_organizations_v1',
  ORG_MEMBERSHIPS: 'kith_org_memberships_v1',
  INTERACTIONS: 'kith_interactions_v1',
  OPPORTUNITIES: 'kith_opportunities_v1',
  INTRODUCTIONS: 'kith_introductions_v1',
  EVENTS: 'kith_events_v1',
  FOLLOW_UPS: 'kith_follow_ups_v1',
  JOURNAL: 'kith_journal_v1',
  PROJECT_MEETINGS: 'kith_project_meetings_v1',
  THEME: 'kith_theme_v1',
};

function getItem<T>(key: string, fallback: T): T {
  try {
    const raw = cloud.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Failed to load ${key} from storage:`, err);
    return fallback;
  }
}

function setItem<T>(key: string, val: T): void {
  try {
    cloud.setItem(key, JSON.stringify(val));
  } catch (err) {
    console.error(`Failed to save ${key} to storage:`, err);
  }
}

export class StorageService {
  // --- Profile ---
  static getUserProfile(): UserProfile {
    return getItem(STORAGE_KEYS.USER_PROFILE, initialUserProfile);
  }

  static saveUserProfile(profile: UserProfile): void {
    setItem(STORAGE_KEYS.USER_PROFILE, profile);
  }

  // --- People ---
  static parseBirthdayComponents(birthday?: string): { day?: number; month?: number; year?: number } {
    if (!birthday) return {};
    const parts = birthday.split(/[-/]/).map((p) => parseInt(p, 10));
    if (parts.length === 3) {
      if (parts[0] > 1000) {
        return { year: parts[0], month: parts[1], day: parts[2] };
      } else {
        return { year: parts[2], month: parts[0], day: parts[1] };
      }
    } else if (parts.length === 2) {
      return { month: parts[0], day: parts[1] };
    }
    return {};
  }

  static getPeople(): Person[] {
    const list = getItem(STORAGE_KEYS.PEOPLE, initialPeople);
    let changed = false;
    const normalized = list.map((p) => {
      // Sync initial birthdays if from older session
      if (p.id === 'person-rahul' && (!p.birthday || p.birthday === '1997-04-12')) {
        p.birthday = '1997-10-02';
        p.birthdayMonth = 10;
        p.birthdayDay = 2;
        p.birthdayYear = 1997;
        changed = true;
      } else if (p.id === 'person-priya' && (!p.birthday || p.birthday === '1993-08-24')) {
        p.birthday = '1993-10-08';
        p.birthdayMonth = 10;
        p.birthdayDay = 8;
        p.birthdayYear = 1993;
        changed = true;
      } else if (p.id === 'person-amit' && (!p.birthday || p.birthday === '1985-06-15')) {
        p.birthday = '1985-10-14';
        p.birthdayMonth = 10;
        p.birthdayDay = 14;
        p.birthdayYear = 1985;
        changed = true;
      } else if (p.id === 'person-marcus' && (!p.birthday || p.birthday === '1980-11-03')) {
        p.birthday = '1980-10-27';
        p.birthdayMonth = 10;
        p.birthdayDay = 27;
        p.birthdayYear = 1980;
        changed = true;
      }

      if (p.birthday && (!p.birthdayDay || !p.birthdayMonth)) {
        const parsed = StorageService.parseBirthdayComponents(p.birthday);
        if (parsed.day && parsed.month) {
          p.birthdayDay = parsed.day;
          p.birthdayMonth = parsed.month;
          if (parsed.year) p.birthdayYear = parsed.year;
          changed = true;
        }
      }
      return p;
    });
    if (changed) {
      setItem(STORAGE_KEYS.PEOPLE, normalized);
    }
    return normalized;
  }

  static savePeople(people: Person[]): void {
    setItem(STORAGE_KEYS.PEOPLE, people);
  }

  static addPerson(person: Omit<Person, 'id' | 'createdAt' | 'updatedAt' | 'scoreHistory'> & { id?: string }): Person {
    const people = this.getPeople();
    const now = new Date().toISOString();
    const bComponents = StorageService.parseBirthdayComponents(person.birthday);
    const newPerson: Person = {
      ...person,
      birthdayDay: person.birthdayDay || bComponents.day,
      birthdayMonth: person.birthdayMonth || bComponents.month,
      birthdayYear: person.birthdayYear || bComponents.year,
      id: person.id || `person-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      scoreHistory: [
        {
          date: now.split('T')[0],
          score: person.relationshipScore || 5,
          reason: 'Initial relationship score',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    people.unshift(newPerson);
    this.savePeople(people);
    return newPerson;
  }

  static updatePerson(id: string, updates: Partial<Person>): Person | null {
    const people = this.getPeople();
    const index = people.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const current = people[index];
    const now = new Date().toISOString();

    // Track score change in history if score changed
    let updatedHistory = current.scoreHistory || [];
    if (updates.relationshipScore !== undefined && updates.relationshipScore !== current.relationshipScore) {
      updatedHistory = [
        ...updatedHistory,
        {
          date: now.split('T')[0],
          score: updates.relationshipScore,
          reason: 'Updated score',
        },
      ];
    }

    let bUpdates = {};
    if (updates.birthday) {
      const bComponents = StorageService.parseBirthdayComponents(updates.birthday);
      bUpdates = {
        birthdayDay: updates.birthdayDay || bComponents.day,
        birthdayMonth: updates.birthdayMonth || bComponents.month,
        birthdayYear: updates.birthdayYear || bComponents.year,
      };
    }

    const updated: Person = {
      ...current,
      ...updates,
      ...bUpdates,
      scoreHistory: updatedHistory,
      updatedAt: now,
    };

    people[index] = updated;
    this.savePeople(people);
    return updated;
  }

  static updateRelationshipScore(id: string, newScore: number, reason?: string): Person | null {
    const people = this.getPeople();
    const index = people.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const current = people[index];
    const now = new Date().toISOString();
    const clamped = Math.max(1, Math.min(10, Math.round(newScore)));

    const updatedHistory = [
      ...(current.scoreHistory || []),
      {
        date: now.split('T')[0],
        score: clamped,
        reason: reason || 'Manual score update',
      },
    ];

    const updated: Person = {
      ...current,
      relationshipScore: clamped,
      scoreHistory: updatedHistory,
      updatedAt: now,
    };

    people[index] = updated;
    this.savePeople(people);
    return updated;
  }

  static deletePerson(id: string): boolean {
    const people = this.getPeople();
    const filtered = people.filter((p) => p.id !== id);
    if (filtered.length === people.length) return false;
    this.savePeople(filtered);

    // Also remove memberships for this person
    const memberships = this.getOrganizationMemberships().filter((m) => m.personId !== id);
    this.saveOrganizationMemberships(memberships);
    return true;
  }

  static findDuplicatePerson(query: { name?: string; email?: string; phone?: string }): Person | null {
    const people = this.getPeople();
    const qName = query.name?.trim().toLowerCase();
    const qEmail = query.email?.trim().toLowerCase();
    const qPhone = query.phone?.replace(/[^0-9]/g, '');

    for (const p of people) {
      if (qEmail && p.email && p.email.trim().toLowerCase() === qEmail) {
        return p;
      }
      if (qPhone && p.phone && p.phone.replace(/[^0-9]/g, '') === qPhone) {
        return p;
      }
      if (qName && p.fullName.trim().toLowerCase() === qName) {
        return p;
      }
    }
    return null;
  }

  // --- Projects ---
  static getProjects(): Project[] {
    const list = getItem(STORAGE_KEYS.PROJECTS, initialProjects);
    let changed = false;
    const normalized = list.map((p) => {
      // Backfill tasks, milestones, updates, ownerPersonId, progress from initialProjects if missing
      const initMatch = initialProjects.find((ip) => ip.id === p.id);
      if (initMatch) {
        if (!p.tasks || p.tasks.length === 0) {
          p.tasks = initMatch.tasks || [];
          changed = true;
        }
        if (!p.milestones || p.milestones.length === 0) {
          p.milestones = initMatch.milestones || [];
          changed = true;
        }
        if (!p.updates || p.updates.length === 0) {
          p.updates = initMatch.updates || [];
          changed = true;
        }
        if (!p.ownerPersonId && initMatch.ownerPersonId) {
          p.ownerPersonId = initMatch.ownerPersonId;
          changed = true;
        }
      }
      if (!p.tasks) p.tasks = [];
      if (!p.milestones) p.milestones = [];
      if (!p.updates) p.updates = [];
      if (p.progress === undefined) {
        if (p.tasks.length > 0) {
          const completedCount = p.tasks.filter((t) => t.status === 'Completed').length;
          p.progress = Math.round((completedCount / p.tasks.length) * 100);
        } else {
          p.progress = p.status === 'Completed' ? 100 : 0;
        }
        changed = true;
      }
      return p;
    });

    if (changed) {
      setItem(STORAGE_KEYS.PROJECTS, normalized);
    }
    return normalized;
  }

  static saveProjects(projects: Project[]): void {
    setItem(STORAGE_KEYS.PROJECTS, projects);
  }

  static addProject(proj: Omit<Project, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Project {
    const projects = this.getProjects();
    const now = new Date().toISOString();
    const newProj: Project = {
      ...proj,
      id: proj.id || `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      tasks: proj.tasks || [],
      milestones: proj.milestones || [],
      updates: proj.updates || [],
      progress: proj.progress || 0,
      createdAt: now,
      updatedAt: now,
    };
    projects.unshift(newProj);
    this.saveProjects(projects);
    return newProj;
  }

  static updateProject(id: string, updates: Partial<Project>): Project | null {
    const projects = this.getProjects();
    const index = projects.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const current = projects[index];
    const merged = { ...current, ...updates };

    if (merged.tasks && merged.tasks.length > 0) {
      const completedCount = merged.tasks.filter((t) => t.status === 'Completed').length;
      merged.progress = Math.round((completedCount / merged.tasks.length) * 100);
    }

    const updated: Project = {
      ...merged,
      updatedAt: new Date().toISOString(),
    };
    projects[index] = updated;
    this.saveProjects(projects);
    return updated;
  }

  static deleteProject(id: string): boolean {
    const projects = this.getProjects();
    const target = projects.find((p) => p.id === id);
    const filtered = projects.filter((p) => p.id !== id);
    if (filtered.length === projects.length) return false;
    this.saveProjects(filtered);

    // Cancel any scheduled reminders for this project's tasks and milestones
    if (target?.tasks) {
      target.tasks.forEach((t) => ReminderService.cancelReminder(t.id));
    }
    if (target?.milestones) {
      target.milestones.forEach((m) => ReminderService.cancelReminder(m.id));
    }

    return true;
  }

  // --- Project Tasks ---
  static addTaskToProject(
    projectId: string,
    taskData: Omit<ProjectTask, 'id' | 'createdAt'> & { id?: string }
  ): ProjectTask | null {
    const projects = this.getProjects();
    const pIndex = projects.findIndex((p) => p.id === projectId);
    if (pIndex === -1) return null;

    const project = projects[pIndex];
    const now = new Date().toISOString();
    const newTask: ProjectTask = {
      ...taskData,
      id: taskData.id || `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId,
      createdAt: now,
    };

    const tasks = [...(project.tasks || []), newTask];
    const completedCount = tasks.filter((t) => t.status === 'Completed').length;
    const progress = Math.round((completedCount / tasks.length) * 100);

    projects[pIndex] = {
      ...project,
      tasks,
      progress,
      updatedAt: now,
    };
    this.saveProjects(projects);

    if (newTask.dueDate) {
      ReminderService.scheduleOrUpdateReminder({
        itemType: 'task',
        itemId: newTask.id,
        projectId,
        title: `${project.name}: ${newTask.title}`,
        targetDate: newTask.dueDate,
        override: newTask.reminderSetting,
        isCompletedOrCancelled: newTask.status === 'Completed',
      });
    }

    return newTask;
  }

  static updateProjectTask(projectId: string, taskId: string, updates: Partial<ProjectTask>): boolean {
    const projects = this.getProjects();
    const pIndex = projects.findIndex((p) => p.id === projectId);
    if (pIndex === -1) return false;

    const project = projects[pIndex];
    const tasks = project.tasks || [];
    const tIndex = tasks.findIndex((t) => t.id === taskId);
    if (tIndex === -1) return false;

    const now = new Date().toISOString();
    const current = tasks[tIndex];
    const isNowCompleted = updates.status === 'Completed' && current.status !== 'Completed';
    const isUncompleted = updates.status && updates.status !== 'Completed' && current.status === 'Completed';

    const updatedTask: ProjectTask = {
      ...current,
      ...updates,
      completedAt: isNowCompleted ? now : isUncompleted ? undefined : current.completedAt,
      updatedAt: now,
    };

    // Guard against invalid date ranges where startDate is after dueDate
    if (updatedTask.startDate && updatedTask.dueDate && updatedTask.startDate > updatedTask.dueDate) {
      return false;
    }

    tasks[tIndex] = updatedTask;
    const completedCount = tasks.filter((t) => t.status === 'Completed').length;
    const progress = Math.round((completedCount / tasks.length) * 100);

    projects[pIndex] = {
      ...project,
      tasks,
      progress,
      updatedAt: now,
    };
    this.saveProjects(projects);

    if (updatedTask.status === 'Completed' || !updatedTask.dueDate) {
      ReminderService.cancelReminder(updatedTask.id);
    } else {
      ReminderService.scheduleOrUpdateReminder({
        itemType: 'task',
        itemId: updatedTask.id,
        projectId,
        title: `${project.name}: ${updatedTask.title}`,
        targetDate: updatedTask.dueDate,
        override: updatedTask.reminderSetting,
        isCompletedOrCancelled: false,
      });
    }

    return true;
  }

  static deleteProjectTask(projectId: string, taskId: string): boolean {
    const projects = this.getProjects();
    const pIndex = projects.findIndex((p) => p.id === projectId);
    if (pIndex === -1) return false;

    const project = projects[pIndex];
    const tasks = (project.tasks || []).filter((t) => t.id !== taskId);
    const completedCount = tasks.filter((t) => t.status === 'Completed').length;
    const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : project.progress;

    projects[pIndex] = {
      ...project,
      tasks,
      progress,
      updatedAt: new Date().toISOString(),
    };
    this.saveProjects(projects);
    ReminderService.cancelReminder(taskId);
    return true;
  }

  // --- Project Milestones ---
  static addMilestoneToProject(
    projectId: string,
    milestoneData: Omit<ProjectMilestone, 'id'> & { id?: string }
  ): ProjectMilestone | null {
    const projects = this.getProjects();
    const pIndex = projects.findIndex((p) => p.id === projectId);
    if (pIndex === -1) return null;

    const project = projects[pIndex];
    const newMilestone: ProjectMilestone = {
      ...milestoneData,
      id: milestoneData.id || `ms-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId,
    };

    const milestones = [...(project.milestones || []), newMilestone];
    projects[pIndex] = {
      ...project,
      milestones,
      updatedAt: new Date().toISOString(),
    };
    this.saveProjects(projects);

    if (newMilestone.dueDate) {
      ReminderService.scheduleOrUpdateReminder({
        itemType: 'milestone',
        itemId: newMilestone.id,
        projectId,
        title: `${project.name} Milestone: ${newMilestone.title}`,
        targetDate: newMilestone.dueDate,
        override: newMilestone.reminderSetting,
        isCompletedOrCancelled: newMilestone.status === 'Completed',
      });
    }

    return newMilestone;
  }

  static updateProjectMilestone(projectId: string, milestoneId: string, updates: Partial<ProjectMilestone>): boolean {
    const projects = this.getProjects();
    const pIndex = projects.findIndex((p) => p.id === projectId);
    if (pIndex === -1) return false;

    const project = projects[pIndex];
    const milestones = project.milestones || [];
    const mIndex = milestones.findIndex((m) => m.id === milestoneId);
    if (mIndex === -1) return false;

    const now = new Date().toISOString();
    const current = milestones[mIndex];
    const isNowCompleted = updates.status === 'Completed' && current.status !== 'Completed';

    const updatedMilestone: ProjectMilestone = {
      ...current,
      ...updates,
      completedAt: isNowCompleted ? now : updates.status === 'Pending' ? undefined : current.completedAt,
    };

    milestones[mIndex] = updatedMilestone;
    projects[pIndex] = {
      ...project,
      milestones,
      updatedAt: now,
    };
    this.saveProjects(projects);

    if (updatedMilestone.status === 'Completed') {
      ReminderService.cancelReminder(updatedMilestone.id);
    } else if (updatedMilestone.dueDate) {
      ReminderService.scheduleOrUpdateReminder({
        itemType: 'milestone',
        itemId: updatedMilestone.id,
        projectId,
        title: `${project.name} Milestone: ${updatedMilestone.title}`,
        targetDate: updatedMilestone.dueDate,
        override: updatedMilestone.reminderSetting,
        isCompletedOrCancelled: false,
      });
    }

    return true;
  }

  static deleteProjectMilestone(projectId: string, milestoneId: string): boolean {
    const projects = this.getProjects();
    const pIndex = projects.findIndex((p) => p.id === projectId);
    if (pIndex === -1) return false;

    const project = projects[pIndex];
    const milestones = (project.milestones || []).filter((m) => m.id !== milestoneId);

    projects[pIndex] = {
      ...project,
      milestones,
      updatedAt: new Date().toISOString(),
    };
    this.saveProjects(projects);
    ReminderService.cancelReminder(milestoneId);
    return true;
  }

  // --- Project Updates ---
  static addProjectUpdate(projectId: string, content: string, authorName?: string): ProjectUpdate | null {
    const projects = this.getProjects();
    const pIndex = projects.findIndex((p) => p.id === projectId);
    if (pIndex === -1) return null;

    const project = projects[pIndex];
    const now = new Date().toISOString();
    const newUpdate: ProjectUpdate = {
      id: `upd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId,
      date: now.split('T')[0],
      authorName: authorName || this.getUserProfile().fullName,
      content: content.trim(),
      createdAt: now,
    };

    const updates = [newUpdate, ...(project.updates || [])];
    projects[pIndex] = {
      ...project,
      updates,
      updatedAt: now,
    };
    this.saveProjects(projects);
    return newUpdate;
  }

  // --- Project <-> Person Team Relationships ---
  static addPersonToProject(
    projectId: string,
    memberData: {
      personId: string;
      role: string;
      responsibilities?: string;
      dateAdded?: string;
      status?: string;
      notes?: string;
    }
  ): boolean {
    const projects = this.getProjects();
    const pIndex = projects.findIndex((p) => p.id === projectId);
    if (pIndex === -1) return false;

    const project = projects[pIndex];
    const currentTeam = project.teamMembers || [];
    const memberIndex = currentTeam.findIndex((m) => m.personId === memberData.personId);

    const now = new Date().toISOString();
    const newMember: ProjectTeamMember = {
      personId: memberData.personId,
      role: memberData.role || 'Collaborator',
      responsibilities: memberData.responsibilities || '',
      dateAdded: memberData.dateAdded || now.split('T')[0],
      status: memberData.status || 'Active',
      notes: memberData.notes || '',
    };

    if (memberIndex !== -1) {
      currentTeam[memberIndex] = {
        ...currentTeam[memberIndex],
        ...newMember,
      };
    } else {
      currentTeam.push(newMember);
    }

    projects[pIndex] = {
      ...project,
      teamMembers: currentTeam,
      updatedAt: now,
    };
    this.saveProjects(projects);

    // Keep Person's projectIds synced without duplicates
    const people = this.getPeople();
    const personIndex = people.findIndex((p) => p.id === memberData.personId);
    if (personIndex !== -1) {
      const curProjectIds = people[personIndex].projectIds || [];
      if (!curProjectIds.includes(projectId)) {
        people[personIndex] = {
          ...people[personIndex],
          projectIds: [...curProjectIds, projectId],
          updatedAt: now,
        };
        this.savePeople(people);
      }
    }

    return true;
  }

  static updateProjectTeamMember(
    projectId: string,
    personId: string,
    updates: Partial<ProjectTeamMember>
  ): boolean {
    const projects = this.getProjects();
    const pIndex = projects.findIndex((p) => p.id === projectId);
    if (pIndex === -1) return false;

    const project = projects[pIndex];
    const currentTeam = project.teamMembers || [];
    const memberIndex = currentTeam.findIndex((m) => m.personId === personId);
    if (memberIndex === -1) return false;

    const now = new Date().toISOString();
    currentTeam[memberIndex] = {
      ...currentTeam[memberIndex],
      ...updates,
    };

    projects[pIndex] = {
      ...project,
      teamMembers: currentTeam,
      updatedAt: now,
    };
    this.saveProjects(projects);

    // If previousProjectIds were supplied, also connect person to those previous projects
    if (updates.previousProjectIds && updates.previousProjectIds.length > 0) {
      this.connectPersonToProjects(personId, updates.previousProjectIds, currentTeam[memberIndex].role);
    }

    return true;
  }

  static removePersonFromProject(projectId: string, personId: string): boolean {
    const projects = this.getProjects();
    const pIndex = projects.findIndex((p) => p.id === projectId);
    if (pIndex === -1) return false;

    const project = projects[pIndex];
    const currentTeam = (project.teamMembers || []).filter((m) => m.personId !== personId);
    const now = new Date().toISOString();

    projects[pIndex] = {
      ...project,
      teamMembers: currentTeam,
      updatedAt: now,
    };
    this.saveProjects(projects);

    // Remove from person's projectIds
    const people = this.getPeople();
    const personIndex = people.findIndex((p) => p.id === personId);
    if (personIndex !== -1) {
      people[personIndex] = {
        ...people[personIndex],
        projectIds: (people[personIndex].projectIds || []).filter((id) => id !== projectId),
        updatedAt: now,
      };
      this.savePeople(people);
    }

    return true;
  }

  static connectPersonToProjects(
    personId: string,
    projectIds: string[],
    defaultRole: string = 'Collaborator'
  ): boolean {
    if (!projectIds || projectIds.length === 0) return false;
    const projects = this.getProjects();
    const now = new Date().toISOString();
    let anyProjectChanged = false;

    projectIds.forEach((projId) => {
      const pIndex = projects.findIndex((p) => p.id === projId);
      if (pIndex !== -1) {
        const p = projects[pIndex];
        const team = p.teamMembers || [];
        const exists = team.some((m) => m.personId === personId);
        if (!exists) {
          team.push({
            personId,
            role: defaultRole,
            dateAdded: now.split('T')[0],
            status: 'Active',
          });
          projects[pIndex] = {
            ...p,
            teamMembers: team,
            updatedAt: now,
          };
          anyProjectChanged = true;
        }
      }
    });

    if (anyProjectChanged) {
      this.saveProjects(projects);
    }

    // Sync person's projectIds
    const people = this.getPeople();
    const personIndex = people.findIndex((p) => p.id === personId);
    if (personIndex !== -1) {
      const cur = new Set(people[personIndex].projectIds || []);
      projectIds.forEach((id) => cur.add(id));
      people[personIndex] = {
        ...people[personIndex],
        projectIds: Array.from(cur),
        updatedAt: now,
      };
      this.savePeople(people);
    }

    return true;
  }

  static claimOrLinkPersonAccount(
    personId: string,
    accountEmail?: string
  ): Person | null {
    const people = this.getPeople();
    const index = people.findIndex((p) => p.id === personId);
    if (index === -1) return null;

    const person = people[index];
    const now = new Date().toISOString();
    const updated: Person = {
      ...person,
      accountStatus: 'Linked Account',
      linkedAccountId: `usr-act-${Date.now()}`,
      linkedAccountEmail: accountEmail || person.email || 'connected@synapse.network',
      updatedAt: now,
    };

    people[index] = updated;
    this.savePeople(people);
    return updated;
  }

  // --- Organizations ---
  static getOrganizations(): Organization[] {
    return getItem(STORAGE_KEYS.ORGANIZATIONS, initialOrganizations);
  }

  static saveOrganizations(orgs: Organization[]): void {
    setItem(STORAGE_KEYS.ORGANIZATIONS, orgs);
  }

  static addOrganization(org: Omit<Organization, 'id' | 'createdAt'> & { id?: string }): Organization {
    const orgs = this.getOrganizations();
    const newOrg: Organization = {
      ...org,
      id: org.id || `org-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    orgs.unshift(newOrg);
    this.saveOrganizations(orgs);
    return newOrg;
  }

  static updateOrganization(id: string, updates: Partial<Organization>): Organization | null {
    const orgs = this.getOrganizations();
    const index = orgs.findIndex((o) => o.id === id);
    if (index === -1) return null;
    const updated = { ...orgs[index], ...updates };
    orgs[index] = updated;
    this.saveOrganizations(orgs);
    return updated;
  }

  static deleteOrganization(id: string): boolean {
    const orgs = this.getOrganizations();
    const filtered = orgs.filter((o) => o.id !== id);
    if (filtered.length === orgs.length) return false;
    this.saveOrganizations(filtered);

    // Also remove memberships for this organization
    const memberships = this.getOrganizationMemberships().filter((m) => m.organizationId !== id);
    this.saveOrganizationMemberships(memberships);
    return true;
  }

  // --- Organization Memberships (Person <-> Organization) ---
  static getOrganizationMemberships(): OrganizationMembership[] {
    return getItem(STORAGE_KEYS.ORG_MEMBERSHIPS, initialOrganizationMemberships);
  }

  static saveOrganizationMemberships(memberships: OrganizationMembership[]): void {
    setItem(STORAGE_KEYS.ORG_MEMBERSHIPS, memberships);
  }

  static addPersonToOrganization(data: {
    personId: string;
    organizationId: string;
    role: string;
    status?: 'Current' | 'Former' | 'Advisor' | 'Board';
    notes?: string;
    startDate?: string;
    endDate?: string;
  }): { membership: OrganizationMembership; alreadyExists: boolean } {
    const memberships = this.getOrganizationMemberships();
    const existing = memberships.find(
      (m) => m.personId === data.personId && m.organizationId === data.organizationId
    );

    if (existing) {
      return { membership: existing, alreadyExists: true };
    }

    const now = new Date().toISOString();
    const newMembership: OrganizationMembership = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      personId: data.personId,
      organizationId: data.organizationId,
      role: data.role || 'Member',
      status: data.status || 'Current',
      notes: data.notes || '',
      startDate: data.startDate,
      endDate: data.endDate,
      createdAt: now,
      updatedAt: now,
    };

    memberships.unshift(newMembership);
    this.saveOrganizationMemberships(memberships);

    // Keep Person's organizationIds array synced without duplicates
    const people = this.getPeople();
    const pIndex = people.findIndex((p) => p.id === data.personId);
    if (pIndex !== -1) {
      const currentOrgIds = people[pIndex].organizationIds || [];
      if (!currentOrgIds.includes(data.organizationId)) {
        people[pIndex] = {
          ...people[pIndex],
          organizationIds: [...currentOrgIds, data.organizationId],
          updatedAt: now,
        };
        this.savePeople(people);
      }
    }

    return { membership: newMembership, alreadyExists: false };
  }

  static updateOrganizationRole(
    membershipId: string,
    roleOrUpdates: string | Partial<OrganizationMembership>,
    notes?: string
  ): OrganizationMembership | null {
    const memberships = this.getOrganizationMemberships();
    const index = memberships.findIndex((m) => m.id === membershipId);
    if (index === -1) return null;

    let updatedFields: Partial<OrganizationMembership> = {};
    if (typeof roleOrUpdates === 'string') {
      updatedFields = {
        role: roleOrUpdates,
        notes: notes !== undefined ? notes : memberships[index].notes,
      };
    } else {
      updatedFields = { ...roleOrUpdates };
      if (notes !== undefined) {
        updatedFields.notes = notes;
      }
    }

    const updated: OrganizationMembership = {
      ...memberships[index],
      ...updatedFields,
      updatedAt: new Date().toISOString(),
    };

    memberships[index] = updated;
    this.saveOrganizationMemberships(memberships);
    return updated;
  }

  static removePersonFromOrganization(membershipId: string): boolean {
    const memberships = this.getOrganizationMemberships();
    const target = memberships.find((m) => m.id === membershipId);
    if (!target) return false;

    const filtered = memberships.filter((m) => m.id !== membershipId);
    this.saveOrganizationMemberships(filtered);

    // Check if person has any other membership in this organization
    const hasOtherInOrg = filtered.some(
      (m) => m.personId === target.personId && m.organizationId === target.organizationId
    );

    // If no other membership, remove organizationId from person's organizationIds
    if (!hasOtherInOrg) {
      const people = this.getPeople();
      const pIndex = people.findIndex((p) => p.id === target.personId);
      if (pIndex !== -1) {
        people[pIndex] = {
          ...people[pIndex],
          organizationIds: (people[pIndex].organizationIds || []).filter(
            (oid) => oid !== target.organizationId
          ),
          updatedAt: new Date().toISOString(),
        };
        this.savePeople(people);
      }
    }

    return true;
  }

  static removePersonFromOrganizationByIds(personId: string, organizationId: string): boolean {
    const memberships = this.getOrganizationMemberships();
    const target = memberships.find(
      (m) => m.personId === personId && m.organizationId === organizationId
    );
    if (!target) return false;
    return this.removePersonFromOrganization(target.id);
  }

  static getMembershipsForOrganization(organizationId: string): OrganizationMembership[] {
    return this.getOrganizationMemberships().filter((m) => m.organizationId === organizationId);
  }

  static getMembershipsForPerson(personId: string): OrganizationMembership[] {
    return this.getOrganizationMemberships().filter((m) => m.personId === personId);
  }

  // --- Interactions ---
  static getInteractions(): Interaction[] {
    return getItem(STORAGE_KEYS.INTERACTIONS, initialInteractions);
  }

  static saveInteractions(ints: Interaction[]): void {
    setItem(STORAGE_KEYS.INTERACTIONS, ints);
  }

  static addInteraction(int: Omit<Interaction, 'id' | 'createdAt'> & { id?: string }): Interaction {
    const ints = this.getInteractions();
    const newInt: Interaction = {
      ...int,
      id: int.id || `int-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    ints.unshift(newInt);
    this.saveInteractions(ints);

    // Update person's last interaction info
    const person = this.getPeople().find((p) => p.id === int.personId);
    if (person) {
      this.updatePerson(person.id, {
        lastInteractionDate: int.date,
        lastInteractionType: int.type,
        lastInteractionSummary: int.summary,
      });
    }

    // Auto-create follow-up if specified
    if (int.followUpDate && int.followUpReason) {
      this.addFollowUp({
        personId: int.personId,
        reason: int.followUpReason,
        dueDate: int.followUpDate,
        projectId: int.projectId,
        isCompleted: false,
      });
    }

    return newInt;
  }

  static deleteInteraction(id: string): boolean {
    const ints = this.getInteractions();
    const filtered = ints.filter((i) => i.id !== id);
    if (filtered.length === ints.length) return false;
    this.saveInteractions(filtered);
    return true;
  }

  // --- Opportunities ---
  static getOpportunities(): Opportunity[] {
    return getItem(STORAGE_KEYS.OPPORTUNITIES, initialOpportunities);
  }

  static saveOpportunities(opps: Opportunity[]): void {
    setItem(STORAGE_KEYS.OPPORTUNITIES, opps);
  }

  static addOpportunity(opp: Omit<Opportunity, 'id' | 'createdAt'> & { id?: string }): Opportunity {
    const opps = this.getOpportunities();
    const newOpp: Opportunity = {
      ...opp,
      id: opp.id || `opp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    opps.unshift(newOpp);
    this.saveOpportunities(opps);
    return newOpp;
  }

  static updateOpportunity(id: string, updates: Partial<Opportunity>): Opportunity | null {
    const opps = this.getOpportunities();
    const index = opps.findIndex((o) => o.id === id);
    if (index === -1) return null;
    const updated = { ...opps[index], ...updates };
    opps[index] = updated;
    this.saveOpportunities(opps);
    return updated;
  }

  static deleteOpportunity(id: string): boolean {
    const opps = this.getOpportunities();
    const filtered = opps.filter((o) => o.id !== id);
    if (filtered.length === opps.length) return false;
    this.saveOpportunities(filtered);
    return true;
  }

  // --- Introductions ---
  static getIntroductions(): Introduction[] {
    return getItem(STORAGE_KEYS.INTRODUCTIONS, initialIntroductions);
  }

  static saveIntroductions(intros: Introduction[]): void {
    setItem(STORAGE_KEYS.INTRODUCTIONS, intros);
  }

  static addIntroduction(intro: Omit<Introduction, 'id' | 'createdAt'> & { id?: string }): Introduction {
    const intros = this.getIntroductions();
    const newIntro: Introduction = {
      ...intro,
      id: intro.id || `intro-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    intros.unshift(newIntro);
    this.saveIntroductions(intros);
    return newIntro;
  }

  static updateIntroduction(id: string, updates: Partial<Introduction>): Introduction | null {
    const intros = this.getIntroductions();
    const index = intros.findIndex((i) => i.id === id);
    if (index === -1) return null;
    const updated = { ...intros[index], ...updates };
    intros[index] = updated;
    this.saveIntroductions(intros);
    return updated;
  }

  static deleteIntroduction(id: string): boolean {
    const intros = this.getIntroductions();
    const filtered = intros.filter((i) => i.id !== id);
    if (filtered.length === intros.length) return false;
    this.saveIntroductions(filtered);
    return true;
  }

  // --- Follow Ups ---
  static getFollowUps(): FollowUp[] {
    return getItem(STORAGE_KEYS.FOLLOW_UPS, initialFollowUps);
  }

  static saveFollowUps(fus: FollowUp[]): void {
    setItem(STORAGE_KEYS.FOLLOW_UPS, fus);
  }

  static addFollowUp(fu: Omit<FollowUp, 'id' | 'createdAt'> & { id?: string }): FollowUp {
    const fus = this.getFollowUps();
    const newFu: FollowUp = {
      ...fu,
      id: fu.id || `fu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    fus.unshift(newFu);
    this.saveFollowUps(fus);
    return newFu;
  }

  static toggleFollowUpComplete(id: string): FollowUp | null {
    const fus = this.getFollowUps();
    const index = fus.findIndex((f) => f.id === id);
    if (index === -1) return null;

    const current = fus[index];
    const isCompleted = !current.isCompleted;
    const updated: FollowUp = {
      ...current,
      isCompleted,
      completedDate: isCompleted ? new Date().toISOString() : undefined,
    };
    fus[index] = updated;
    this.saveFollowUps(fus);
    return updated;
  }

  static deleteFollowUp(id: string): boolean {
    const fus = this.getFollowUps();
    const filtered = fus.filter((f) => f.id !== id);
    if (filtered.length === fus.length) return false;
    this.saveFollowUps(filtered);
    return true;
  }

  // --- Events ---
  static getEvents(): NetworkEvent[] {
    return getItem(STORAGE_KEYS.EVENTS, initialEvents);
  }

  static saveEvents(events: NetworkEvent[]): void {
    setItem(STORAGE_KEYS.EVENTS, events);
  }

  static addEvent(evt: Omit<NetworkEvent, 'id' | 'createdAt'> & { id?: string }): NetworkEvent {
    const events = this.getEvents();
    const newEvt: NetworkEvent = {
      ...evt,
      id: evt.id || `event-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    events.unshift(newEvt);
    this.saveEvents(events);
    return newEvt;
  }

  static deleteEvent(id: string): boolean {
    const events = this.getEvents();
    const filtered = events.filter((e) => e.id !== id);
    if (filtered.length === events.length) return false;
    this.saveEvents(filtered);
    return true;
  }

  // --- Journal ---
  static getJournalEntries(): JournalEntry[] {
    return getItem(STORAGE_KEYS.JOURNAL, initialJournalEntries);
  }

  static saveJournalEntries(entries: JournalEntry[]): void {
    setItem(STORAGE_KEYS.JOURNAL, entries);
  }

  static addJournalEntry(entry: Omit<JournalEntry, 'id' | 'createdAt'> & { id?: string }): JournalEntry {
    const entries = this.getJournalEntries();
    const newEntry: JournalEntry = {
      ...entry,
      id: entry.id || `journal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    entries.unshift(newEntry);
    this.saveJournalEntries(entries);
    return newEntry;
  }

  static deleteJournalEntry(id: string): boolean {
    const entries = this.getJournalEntries();
    const filtered = entries.filter((e) => e.id !== id);
    if (filtered.length === entries.length) return false;
    this.saveJournalEntries(filtered);
    return true;
  }

  // --- Project Meetings ---
  static getProjectMeetings(): ProjectMeeting[] {
    return getItem(STORAGE_KEYS.PROJECT_MEETINGS, initialProjectMeetings);
  }

  static saveProjectMeetings(meetings: ProjectMeeting[]): void {
    setItem(STORAGE_KEYS.PROJECT_MEETINGS, meetings);
  }

  static addProjectMeeting(
    meeting: Omit<ProjectMeeting, 'id' | 'createdAt'> & { id?: string }
  ): ProjectMeeting {
    const meetings = this.getProjectMeetings();
    const now = new Date().toISOString();
    const newMeeting: ProjectMeeting = {
      ...meeting,
      id: meeting.id || `meet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      meetingId: meeting.meetingId || meeting.id || `meet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: now,
    };
    meetings.unshift(newMeeting);
    this.saveProjectMeetings(meetings);

    if (newMeeting.date) {
      ReminderService.scheduleOrUpdateReminder({
        itemType: 'meeting',
        itemId: newMeeting.id,
        projectId: newMeeting.projectId,
        title: `Meeting: ${newMeeting.title}`,
        targetDate: newMeeting.date,
        targetTime: newMeeting.startTime,
        override: newMeeting.reminderSetting,
        isCompletedOrCancelled:
          newMeeting.meetingStatus === 'Completed' || newMeeting.meetingStatus === 'Cancelled',
      });
    }

    return newMeeting;
  }

  static updateProjectMeeting(
    id: string,
    updates: Partial<ProjectMeeting>
  ): ProjectMeeting | null {
    const meetings = this.getProjectMeetings();
    const index = meetings.findIndex((m) => m.id === id || m.meetingId === id);
    if (index === -1) return null;

    const updated: ProjectMeeting = {
      ...meetings[index],
      ...updates,
    };
    meetings[index] = updated;
    this.saveProjectMeetings(meetings);

    if (updated.meetingStatus === 'Completed' || updated.meetingStatus === 'Cancelled') {
      ReminderService.cancelReminder(updated.id);
    } else if (updated.date) {
      ReminderService.scheduleOrUpdateReminder({
        itemType: 'meeting',
        itemId: updated.id,
        projectId: updated.projectId,
        title: `Meeting: ${updated.title}`,
        targetDate: updated.date,
        targetTime: updated.startTime,
        override: updated.reminderSetting,
        isCompletedOrCancelled: false,
      });
    }

    return updated;
  }

  static deleteProjectMeeting(id: string): boolean {
    const meetings = this.getProjectMeetings();
    const filtered = meetings.filter((m) => m.id !== id && m.meetingId !== id);
    if (filtered.length === meetings.length) return false;
    this.saveProjectMeetings(filtered);
    ReminderService.cancelReminder(id);
    return true;
  }

  static getMeetingsForProject(projectId: string): ProjectMeeting[] {
    return this.getProjectMeetings().filter((m) => m.projectId === projectId);
  }

  // --- Discoveries & Serendipity ---
  static getDiscoveries(): NetworkDiscovery[] {
    const people = this.getPeople().filter((p) => !p.isArchived);
    const projects = this.getProjects().filter((p) => !p.isArchived);
    const discoveries: NetworkDiscovery[] = [];

    // 1. Cross-industry intersection: Technology + Construction + Architecture
    const techPerson = people.find((p) => p.categories.includes('Technology') || p.skills.includes('Python'));
    const archPerson = people.find(
      (p) => p.categories.includes('Architecture') && (!techPerson || p.id !== techPerson.id)
    );
    const civilPerson = people.find(
      (p) =>
        (p.categories.includes('Construction') || p.skills.includes('Structural Code Auditing') || p.industry.includes('Construction')) &&
        (!techPerson || p.id !== techPerson.id) &&
        (!archPerson || p.id !== archPerson.id)
    );

    if (techPerson && archPerson && civilPerson) {
      discoveries.push({
        id: 'disc-synergy-1',
        title: 'Built Environment Automated Compliance Synergy',
        description: `${techPerson.fullName} (${techPerson.company}) has algorithmic AI modeling capabilities, while ${archPerson.fullName} (${archPerson.company}) controls real-world building models, and ${civilPerson.fullName} validates municipal byelaws.`,
        personIds: Array.from(new Set([techPerson.id, archPerson.id, civilPerson.id])),
        reason: 'Complementary triad across software, architectural design, and regulatory certification.',
        type: 'synergy',
      });
    }

    // 2. High value agritech & climate capital intersection
    const agriPerson = people.find((p) => p.categories.includes('Agriculture') || p.industry.includes('Agriculture'));
    const investor = people.find(
      (p) =>
        (p.relationshipTypes.includes('Investor') || p.categories.includes('Finance')) &&
        (!agriPerson || p.id !== agriPerson.id)
    );
    if (agriPerson && investor) {
      discoveries.push({
        id: 'disc-capital-1',
        title: 'Agricultural IoT Seed Syndicate Opportunity',
        description: `${agriPerson.fullName} is expanding field telemetry in regenerative agriculture; ${investor.fullName} leads early physical economy climate tech investments.`,
        personIds: Array.from(new Set([agriPerson.id, investor.id])),
        reason: 'Direct alignment between field trial validation and early fund investment thesis.',
        type: 'introduction_potential',
      });
    }

    // 3. Cadence alerts
    const now = new Date();
    for (const p of people) {
      if (p.cadence && p.cadence !== 'None' && p.lastInteractionDate) {
        const lastDate = new Date(p.lastInteractionDate);
        const diffDays = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        let threshold = 30;
        if (p.cadence === 'Weekly') threshold = 7;
        if (p.cadence === 'Monthly') threshold = 30;
        if (p.cadence === 'Quarterly') threshold = 90;
        if (p.cadence === 'Occasionally') threshold = 180;

        if (diffDays > threshold) {
          discoveries.push({
            id: `disc-cadence-${p.id}`,
            title: `Reconnection Alert: ${p.fullName}`,
            description: `Desired cadence is ${p.cadence}, but last contact was ${diffDays} days ago (${p.lastInteractionDate}). Relationship score is ${p.relationshipScore}/10.`,
            personIds: [p.id],
            reason: `Target cadence exceeded by ${diffDays - threshold} days.`,
            type: 'cadence_warning',
          });
        }
      }
    }

    return discoveries;
  }

  // --- Full Import / Export & Reset ---
  static exportAllData(): string {
    const data = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      userProfile: this.getUserProfile(),
      people: this.getPeople(),
      projects: this.getProjects(),
      organizations: this.getOrganizations(),
      organizationMemberships: this.getOrganizationMemberships(),
      interactions: this.getInteractions(),
      opportunities: this.getOpportunities(),
      introductions: this.getIntroductions(),
      events: this.getEvents(),
      followUps: this.getFollowUps(),
      journal: this.getJournalEntries(),
      projectMeetings: this.getProjectMeetings(),
      reminderPreferences: ReminderService.getPreferences(),
      scheduledReminders: ReminderService.getScheduledReminders(),
    };
    return JSON.stringify(data, null, 2);
  }

  static exportPeopleCSV(): string {
    const people = this.getPeople();
    const headers = [
      'ID',
      'Full Name',
      'Profession',
      'Company',
      'Industry',
      'Relationship Score',
      'Collaboration Potential',
      'Relationship Types',
      'Email',
      'Phone',
      'Location',
      'Last Interaction',
      'Cadence',
      'Tags',
    ];

    const rows = people.map(p=>[p.id,p.fullName,p.profession,p.company,p.industry,p.relationshipScore,p.collaborationPotential,
      p.relationshipTypes?.join(', '),p.email,p.phone,p.location,p.lastInteractionDate,p.cadence,p.tags?.join(', ')].map(v=>{
        const raw=String(v??'').replace(/"/g,'""');
        return '"' + (/^\s*[=+@-]/.test(raw)?"'":"") + raw + '"';
      }));
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  static importData(jsonString: string): { success: boolean; error?: string } {
    try {
      const data = JSON.parse(jsonString);
      if (!data || typeof data !== 'object') {
        return { success: false, error: 'Invalid JSON format' };
      }
      if (!Array.isArray(data.people) || !Array.isArray(data.projects) || !data.userProfile ||
          typeof data.userProfile.fullName !== 'string' || !Array.isArray(data.userProfile.companies) ||
          data.people.some((p:any)=>!p || typeof p.fullName !== 'string' || !Array.isArray(p.skills) || !Array.isArray(p.categories)) ||
          Object.values(data).some(list=>Array.isArray(list)&&list.some(item=>!item||typeof item!=='object'))) {
        return {success:false,error:'Select a complete TapConnet JSON backup.'};
      }
      if (data.userProfile) this.saveUserProfile(data.userProfile);
      if (Array.isArray(data.people)) this.savePeople(data.people);
      if (Array.isArray(data.projects)) this.saveProjects(data.projects);
      if (Array.isArray(data.organizations)) this.saveOrganizations(data.organizations);
      if (Array.isArray(data.organizationMemberships)) this.saveOrganizationMemberships(data.organizationMemberships);
      if (Array.isArray(data.interactions)) this.saveInteractions(data.interactions);
      if (Array.isArray(data.opportunities)) this.saveOpportunities(data.opportunities);
      if (Array.isArray(data.introductions)) this.saveIntroductions(data.introductions);
      if (Array.isArray(data.events)) this.saveEvents(data.events);
      if (Array.isArray(data.followUps)) this.saveFollowUps(data.followUps);
      if (Array.isArray(data.journal)) this.saveJournalEntries(data.journal);
      if (Array.isArray(data.projectMeetings)) this.saveProjectMeetings(data.projectMeetings);
      if (data.reminderPreferences) ReminderService.savePreferences(data.reminderPreferences);
      if (Array.isArray(data.scheduledReminders)) ReminderService.saveScheduledReminders(data.scheduledReminders);
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  static resetToDefaultData(): void {
    this.savePeople(initialPeople);
    this.saveProjects(initialProjects);
    this.saveOrganizations(initialOrganizations);
    this.saveOrganizationMemberships(initialOrganizationMemberships);
    this.saveInteractions(initialInteractions);
    this.saveOpportunities(initialOpportunities);
    this.saveIntroductions(initialIntroductions);
    this.saveEvents(initialEvents);
    this.saveFollowUps(initialFollowUps);
    this.saveJournalEntries(initialJournalEntries);
    this.saveProjectMeetings(initialProjectMeetings);
    ReminderService.saveScheduledReminders([]);
  }
}
