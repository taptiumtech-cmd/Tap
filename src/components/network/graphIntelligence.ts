import { Person, Project, Organization, Interaction, UserProfile, OrganizationMembership } from '../../types';

export interface PathHop {
  fromId: string;
  fromLabel: string;
  toId: string;
  toLabel: string;
  context: string;
  strength: number;
}

export interface IntroductionPathResult {
  targetId: string;
  targetLabel: string;
  found: boolean;
  hops: PathHop[];
  nodeIds: string[];
  linkKeys: string[];
  degreesOfSeparation: number;
  avgStrength: number;
  explanation: string;
}

export interface NetworkOpportunity {
  id: string;
  title: string;
  type: 'collaboration' | 'introduction' | 'dormant' | 'expertise' | 'overlap';
  description: string;
  nodeIds: string[];
  linkKeys: string[];
  tag: string;
  relevanceScore: number;
}

export interface RelationshipHealth {
  strength: number; // 1-10
  collaborationPotential: number; // 1-10
  recencyDays: number | null;
  cadenceStatus: 'healthy' | 'due' | 'overdue' | 'unknown';
  interactionCount: number;
  lastInteractionSummary: string | null;
  lastInteractionDate: string | null;
  lastInteractionType: string | null;
  mutualCount: number;
  sharedProjectsCount: number;
  sharedOrgsCount: number;
}

export interface NetworkGapsAnalysis {
  strongSectors: { name: string; count: number }[];
  underrepresentedSectors: { name: string; desiredInProfile: boolean; currentCount: number }[];
  summary: string;
}

export interface ClusterInfo {
  id: string;
  label: string;
  color: string;
  nodeIds: string[];
}

/**
 * Builds an adjacency graph from real network entities and finds the shortest,
 * highest-weight path from 'me' to any target entity using Dijkstra's algorithm.
 */
