export type RelationshipType =
  | 'Friend'
  | 'Family'
  | 'Professional'
  | 'Mentor'
  | 'Mentee'
  | 'Founder'
  | 'Client'
  | 'Investor'
  | 'Partner'
  | 'Collaborator'
  | 'Academic'
  | 'Community'
  | 'Supplier'
  | 'Advisor'
  | 'Connector'
  | 'Other';

export type RelationshipStatus = 'Active' | 'Developing' | 'Dormant' | 'Reconnecting' | 'Lost contact';

export type CadenceType = 'Weekly' | 'Monthly' | 'Quarterly' | 'Occasionally' | 'None';

export type InteractionType =
  | 'Meeting'
  | 'Coffee'
  | 'Phone call'
  | 'Video call'
  | 'WhatsApp'
  | 'Email'
  | 'Instagram'
  | 'LinkedIn'
  | 'Event'
  | 'Conference'
  | 'Introduction'
  | 'Collaboration'
  | 'Other';

export type ProjectStatus = 'Idea' | 'Research' | 'Planning' | 'Active' | 'On Hold' | 'Completed' | 'Archived';

export type ProjectRole =
  | 'Founder'
  | 'Co-founder'
  | 'Team member'
  | 'Advisor'
  | 'Mentor'
  | 'Investor'
  | 'Potential investor'
  | 'Partner'
  | 'Collaborator'
  | 'Client'
  | 'Potential client'
  | 'Supplier'
  | 'Consultant'
  | 'Connector'
  | 'Other';

export type OpportunityStatus =
  | 'Identified'
  | 'Exploring'
  | 'Contacted'
  | 'Active'
  | 'Converted'
  | 'Closed'
  | 'Archived';

export type IntroductionStatus =
  | 'Potential'
  | 'Requested'
  | 'Accepted'
  | 'Introduced'
  | 'Connected'
  | 'Outcome';

export interface ScoreHistoryPoint {
  date: string;
  score: number;
  reason?: string;
}

export interface Person {
  id: string;
  fullName: string;
  nickname?: string;
  photo?: string;
  age?: number;
  phone?: string;
  email?: string;
  whatsapp?: string;
  location?: string;
  city?: string;
  country?: string;
  birthday?: string;
  birthdayDay?: number;
  birthdayMonth?: number;
  birthdayYear?: number;
  website?: string;
  linkedin?: string;
  instagram?: string;
  twitter?: string;
  otherLinks?: string[];
  profession: string;
  jobTitle?: string;
  company: string;
  industry: string;
  previousCompanies?: string[];
  education?: string[];
  university?: string;
  expertise?: string[];
  skills: string[];
  languages: string[];

  whoTheyAre: {
    background: string;
    communities: string[];
    rolesSummary?: string;
  };

  whatTheyCareAbout: {
    interests: string[];
    hobbies: string[];
    ambitions: string;
    causes: string[];
    frequentTopics: string[];
  };

  whatTheyreGoodAt: {
    skillsSummary: string;
    uniqueCapabilities: string[];
    problemsTheyCanSolve: string[];
    resources: string[];
  };

  whatTheyreBuilding: {
    currentProjects: string[];
    startups: string[];
    goals: string[];
  };

  howICanHelpThem: {
    introductionsICanMake: string[];
    resourcesICanProvide: string[];
    skillsICanProvide: string[];
    notes: string;
  };

  howTheyCanHelpMe: {
    skillsTheyCanProvide: string[];
    connectionsTheyCanMake: string[];
    resourcesTheyCanProvide: string[];
    notes: string;
  };

  relationshipScore: number; // 1 to 10
  collaborationPotential: number; // 1 to 10
  relationshipTypes: RelationshipType[];
  relationshipStatus: RelationshipStatus;
  cadence: CadenceType;
  tags: string[];
  categories: string[];
  projectIds: string[];
  organizationIds: string[];
  knownPersonIds: string[]; // Person IDs they know directly
  lastInteractionDate?: string;
  lastInteractionType?: InteractionType;
  lastInteractionSummary?: string;
  scoreHistory: ScoreHistoryPoint[];
  accountStatus?: 'Private Record' | 'Linked Account' | 'Claimed';
  linkedAccountId?: string;
  linkedAccountEmail?: string;
  isArchived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  photo: string;
  age?: number;
  location: string;
  currentCity: string;
  phone: string;
  email: string;
  website?: string;
  linkedin?: string;
  instagram?: string;
  twitter?: string;
  profession: string;
  currentRole: string;
  companies: string[];
  ventures: string[];
  education: string[];
  industries: string[];
  areasOfExpertise: string[];
  skills: string[];
  whatICanDo: {
    skills: string[];
    knowledge: string[];
    resources: string[];
    equipment: string[];
    connections: string[];
    thingsICanTeach: string[];
    thingsICanProvide: string[];
    problemsICanSolve: string[];
  };
  whatImLookingFor: {
    people: string[];
    skills: string[];
    collaborators: string[];
    clients: string[];
    investors: string[];
    mentors: string[];
    partners: string[];
    projects: string[];
    knowledge: string[];
    opportunities: string[];
  };
}

export interface ProjectTeamMember {
  personId: string;
  role: ProjectRole | string;
  responsibilities?: string;
  dateAdded?: string;
  status?: string;
  notes?: string;
  previousProjectIds?: string[];
}