export function findIntroductionPath(
  targetId: string,
  people: Person[],
  projects: Project[],
  organizations: Organization[],
  userProfile: UserProfile,
  organizationMemberships: OrganizationMembership[] = []
): IntroductionPathResult | null {
  if (targetId === 'me') {
    return null;
  }

  // Find target label
  let targetLabel = targetId;
  const personTarget = people.find((p) => p.id === targetId);
  const projTarget = projects.find((p) => p.id === targetId);
  const orgTarget = organizations.find((o) => o.id === targetId);
  if (personTarget) targetLabel = personTarget.fullName;
  else if (projTarget) targetLabel = projTarget.name;
  else if (orgTarget) targetLabel = orgTarget.name;

  // Build adjacency list: node -> array of { neighborId, weight, context, strength }
  interface Edge {
    to: string;
    weight: number;
    strength: number;
    context: string;
  }
  const adj = new Map<string, Edge[]>();

  const addEdge = (from: string, to: string, strength: number, context: string) => {
    // Weight is inverted strength (higher strength = lower cost in Dijkstra)
    const weight = Math.max(1, 11 - Math.min(10, Math.max(1, strength)));
    if (!adj.has(from)) adj.set(from, []);
    if (!adj.has(to)) adj.set(to, []);
    adj.get(from)!.push({ to, weight, strength, context });
    adj.get(to)!.push({ to: from, weight, strength, context });
  };

  // 1. Edges between ME and all direct People
  people.forEach((p) => {
    if (p.isArchived) return;
    addEdge('me', p.id, p.relationshipScore, `Direct connection · Score ${p.relationshipScore}/10 (${p.relationshipStatus || 'Active'})`);
  });

  // 2. Edges between People via knownPersonIds (mutual connections)
  people.forEach((p) => {
    if (p.isArchived) return;
    p.knownPersonIds?.forEach((knownId) => {
      const other = people.find((item) => item.id === knownId && !item.isArchived);
      if (other) {
        addEdge(p.id, other.id, 5, `Mutual professional connection between ${p.fullName} and ${other.fullName}`);
      }
    });
  });

  // 3. Edges between People and Organizations
  people.forEach((p) => {
    if (p.isArchived) return;
    // Via organizationIds
    p.organizationIds?.forEach((orgId) => {
      const org = organizations.find((o) => o.id === orgId);
      if (org) {
        const mem = organizationMemberships.find((m) => m.personId === p.id && m.organizationId === orgId);
        const role = mem?.role || p.jobTitle || p.profession || 'Member';
        addEdge(p.id, org.id, 6, `${p.fullName} is ${role} at ${org.name}`);
      }
    });
  });

  // 4. Edges between People and Projects
  projects.forEach((proj) => {
    if (proj.isArchived) return;
    proj.teamMembers?.forEach((tm) => {
      if (tm.personId === 'me') {
        addEdge('me', proj.id, 9, `You are ${tm.role} on ${proj.name}`);
      } else {
        const person = people.find((p) => p.id === tm.personId && !p.isArchived);
        if (person) {
          addEdge(person.id, proj.id, 7, `${person.fullName} is ${tm.role} on ${proj.name}`);
        }
      }
    });

    // Projects connected to Organizations
    proj.organizationIds?.forEach((orgId) => {
      const org = organizations.find((o) => o.id === orgId);
      if (org) {
        addEdge(proj.id, org.id, 6, `${proj.name} is partnered with ${org.name}`);
      }
    });
  });

  // Dijkstra's Algorithm from 'me'
  const distances = new Map<string, number>();
  const previous = new Map<string, { from: string; context: string; strength: number }>();
  const visited = new Set<string>();

  distances.set('me', 0);

  const allNodeIds = Array.from(adj.keys());
  while (visited.size < allNodeIds.length) {
    // Find unvisited node with smallest distance
    let current: string | null = null;
    let smallestDist = Infinity;

    for (const [nodeId, dist] of distances.entries()) {
      if (!visited.has(nodeId) && dist < smallestDist) {
        smallestDist = dist;
        current = nodeId;
      }
    }

    if (!current || smallestDist === Infinity) break;
    if (current === targetId) break; // reached target

    visited.add(current);

    const neighbors = adj.get(current) || [];
    for (const edge of neighbors) {
      if (visited.has(edge.to)) continue;
      const newDist = smallestDist + edge.weight;
      if (newDist < (distances.get(edge.to) ?? Infinity)) {
        distances.set(edge.to, newDist);
        previous.set(edge.to, { from: current, context: edge.context, strength: edge.strength });
      }
    }
  }

  // Reconstruct path
  if (!previous.has(targetId) && targetId !== 'me') {
    return {
      targetId,
      targetLabel,
      found: false,
      hops: [],
      nodeIds: [],
      linkKeys: [],
      degreesOfSeparation: 0,
      avgStrength: 0,
      explanation: `No existing connection path found between You and ${targetLabel} in your current network data.`,
    };
  }

  const hops: PathHop[] = [];
  const nodeIds: string[] = [targetId];
  let curr = targetId;

  const getLabel = (id: string): string => {
    if (id === 'me') return userProfile.fullName || 'You';
    const p = people.find((x) => x.id === id);
    if (p) return p.fullName;
    const pr = projects.find((x) => x.id === id);
    if (pr) return pr.name;
    const o = organizations.find((x) => x.id === id);
    if (o) return o.name;
    return id;
  };

  while (curr !== 'me') {
    const prev = previous.get(curr);
    if (!prev) break;
    hops.unshift({
      fromId: prev.from,
      fromLabel: getLabel(prev.from),
      toId: curr,
      toLabel: getLabel(curr),
      context: prev.context,
      strength: prev.strength,
    });
    curr = prev.from;
    nodeIds.unshift(curr);
  }

  const linkKeys: string[] = [];
  for (let i = 0; i < nodeIds.length - 1; i++) {
    linkKeys.push(`${nodeIds[i]}-${nodeIds[i + 1]}`);
    linkKeys.push(`${nodeIds[i + 1]}-${nodeIds[i]}`);
  }

  const degreesOfSeparation = hops.length;
  const avgStrength = hops.length > 0
    ? Math.round((hops.reduce((acc, h) => acc + h.strength, 0) / hops.length) * 10) / 10
    : 0;

  const explanation = degreesOfSeparation === 1
    ? `Direct 1-step connection: You have a direct relationship with ${targetLabel}.`
    : `${degreesOfSeparation}-step introduction path via ${hops.map((h) => h.toLabel).slice(0, -1).join(' → ')} to reach ${targetLabel}.`;

  return {
    targetId,
    targetLabel,
    found: true,
    hops,
    nodeIds,
    linkKeys,
    degreesOfSeparation,
    avgStrength,
    explanation,
  };
}

/**
 * Computes complete relationship health metrics for a person based on actual historical data.
 */
export function computeRelationshipHealth(
  person: Person,
  interactions: Interaction[],
  projects: Project[],
  organizations: Organization[]
): RelationshipHealth {
  const personInteractions = interactions.filter((i) => i.personId === person.id);

  // Determine recency
  let recencyDays: number | null = null;
  const now = new Date().getTime();

  const interactionDates = personInteractions
    .map((i) => (i.date ? new Date(i.date).getTime() : NaN))
    .filter((d) => !isNaN(d));

  if (person.lastInteractionDate) {
    const parsed = new Date(person.lastInteractionDate).getTime();
    if (!isNaN(parsed)) interactionDates.push(parsed);
  }

  if (interactionDates.length > 0) {
    const latestDate = Math.max(...interactionDates);
    recencyDays = Math.max(0, Math.floor((now - latestDate) / (1000 * 60 * 60 * 24)));
  }

  // Cadence status
  let cadenceStatus: 'healthy' | 'due' | 'overdue' | 'unknown' = 'unknown';
  if (recencyDays !== null) {
    const cadence = person.cadence || 'Monthly';
    let maxHealthy = 35;
    let maxDue = 55;

    if (cadence === 'Weekly') {
      maxHealthy = 9;
      maxDue = 16;
    } else if (cadence === 'Monthly') {
      maxHealthy = 35;
      maxDue = 55;
    } else if (cadence === 'Quarterly') {
      maxHealthy = 100;
      maxDue = 135;
    } else if (cadence === 'Occasionally') {
      maxHealthy = 180;
      maxDue = 270;
    } else {
      maxHealthy = 365;
      maxDue = 500;
    }

    if (recencyDays <= maxHealthy) cadenceStatus = 'healthy';
    else if (recencyDays <= maxDue) cadenceStatus = 'due';
    else cadenceStatus = 'overdue';
  }

  // Last interaction
  const sortedInteractions = [...personInteractions].sort((a, b) => {
    return new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime();
  });
  const latestInteraction = sortedInteractions[0] || null;

  // Shared entities
  const sharedProjects = projects.filter(
    (pr) => pr.teamMembers?.some((tm) => tm.personId === person.id) && pr.teamMembers?.some((tm) => tm.personId === 'me')
  );

  return {
    strength: person.relationshipScore,
    collaborationPotential: person.collaborationPotential || 5,
    recencyDays,
    cadenceStatus,
    interactionCount: personInteractions.length,
    lastInteractionSummary: latestInteraction?.summary || person.lastInteractionSummary || null,
    lastInteractionDate: latestInteraction?.date || person.lastInteractionDate || null,
    lastInteractionType: latestInteraction?.type || person.lastInteractionType || null,
    mutualCount: person.knownPersonIds?.length || 0,
    sharedProjectsCount: sharedProjects.length,
    sharedOrgsCount: person.organizationIds?.length || 0,
  };
}

/**
 * Detects high-leverage network opportunities based purely on actual graph data.
 */