export interface PersonProjectRelationship {
  id?: string;
  personId: string;
  projectId: string;
  projectRole: ProjectRole | string;
  responsibilities?: string;
  dateAdded?: string;
  status?: string;
  notes?: string;
  previousProjectIds?: string[];
}

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TaskStatus = 'Not Started' | 'In Progress' | 'Blocked' | 'Completed';

export type ReminderPreset =
  | 'at_time'
  | '15m'
  | '30m'
  | '1h'
  | '1d'
  | '2d'
  | '1w'
  | 'none'
  | 'custom';

export interface ItemReminderOverride {
  preset: ReminderPreset;
  customMinutes?: number;
  enabled: boolean;
}

export interface ProjectReminderPreferences {
  taskDeadlineReminder: ReminderPreset;
  milestoneReminder: ReminderPreset;
  meetingReminder: ReminderPreset;
  customMinutes?: {
    task?: number;
    milestone?: number;
    meeting?: number;
  };
  browserNotificationsEnabled: boolean;
  timezone: string;
}

export interface ScheduledReminder {
  id: string;
  itemType: 'task' | 'milestone' | 'meeting';
  itemId: string;
  projectId: string;
  title: string;
  targetDateTime: string; // ISO string
  triggerDateTime: string; // ISO string when reminder should fire
  preset: ReminderPreset;
  status: 'pending' | 'delivered' | 'cancelled';
  dismissed?: boolean;
}

export interface ProjectSubtask {
  id: string;
  title: string;
  completed: boolean;
  dueDate?: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  assignedPersonId?: string;
  startDate?: string;
  dueDate?: string;
  priority: TaskPriority;
  status: TaskStatus;
  subtasks?: ProjectSubtask[];
  reminderSetting?: ItemReminderOverride;
  completedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ProjectMilestone {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  dueDate: string;
  status: 'Pending' | 'Completed';
  completedAt?: string;
  reminderSetting?: ItemReminderOverride;
}

export interface ProjectUpdate {
  id: string;
  projectId: string;
  date: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  coverImage?: string;
  description: string;
  industry: string;
  objective: string;
  status: ProjectStatus;
  startDate?: string;
  targetDate?: string;
  website?: string;
  requiredSkills: string[];
  requiredResources: string[];
  opportunities: string[];
  notes?: string;
  ownerPersonId?: string;
  teamMembers: ProjectTeamMember[];
  organizationIds: string[];
  tasks?: ProjectTask[];
  milestones?: ProjectMilestone[];
  updates?: ProjectUpdate[];
  progress?: number;
  isArchived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MeetingPlatform = 'Google Meet' | 'Zoom' | 'Microsoft Teams' | 'Other';

export type MeetingStatus = 'Scheduled' | 'Sent' | 'Completed' | 'Cancelled';

export interface ProjectMeeting {
  id: string;
  meetingId?: string;
  projectId: string;
  participantIds: string[];
  title: string;
  date: string;
  startTime: string;
  endTime?: string;
  durationMinutes?: number;
  platform: MeetingPlatform | string;
  meetingUrl?: string;
  meetingType?: 'Online' | 'Offline';
  venueName?: string;
  venueAddress?: string;
  timezone?: string;
  agenda?: string;
  meetingNotes?: string;
  outcomes?: string;
  reminderSetting?: ItemReminderOverride;
  createdBy: string;
  createdAt: string;
  deliveryStatus?: 'Sent' | 'Pending' | 'Draft';
  meetingStatus: MeetingStatus;
}

export interface Organization {
  id: string;
  name: string;
  logo?: string;
  website?: string;
  industry: string;
  description: string;
  location: string;
  notes?: string;
  tags: string[];
  createdAt: string;
}

export interface OrganizationMembership {
  id: string;
  personId: string;
  organizationId: string;
  role: string;
  startDate?: string;
  endDate?: string;
  status?: 'Current' | 'Former' | 'Advisor' | 'Board';
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Interaction {
  id: string;
  personId: string;
  date: string;
  type: InteractionType;
  summary: string;
  notes?: string;
  location?: string;
  projectId?: string;
  followUpDate?: string;
  followUpReason?: string;
  outcome?: string;
  createdAt: string;
}

export interface Opportunity {
  id: string;
  name: string;
  description: string;
  relatedPersonId?: string;
  relatedProjectId?: string;
  industry: string;
  requiredSkills: string[];
  potentialCollaboratorIds: string[];
  status: OpportunityStatus;
  deadline?: string;
  nextAction?: string;
  notes?: string;
  createdAt: string;
}

export interface Introduction {
  id: string;
  personAId: string;
  personBId: string;
  requestedById?: string;
  reason: string;
  date: string;
  status: IntroductionStatus;
  notes?: string;
  outcome?: string;
  relatedProjectId?: string;
  createdAt: string;
}

export interface NetworkEvent {
  id: string;
  name: string;
  date: string;
  location: string;
  description: string;
  peopleMetIds: string[];
  organizationIds: string[];
  notes?: string;
  createdAt: string;
}

export interface FollowUp {
  id: string;
  personId: string;
  reason: string;
  dueDate: string;
  projectId?: string;
  notes?: string;
  isCompleted: boolean;
  completedDate?: string;
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  content: string;
  peopleMentioned: string[];
  tags: string[];
  createdAt: string;
}

export interface NetworkDiscovery {
  id: string;
  title: string;
  description: string;
  personIds: string[];
  reason: string;
  type: 'synergy' | 'cadence_warning' | 'introduction_potential' | 'skill_match';
}