export function detectNetworkOpportunities(
  people: Person[],
  projects: Project[],
  organizations: Organization[],
  interactions: Interaction[]
): NetworkOpportunity[] {
  const opportunities: NetworkOpportunity[] = [];
  const activePeople = people.filter((p) => !p.isArchived);

  // 1. High Collaboration Potential: people with score >= 8 or collaborationPotential >= 8 who are not yet on active projects with You
  activePeople.forEach((person) => {
    const isOnActiveProject = projects.some(
      (pr) => pr.status === 'Active' && pr.teamMembers?.some((tm) => tm.personId === person.id)
    );

    if (!isOnActiveProject && (person.collaborationPotential >= 8 || person.relationshipScore >= 8)) {
      opportunities.push({
        id: `opp-collab-${person.id}`,
        title: `High-Synergy Collaboration with ${person.fullName}`,
        type: 'collaboration',
        description: `${person.fullName} has a collaboration potential of ${person.collaborationPotential || 8}/10 in ${person.industry}, but is not currently paired on an active venture.`,
        nodeIds: ['me', person.id],
        linkKeys: [`me-${person.id}`, `${person.id}-me`],
        tag: 'Venture Opportunity',
        relevanceScore: 9,
      });
    }
  });

  // 2. Skill Alignment with Active Projects: Person has required skills for a project where they're not a member
  projects.forEach((proj) => {
    if (proj.isArchived || proj.status === 'Completed') return;
    const existingMemberIds = new Set(proj.teamMembers?.map((tm) => tm.personId) || []);

    activePeople.forEach((person) => {
      if (existingMemberIds.has(person.id)) return;
      const matchingSkills = (person.skills || []).filter((s) =>
        proj.requiredSkills.some((req) => req.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(req.toLowerCase()))
      );

      if (matchingSkills.length >= 1) {
        opportunities.push({
          id: `opp-skill-${person.id}-${proj.id}`,
          title: `${person.fullName} matches ${proj.name} needs`,
          type: 'expertise',
          description: `${person.fullName} possesses key expertise in [${matchingSkills.slice(0, 3).join(', ')}] sought by ${proj.name}.`,
          nodeIds: [person.id, proj.id],
          linkKeys: [],
          tag: 'Skill Match',
          relevanceScore: 8,
        });
      }
    });
  });

  // 3. Dormant High-Value Contacts: Relationship score >= 7, but no recent interaction
  const now = new Date().getTime();
  activePeople.forEach((person) => {
    if (person.relationshipScore >= 7) {
      let daysSince = 100;
      if (person.lastInteractionDate) {
        const d = new Date(person.lastInteractionDate).getTime();
        if (!isNaN(d)) {
          daysSince = Math.floor((now - d) / (1000 * 60 * 60 * 24));
        }
      }

      if (daysSince >= 45) {
        opportunities.push({
          id: `opp-dormant-${person.id}`,
          title: `Re-engage high-strength link with ${person.fullName}`,
          type: 'dormant',
          description: `Score ${person.relationshipScore}/10 link has been inactive for ~${daysSince} days. A high-priority touchpoint could unlock mutual value in ${person.industry}.`,
          nodeIds: ['me', person.id],
          linkKeys: [`me-${person.id}`, `${person.id}-me`],
          tag: 'Dormant Reconnection',
          relevanceScore: 7,
        });
      }
    }
  });

  // 4. Institutional Bridges: Multiple people in same organization
  organizations.forEach((org) => {
    const orgMembers = activePeople.filter((p) => p.organizationIds?.includes(org.id));
    if (orgMembers.length >= 2) {
      opportunities.push({
        id: `opp-org-cluster-${org.id}`,
        title: `Institutional Cluster at ${org.name}`,
        type: 'overlap',
        description: `You have ${orgMembers.length} separate contacts (${orgMembers.map((m) => m.fullName).slice(0, 3).join(', ')}) connected to ${org.name}, creating strong institutional leverage.`,
        nodeIds: [org.id, ...orgMembers.map((m) => m.id)],
        linkKeys: orgMembers.map((m) => `${m.id}-${org.id}`),
        tag: 'Institutional Density',
        relevanceScore: 7,
      });
    }
  });

  return opportunities.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, 10);
}

/**
 * Natural language semantic query parser and graph highlighter.
 */
export function queryNetworkGraph(
  query: string,
  people: Person[],
  projects: Project[],
  organizations: Organization[],
  userProfile: UserProfile,
  organizationMemberships: OrganizationMembership[] = []
): {
  matchingNodeIds: Set<string>;
  matchingLinkKeys: Set<string>;
  explanation: string;
  matchedEntities: { id: string; label: string; type: string; reason: string }[];
} {
  const q = query.trim().toLowerCase();
  const matchingNodeIds = new Set<string>();
  const matchingLinkKeys = new Set<string>();
  const matchedEntities: { id: string; label: string; type: string; reason: string }[] = [];

  const addMatch = (id: string, label: string, type: string, reason: string) => {
    matchingNodeIds.add(id);
    matchedEntities.push({ id, label, type, reason });
  };

  // Check common intent keywords
  const isInvestorQuery = q.includes('investor') || q.includes('venture') || q.includes('capital') || q.includes('fund') || q.includes('finance') || q.includes('angel');
  const isDormantQuery = q.includes('recent') || q.includes("haven't") || q.includes('dormant') || q.includes('inactive') || q.includes('follow up') || q.includes('touchpoint');
  const isCollabQuery = q.includes('collaborat') || q.includes('partner') || q.includes('co-founder') || q.includes('synergy') || q.includes('team');
  const isPathQuery = q.includes('path') || q.includes('introduce') || q.includes('introduction') || q.includes('how to reach') || q.includes('connection to');

  // 1. Investor matching
  if (isInvestorQuery) {
    people.forEach((p) => {
      const matchIndustry = p.industry?.toLowerCase().includes('finance') || p.industry?.toLowerCase().includes('venture');
      const matchRole = p.profession?.toLowerCase().includes('investor') || p.jobTitle?.toLowerCase().includes('partner') || p.profession?.toLowerCase().includes('partner');
      const matchTags = p.tags?.some((t) => t.toLowerCase().includes('invest') || t.toLowerCase().includes('venture'));
      if (matchIndustry || matchRole || matchTags) {
        addMatch(p.id, p.fullName, 'person', `Investor / Finance background at ${p.company || 'Private Fund'}`);
        matchingLinkKeys.add(`me-${p.id}`);
        matchingLinkKeys.add(`${p.id}-me`);
      }
    });

    organizations.forEach((org) => {
      if (org.industry?.toLowerCase().includes('venture') || org.industry?.toLowerCase().includes('finance') || org.tags?.some((t) => t.toLowerCase().includes('capital') || t.toLowerCase().includes('venture'))) {
        addMatch(org.id, org.name, 'org', `Venture & Investment Firm`);
      }
    });
  }

  // 2. Dormant relationships matching
  if (isDormantQuery) {
    people.forEach((p) => {
      if (p.relationshipScore >= 6) {
        addMatch(p.id, p.fullName, 'person', `Score ${p.relationshipScore}/10 contact with overdue or aging cadence`);
        matchingLinkKeys.add(`me-${p.id}`);
      }
    });
  }

  // 3. Organization query
  organizations.forEach((org) => {
    if (q.includes(org.name.toLowerCase()) || (org.industry && q.includes(org.industry.toLowerCase()))) {
      addMatch(org.id, org.name, 'org', `Direct match for organization inquiry`);
      // Find all people linked to this org
      people.forEach((p) => {
        if (p.organizationIds?.includes(org.id)) {
          addMatch(p.id, p.fullName, 'person', `Affiliated with ${org.name}`);
          matchingLinkKeys.add(`${p.id}-${org.id}`);
          matchingLinkKeys.add(`me-${p.id}`);
        }
      });
    }
  });

  // 4. Project query
  projects.forEach((proj) => {
    if (q.includes(proj.name.toLowerCase()) || (proj.industry && q.includes(proj.industry.toLowerCase()))) {
      addMatch(proj.id, proj.name, 'project', `Project query match`);
      proj.teamMembers?.forEach((tm) => {
        if (tm.personId !== 'me') {
          const person = people.find((p) => p.id === tm.personId);
          if (person) {
            addMatch(person.id, person.fullName, 'person', `${tm.role} on ${proj.name}`);
            matchingLinkKeys.add(`${person.id}-${proj.id}`);
          }
        }
      });
    }
  });

  // 5. Skill / General keyword search across people
  people.forEach((p) => {
    if (matchingNodeIds.has(p.id)) return;
    const skillMatch = p.skills?.some((s) => q.includes(s.toLowerCase()) || s.toLowerCase().includes(q));
    const nameMatch = q.includes(p.fullName.toLowerCase());
    const roleMatch = p.profession && q.includes(p.profession.toLowerCase());
    const industryMatch = p.industry && q.includes(p.industry.toLowerCase());

    if (skillMatch || nameMatch || roleMatch || industryMatch) {
      addMatch(p.id, p.fullName, 'person', skillMatch ? `Matches skill criteria in network` : `Matches profession/industry criteria`);
      matchingLinkKeys.add(`me-${p.id}`);
    }
  });

  // Always include 'me' if any matching node exists
  if (matchingNodeIds.size > 0) {
    matchingNodeIds.add('me');
  }

  let explanation = '';
  if (matchingNodeIds.size === 0) {
    explanation = `No direct connections found in current network data matching "${query}". Try searching for specific industries (Construction, AI, Finance) or organization names.`;
  } else {
    explanation = `Found ${matchedEntities.length} relevant network entities across People, Projects, and Organizations matching "${query}".`;
  }

  return {
    matchingNodeIds,
    matchingLinkKeys,
    explanation,
    matchedEntities,
  };
}

/**
 * Analyzes network gaps by comparing what the user is looking for against existing network representations.
 */
export function detectNetworkGaps(
  people: Person[],
  organizations: Organization[],
  userProfile: UserProfile
): NetworkGapsAnalysis {
  // Count representation across industries
  const industryCounts = new Map<string, number>();

  people.forEach((p) => {
    if (p.isArchived) return;
    const ind = p.industry || 'General';
    industryCounts.set(ind, (industryCounts.get(ind) || 0) + 1);
  });

  organizations.forEach((org) => {
    const ind = org.industry || 'General';
    industryCounts.set(ind, (industryCounts.get(ind) || 0) + 1);
  });

  const sortedIndustries = Array.from(industryCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const strongSectors = sortedIndustries.slice(0, 4);

  // Check whatImLookingFor
  const desired = [
    ...(userProfile.whatImLookingFor?.collaborators || []),
    ...(userProfile.whatImLookingFor?.investors || []),
    ...(userProfile.whatImLookingFor?.partners || []),
    ...(userProfile.whatImLookingFor?.clients || []),
    ...(userProfile.whatImLookingFor?.mentors || []),
  ];

  const candidateGaps = [
    'Institutional Investors & Angels',
    'Government & Municipal Regulators',
    'Robotics Hardware & Manufacturing',
    'International Distribution & Export',
    'Clinical Research & Trials',
    'Media & Tech Journalism',
  ];

  const underrepresentedSectors = candidateGaps.map((name) => {
    const count = sortedIndustries.find((ind) => ind.name.toLowerCase().includes(name.toLowerCase()))?.count || 0;
    return {
      name,
      desiredInProfile: desired.some((d) => name.toLowerCase().includes(d.toLowerCase())),
      currentCount: count,
    };
  }).filter((gap) => gap.currentCount < 2);

  const strongSummary = strongSectors.map((s) => s.name).join(', ');
  const gapSummary = underrepresentedSectors.slice(0, 3).map((g) => g.name).join(', ');

  const summary = `Your network shows strong representation in ${strongSummary}. Based on current data, potential opportunity areas with limited coverage include ${gapSummary}.`;

  return {
    strongSectors,
    underrepresentedSectors,
    summary,
  };
}

/**
 * Assigns each entity to a logical cluster for Cluster View.
 */
export function assignNetworkClusters(
  people: Person[],
  projects: Project[],
  organizations: Organization[]
): {
  clusters: ClusterInfo[];
  nodeClusterMap: Map<string, string>;
} {
  const nodeClusterMap = new Map<string, string>();

  // Define thematic clusters based on domain
  const clusterDefs: { id: string; label: string; color: string; keywords: string[] }[] = [
    {
      id: 'cluster-deeptech',
      label: 'Deep Tech, AI & Robotics',
      color: '#38bdf8', // Sky Blue
      keywords: ['ai', 'machine learning', 'tech', 'software', 'robotics', 'iot', 'sensors', 'computer vision'],
    },
    {
      id: 'cluster-built-env',
      label: 'Architecture & Construction',
      color: '#10b981', // Emerald
      keywords: ['construction', 'architecture', 'structural', 'bim', 'building', 'cad', 'civil', 'infrastructure'],
    },
    {
      id: 'cluster-finance',
      label: 'Venture & Capital Syndicate',
      color: '#f59e0b', // Amber
      keywords: ['finance', 'venture', 'capital', 'investor', 'fund', 'syndicate', 'banking', 'private equity'],
    },
    {
      id: 'cluster-research',
      label: 'Research, Academia & Bio',
      color: '#a855f7', // Purple
      keywords: ['education', 'research', 'academia', 'university', 'clinical', 'biology', 'agronomy', 'healthcare'],
    },
    {
      id: 'cluster-ventures',
      label: 'Active Projects & Startups',
      color: '#ec4899', // Pink
      keywords: ['project', 'startup', 'venture', 'product'],
    },
  ];

  const clusterNodesMap = new Map<string, string[]>();
  clusterDefs.forEach((c) => clusterNodesMap.set(c.id, []));

  // 'me' is in deep tech / center
  nodeClusterMap.set('me', 'cluster-deeptech');
  clusterNodesMap.get('cluster-deeptech')!.push('me');

  // Assign people
  people.forEach((p) => {
    if (p.isArchived) return;
    const text = `${p.industry} ${p.profession} ${(p.skills || []).join(' ')} ${p.company}`.toLowerCase();
    let bestCluster = 'cluster-deeptech';

    for (const c of clusterDefs) {
      if (c.keywords.some((kw) => text.includes(kw))) {
        bestCluster = c.id;
        break;
      }
    }

    nodeClusterMap.set(p.id, bestCluster);
    clusterNodesMap.get(bestCluster)!.push(p.id);
  });

  // Assign projects
  projects.forEach((proj) => {
    if (proj.isArchived) return;
    nodeClusterMap.set(proj.id, 'cluster-ventures');
    clusterNodesMap.get('cluster-ventures')!.push(proj.id);
  });

  // Assign organizations
  organizations.forEach((org) => {
    const text = `${org.name} ${org.industry} ${(org.tags || []).join(' ')}`.toLowerCase();
    let bestCluster = 'cluster-finance';
    for (const c of clusterDefs) {
      if (c.keywords.some((kw) => text.includes(kw))) {
        bestCluster = c.id;
        break;
      }
    }
    nodeClusterMap.set(org.id, bestCluster);
    clusterNodesMap.get(bestCluster)!.push(org.id);
  });

  const clusters: ClusterInfo[] = clusterDefs.map((c) => ({
    id: c.id,
    label: c.label,
    color: c.color,
    nodeIds: clusterNodesMap.get(c.id) || [],
  }));

  return { clusters, nodeClusterMap };
}
