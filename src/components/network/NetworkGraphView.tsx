import {headers,config} from '../../services/cloud';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { Person, Project, Organization } from '../../types';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Filter,
  Search,
  Users,
  FolderKanban,
  Building2,
  Sparkles,
  Info,
  ArrowRight,
  Route,
  Clock,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Sliders,
  X,
  Play,
  Pause,
  RotateCcw,
  ExternalLink,
  Zap,
  Target,
  ChevronDown,
  ChevronUp,
  Crown,
  Video,
  Plus,
  Flag,
  Edit3,
} from 'lucide-react';
import { ProjectWorkspaceModal } from '../projects/ProjectWorkspaceModal';
import { ArrangeMeetModal } from '../projects/ArrangeMeetModal';
import {
  findIntroductionPath,
  computeRelationshipHealth,
  detectNetworkOpportunities,
  queryNetworkGraph,
  detectNetworkGaps,
  assignNetworkClusters,
  IntroductionPathResult,
  NetworkOpportunity,
  RelationshipHealth,
  NetworkGapsAnalysis,
} from './graphIntelligence';

export interface GraphNode {
  id: string;
  label: string;
  type: 'me' | 'person' | 'project' | 'org';
  data?: any;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  relationshipScore?: number;
  category?: string;
  clusterId?: string;
  dateCreated?: string;
  isDragging?: boolean;
}

export interface GraphLink {
  id: string;
  source: string;
  target: string;
  label?: string;
  type: 'me_connection' | 'mutual' | 'collaboration' | 'organization' | 'project' | 'opportunity';
  strength?: number;
  direction?: 'none' | 'forward' | 'backward' | 'bidirectional';
  metadata?: {
    context?: string;
    role?: string;
    startDate?: string;
  };
}

export const NetworkGraphView: React.FC = () => {
  const {
    people,
    projects,
    organizations,
    organizationMemberships,
    interactions,
    userProfile,
    setSelectedPersonId,
    setSelectedProjectId,
    setSelectedOrganizationId,
    setActiveTab,
  } = useNetwork();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // --- View & Layout Modes ---
  const [viewMode, setViewMode] = useState<'organic' | 'cluster'>('organic');
  const [showTimeline, setShowTimeline] = useState<boolean>(false);
  const [showOpportunities, setShowOpportunities] = useState<boolean>(false);
  const [showNetworkGaps, setShowNetworkGaps] = useState<boolean>(false);

  // --- Filtering & Selection ---
  const [minScore, setMinScore] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedNodeType, setSelectedNodeType] = useState<'all' | 'people' | 'projects' | 'orgs'>('all');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [selectedLink, setSelectedLink] = useState<GraphLink | null>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [hoverPosition, setHoverPosition] = useState<{ x: number; y: number } | null>(null);

  // --- Project Workspace & Meeting from Graph ---
  const [graphWorkspaceProjectId, setGraphWorkspaceProjectId] = useState<string | null>(null);
  const [graphArrangeMeetingProject, setGraphArrangeMeetingProject] = useState<Project | null>(null);

  // --- AI "Ask My Network" ---
  const [aiQuery, setAiQuery] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [aiQueryResult, setAiQueryResult] = useState<{
    explanation: string;
    matchingNodeIds: Set<string>;
    matchingLinkKeys: Set<string>;
    matchedEntities: { id: string; label: string; type: string; reason: string }[];
  } | null>(null);

  // --- Introduction Pathfinding ---
  const [activePath, setActivePath] = useState<IntroductionPathResult | null>(null);
  const [pathfindingTargetId, setPathfindingTargetId] = useState<string | null>(null);

  // --- Active Opportunity Selection ---
  const [activeOpportunity, setActiveOpportunity] = useState<NetworkOpportunity | null>(null);

  // --- Timeline State ---
  const yearNow=new Date().getFullYear();
  const [timelineYear, setTimelineYear] = useState<number>(yearNow);
  const [isTimelinePlaying, setIsTimelinePlaying] = useState<boolean>(false);

  // --- Pan and Zoom Transform ---
  const [zoom, setZoom] = useState<number>(window.innerWidth<650?0.58:0.95);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingCanvas, setIsDraggingCanvas] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [draggedNode, setDraggedNode] = useState<GraphNode | null>(null);

  // --- Clusters & Gaps Data ---
  const { clusters, nodeClusterMap } = useMemo(() => {
    return assignNetworkClusters(people, projects, organizations);
  }, [people, projects, organizations]);

  const networkGaps: NetworkGapsAnalysis = useMemo(() => {
    return detectNetworkGaps(people, organizations, userProfile);
  }, [people, organizations, userProfile]);

  const detectedOpportunities: NetworkOpportunity[] = useMemo(() => {
    return detectNetworkOpportunities(people, projects, organizations, interactions);
  }, [people, projects, organizations, interactions]);

  // Detected categories for filter
  const allCategories = useMemo(() => {
    const cats = new Set<string>();
    people.forEach((p) => {
      if (p.industry) cats.add(p.industry);
      p.categories?.forEach((c) => cats.add(c));
    });
    organizations.forEach((o) => {
      if (o.industry) cats.add(o.industry);
    });
    return ['All', ...Array.from(cats).sort()];
  }, [people, organizations]);

  // Timeline boundaries
  const availableYears = useMemo(() => {
    const years = new Set<number>([yearNow-2,yearNow-1,yearNow]);
    people.forEach((p) => {
      if (p.createdAt) {
        const y = new Date(p.createdAt).getFullYear();
        if (!isNaN(y) && y >= 2020 && y <= 2030) years.add(y);
      }
    });
    return Array.from(years).sort();
  }, [people]);

  // --- Build Raw Graph Nodes and Links ---
  const { nodes, links } = useMemo(() => {
    const rawNodes: GraphNode[] = [];
    const rawLinks: GraphLink[] = [];

    // Central node: YOU
    rawNodes.push({
      id: 'me',
      label: userProfile.fullName || 'You (Me)',
      type: 'me',
      data: userProfile,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 28,
      category: 'Core Operator',
      clusterId: 'cluster-deeptech',
      dateCreated: '2024-01-01',
    });

    // Filter people by minScore, category, node type, and timeline
    const activePeople = people.filter((p) => {
      if (p.isArchived) return false;
      if (selectedNodeType !== 'all' && selectedNodeType !== 'people') return false;
      if (p.relationshipScore < minScore) return false;
      if (selectedCategory !== 'All' && !p.categories?.includes(selectedCategory) && p.industry !== selectedCategory) {
        return false;
      }
      if (showTimeline && p.createdAt) {
        const itemYear = new Date(p.createdAt).getFullYear();
        if (!isNaN(itemYear) && itemYear > timelineYear) return false;
      }
      return true;
    });

    // Add People Nodes
    activePeople.forEach((p, idx) => {
      const angle = (idx / Math.max(1, activePeople.length)) * 2 * Math.PI;
      const dist = 180 + (10 - p.relationshipScore) * 16;
      const clusterId = nodeClusterMap.get(p.id) || 'cluster-deeptech';

      rawNodes.push({
        id: p.id,
        label: p.fullName,
        type: 'person',
        data: p,
        relationshipScore: p.relationshipScore,
        category: p.industry,
        clusterId,
        dateCreated: p.createdAt,
        x: Math.cos(angle) * dist + (Math.random() - 0.5) * 20,
        y: Math.sin(angle) * dist + (Math.random() - 0.5) * 20,
        vx: 0,
        vy: 0,
        radius: 14 + p.relationshipScore * 0.9,
      });

      // Link YOU -> Person
      rawLinks.push({
        id: `me-${p.id}`,
        source: 'me',
        target: p.id,
        label: `${p.relationshipScore}/10`,
        type: 'me_connection',
        strength: p.relationshipScore,
        direction: 'bidirectional',
        metadata: {
          context: `Direct link · Score ${p.relationshipScore}/10`,
          role: p.jobTitle || p.profession,
        },
      });

      // Links between people: "Who they know" (second-degree mutual connections)
      p.knownPersonIds?.forEach((targetId) => {
        if (activePeople.some((ap) => ap.id === targetId)) {
          // Avoid duplicate reciprocal link
          if (p.id < targetId) {
            rawLinks.push({
              id: `${p.id}-${targetId}`,
              source: p.id,
              target: targetId,
              label: 'Mutual',
              type: 'mutual',
              strength: 3,
              direction: 'none',
              metadata: {
                context: `Mutual peer relationship between ${p.fullName} and network contact`,
              },
            });
          }
        }
      });
    });

    // Add Projects Nodes if requested
    if (selectedNodeType === 'all' || selectedNodeType === 'projects') {
      const activeProjects = projects.filter((proj) => {
        if (proj.isArchived) return false;
        if (selectedCategory !== 'All' && proj.industry !== selectedCategory) return false;
        if (showTimeline && proj.createdAt) {
          const itemYear = new Date(proj.createdAt).getFullYear();
          if (!isNaN(itemYear) && itemYear > timelineYear) return false;
        }
        return true;
      });

      activeProjects.forEach((proj, idx) => {
        const angle = (idx / Math.max(1, activeProjects.length)) * 2 * Math.PI + 0.6;
        const dist = 320;
        rawNodes.push({
          id: proj.id,
          label: proj.name,
          type: 'project',
          data: proj,
          category: proj.industry,
          clusterId: 'cluster-ventures',
          dateCreated: proj.createdAt,
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          vx: 0,
          vy: 0,
          radius: 19,
        });

        // Links from project to team members
        proj.teamMembers?.forEach((tm) => {
          if (rawNodes.some((n) => n.id === tm.personId)) {
            rawLinks.push({
              id: `${tm.personId}-${proj.id}`,
              source: tm.personId,
              target: proj.id,
              label: tm.role as string,
              type: 'project',
              strength: 6,
              direction: 'forward',
              metadata: {
                role: tm.role as string,
                context: `${tm.role} on ${proj.name}`,
              },
            });
          }
        });
      });
    }

    // Add Organization Nodes if requested
    if (selectedNodeType === 'all' || selectedNodeType === 'orgs') {
      const activeOrgs = organizations.filter((org) => {
        if (selectedCategory !== 'All' && org.industry !== selectedCategory) return false;
        if (showTimeline && org.createdAt) {
          const itemYear = new Date(org.createdAt).getFullYear();
          if (!isNaN(itemYear) && itemYear > timelineYear) return false;
        }
        return true;
      });

      activeOrgs.forEach((org, idx) => {
        const angle = (idx / Math.max(1, activeOrgs.length)) * 2 * Math.PI + 1.4;
        const dist = 390;
        const clusterId = nodeClusterMap.get(org.id) || 'cluster-finance';

        rawNodes.push({
          id: org.id,
          label: org.name,
          type: 'org',
          data: org,
          category: org.industry,
          clusterId,
          dateCreated: org.createdAt,
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          vx: 0,
          vy: 0,
          radius: 17,
        });

        // Link organization to people belonging to it
        activePeople.forEach((p) => {
          if (p.organizationIds?.includes(org.id)) {
            const mem = organizationMemberships.find((m) => m.personId === p.id && m.organizationId === org.id);
            const role = mem?.role || p.jobTitle || p.profession || 'Member';
            rawLinks.push({
              id: `${p.id}-${org.id}`,
              source: p.id,
              target: org.id,
              label: role,
              type: 'organization',
              strength: 4,
              direction: 'forward',
              metadata: {
                role,
                context: `${p.fullName} affiliated with ${org.name} as ${role}`,
              },
            });
          }
        });
      });
    }

    return { nodes: rawNodes, links: rawLinks };
  }, [
    people,
    projects,
    organizations,
    organizationMemberships,
    userProfile,
    minScore,
    selectedCategory,
    selectedNodeType,
    showTimeline,
    timelineYear,
    nodeClusterMap,
  ]);

  // Cluster Centroids for Cluster View
  const clusterCentroids = useMemo(() => {
    const centroids = new Map<string, { x: number; y: number; label: string; color: string }>();
    const count = clusters.length;
    clusters.forEach((c, idx) => {
      const angle = (idx / Math.max(1, count)) * 2 * Math.PI - Math.PI / 2;
      const radius = 280;
      centroids.set(c.id, {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        label: c.label,
        color: c.color,
      });
    });
    return centroids;
  }, [clusters]);

  // --- Physics Simulation Effect ---
  useEffect(() => {
    let animId: number;
    let iteration = 0;
    const maxIterations = 200;

    const simulate = () => {
      if (iteration > maxIterations) return;
      iteration++;

      // 1. Repulsion between nodes (collision avoidance)
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy || 1;
          const dist = Math.sqrt(distSq);

          const minDist = a.radius + b.radius + 32;

          if (dist < minDist) {
            const overlap = (minDist - dist) * 0.5;
            const nx = dx / dist;
            const ny = dy / dist;
            if (a.id !== 'me' && !a.isDragging) {
              a.x -= nx * overlap * 0.6;
              a.y -= ny * overlap * 0.6;
            }
            if (b.id !== 'me' && !b.isDragging) {
              b.x += nx * overlap * 0.6;
              b.y += ny * overlap * 0.6;
            }
          } else if (dist < 420) {
            const force = 1400 / distSq;
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            if (a.id !== 'me' && !a.isDragging) {
              a.x -= fx;
              a.y -= fy;
            }
            if (b.id !== 'me' && !b.isDragging) {
              b.x += fx;
              b.y += fy;
            }
          }
        }
      }

      // 2. Link spring attraction
      links.forEach((link) => {
        const sourceNode = nodes.find((n) => n.id === link.source);
        const targetNode = nodes.find((n) => n.id === link.target);
        if (sourceNode && targetNode) {
          const dx = targetNode.x - sourceNode.x;
          const dy = targetNode.y - sourceNode.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const ideal = link.type === 'me_connection' ? 170 : 130;
          const spring = (dist - ideal) * 0.022;
          const fx = (dx / dist) * spring;
          const fy = (dy / dist) * spring;

          if (sourceNode.id !== 'me' && !sourceNode.isDragging) {
            sourceNode.x += fx;
            sourceNode.y += fy;
          }
          if (targetNode.id !== 'me' && !targetNode.isDragging) {
            targetNode.x -= fx;
            targetNode.y -= fy;
          }
        }
      });

      // 3. Cluster View forces: pull nodes toward their cluster centroids
      if (viewMode === 'cluster') {
        nodes.forEach((node) => {
          if (node.id === 'me' || node.isDragging) return;
          const clusterId = node.clusterId;
          if (clusterId && clusterCentroids.has(clusterId)) {
            const targetCentroid = clusterCentroids.get(clusterId)!;
            const cdx = targetCentroid.x - node.x;
            const cdy = targetCentroid.y - node.y;
            node.x += cdx * 0.035;
            node.y += cdy * 0.035;
          }
        });
      }

      draw();
      animId = requestAnimationFrame(simulate);
    };

    simulate();
    return () => cancelAnimationFrame(animId);
  }, [nodes, links, viewMode, clusterCentroids]);

  // --- Draw Loop ---
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    // Subtle dark gradient background
    const bgGrad = ctx.createRadialGradient(
      width / 2 + offset.x,
      height / 2 + offset.y,
      40,
      width / 2 + offset.x,
      height / 2 + offset.y,
      Math.max(width, height) * 0.8
    );
    bgGrad.addColorStop(0, '#0a0d14');
    bgGrad.addColorStop(1, '#030407');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Background grid dots
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    const gridSize = 40 * zoom;
    const startX = ((offset.x + width / 2) % gridSize) - gridSize;
    const startY = ((offset.y + height / 2) % gridSize) - gridSize;
    for (let gx = startX; gx < width + gridSize; gx += gridSize) {
      for (let gy = startY; gy < height + gridSize; gy += gridSize) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Center coordinate origin with pan and zoom
    ctx.save();
    ctx.translate(width / 2 + offset.x, height / 2 + offset.y);
    ctx.scale(zoom, zoom);

    // Active Highlight Filter sets
    const isQueryActive = Boolean(aiQueryResult && aiQueryResult.matchingNodeIds.size > 0);
    const isPathActive = Boolean(activePath && activePath.found);
    const isOpportunityActive = Boolean(activeOpportunity);

    const highlightedNodeIds = new Set<string>();
    const highlightedLinkKeys = new Set<string>();

    if (isPathActive && activePath) {
      activePath.nodeIds.forEach((id) => highlightedNodeIds.add(id));
      activePath.linkKeys.forEach((key) => highlightedLinkKeys.add(key));
    } else if (isQueryActive && aiQueryResult) {
      aiQueryResult.matchingNodeIds.forEach((id) => highlightedNodeIds.add(id));
      aiQueryResult.matchingLinkKeys.forEach((key) => highlightedLinkKeys.add(key));
    } else if (isOpportunityActive && activeOpportunity) {
      activeOpportunity.nodeIds.forEach((id) => highlightedNodeIds.add(id));
      activeOpportunity.linkKeys.forEach((key) => highlightedLinkKeys.add(key));
    } else if (selectedNode) {
      highlightedNodeIds.add(selectedNode.id);
      // Highlight direct neighbors
      links.forEach((l) => {
        if (l.source === selectedNode.id) {
          highlightedNodeIds.add(l.target);
          highlightedLinkKeys.add(`${l.source}-${l.target}`);
          highlightedLinkKeys.add(`${l.target}-${l.source}`);
        } else if (l.target === selectedNode.id) {
          highlightedNodeIds.add(l.source);
          highlightedLinkKeys.add(`${l.source}-${l.target}`);
          highlightedLinkKeys.add(`${l.target}-${l.source}`);
        }
      });
    }

    const hasAnyHighlight = highlightedNodeIds.size > 0;

    // 0. Cluster boundaries (in Cluster View)
    if (viewMode === 'cluster') {
      clusterCentroids.forEach((centroid, cId) => {
        const clusterNodes = nodes.filter((n) => n.clusterId === cId);
        if (clusterNodes.length === 0) return;

        ctx.save();
        ctx.beginPath();
        ctx.arc(centroid.x, centroid.y, 160, 0, Math.PI * 2);
        ctx.fillStyle = `${centroid.color}08`;
        ctx.fill();
        ctx.strokeStyle = `${centroid.color}25`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.stroke();

        // Cluster Title Pill
        ctx.setLineDash([]);
        ctx.fillStyle = `${centroid.color}ee`;
        ctx.font = 'bold 11px Plus Jakarta Sans, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(centroid.label.toUpperCase(), centroid.x, centroid.y - 170);
        ctx.restore();
      });
    }

    // 1. Draw Links
    links.forEach((link) => {
      const source = nodes.find((n) => n.id === link.source);
      const target = nodes.find((n) => n.id === link.target);
      if (!source || !target) return;

      const linkKeyA = `${link.source}-${link.target}`;
      const linkKeyB = `${link.target}-${link.source}`;
      const isHighlighted = highlightedLinkKeys.has(linkKeyA) || highlightedLinkKeys.has(linkKeyB);
      const isDimmed = hasAnyHighlight && !isHighlighted;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);

      // Edge Styling by Semantics (Requirement 3)
      if (isHighlighted) {
        ctx.strokeStyle = '#38bdf8'; // Bright cyan highlight
        ctx.lineWidth = 2.8;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
      } else if (isDimmed) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = 1;
      } else {
        switch (link.type) {
          case 'me_connection': {
            const score = link.strength || 5;
            if (score >= 8) {
              ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)'; // Emerald
              ctx.lineWidth = 2.2;
            } else if (score >= 6) {
              ctx.strokeStyle = 'rgba(14, 165, 233, 0.45)'; // Sky
              ctx.lineWidth = 1.7;
            } else {
              ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)'; // Slate
              ctx.lineWidth = 1.2;
            }
            break;
          }
          case 'mutual': {
            ctx.strokeStyle = 'rgba(99, 102, 241, 0.35)'; // Indigo
            ctx.lineWidth = 1.3;
            ctx.setLineDash([4, 4]);
            break;
          }
          case 'project': {
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.4)'; // Purple
            ctx.lineWidth = 1.6;
            break;
          }
          case 'organization': {
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.38)'; // Rose
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 3]);
            break;
          }
          default: {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.lineWidth = 1;
          }
        }
      }

      ctx.stroke();

      // Directional arrow markers for directional relationships
      if (link.direction === 'forward' && !isDimmed) {
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 40) {
          // Point midway or near target
          const midX = source.x + dx * 0.65;
          const midY = source.y + dy * 0.65;
          const angle = Math.atan2(dy, dx);
          const arrowLen = isHighlighted ? 7 : 5;

          ctx.beginPath();
          ctx.moveTo(midX, midY);
          ctx.lineTo(
            midX - arrowLen * Math.cos(angle - Math.PI / 6),
            midY - arrowLen * Math.sin(angle - Math.PI / 6)
          );
          ctx.lineTo(
            midX - arrowLen * Math.cos(angle + Math.PI / 6),
            midY - arrowLen * Math.sin(angle + Math.PI / 6)
          );
          ctx.closePath();
          ctx.fillStyle = ctx.strokeStyle;
          ctx.fill();
        }
      }

      ctx.restore();
    });

    // 2. Draw Nodes
    nodes.forEach((node) => {
      const isSelected = selectedNode?.id === node.id;
      const isHovered = hoveredNode?.id === node.id;
      const isHighlighted = highlightedNodeIds.has(node.id);
      const isDimmed = hasAnyHighlight && !isHighlighted;

      ctx.save();

      // Node opacity
      if (isDimmed) {
        ctx.globalAlpha = 0.18;
      }

      // Outer Selection / Path Glow Ring
      if (isSelected || isHighlighted) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
        ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = isSelected ? 2.5 : 1.5;
        ctx.stroke();
      }

      // Main Node Circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);

      // Node Fill & Stroke based on Entity Type (Requirement 1, 10, 12)
      if (node.type === 'me') {
        // Central Anchor: Rich Multi-ring Dark Navy & Electric Cyan
        ctx.fillStyle = '#081225';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
      } else if (node.type === 'person') {
        const score = node.relationshipScore || 5;
        if (score >= 8) {
          ctx.fillStyle = '#064e3b'; // Deep Emerald
          ctx.strokeStyle = '#10b981';
        } else if (score >= 6) {
          ctx.fillStyle = '#0c4a6e'; // Deep Sky
          ctx.strokeStyle = '#0ea5e9';
        } else if (score >= 4) {
          ctx.fillStyle = '#78350f'; // Deep Amber
          ctx.strokeStyle = '#f59e0b';
        } else {
          ctx.fillStyle = '#1e293b'; // Slate
          ctx.strokeStyle = '#64748b';
        }
        ctx.lineWidth = isSelected ? 2.8 : 1.8;
      } else if (node.type === 'project') {
        ctx.fillStyle = '#3b0764'; // Deep Violet
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = isSelected ? 2.8 : 2;
      } else if (node.type === 'org') {
        ctx.fillStyle = '#4c0519'; // Deep Rose
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = isSelected ? 2.8 : 2;
      }

      ctx.fill();
      ctx.stroke();

      // Inner Core Accent
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();

      // Sequence number badge if active introduction path (Requirement 5)
      if (isPathActive && activePath && activePath.nodeIds.includes(node.id)) {
        const stepIdx = activePath.nodeIds.indexOf(node.id);
        ctx.beginPath();
        ctx.arc(node.x + node.radius - 2, node.y - node.radius + 2, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 9px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stepIdx === 0 ? 'YOU' : `${stepIdx}`, node.x + node.radius - 2, node.y - node.radius + 2);
      }

      // Progressive Label Disclosure (Requirement 14)
      const shouldShowLabel =
        zoom > 1.2 ||
        node.type === 'me' ||
        isSelected ||
        isHovered ||
        isHighlighted ||
        (zoom > 0.65 && (node.type === 'project' || node.type === 'org' || (node.relationshipScore && node.relationshipScore >= 7)));

      if (shouldShowLabel && !isDimmed) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = node.type === 'me' ? 'bold 12px Plus Jakarta Sans, sans-serif' : '10px Plus Jakarta Sans, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';

        // Draw node label
        const displayLabel = node.label.length > 20 ? `${node.label.slice(0, 18)}…` : node.label;
        ctx.fillText(displayLabel, node.x, node.y + node.radius + 6);

        // Show score or subtitle if zoomed in
        if (zoom > 0.85) {
          if (node.type === 'person' && node.relationshipScore) {
            ctx.fillStyle = '#94a3b8';
            ctx.font = '9px JetBrains Mono, monospace';
            ctx.fillText(`${node.relationshipScore}/10`, node.x, node.y + node.radius + 18);
          } else if (node.type === 'org' && node.category) {
            ctx.fillStyle = '#fda4af';
            ctx.font = '8px Plus Jakarta Sans, sans-serif';
            ctx.fillText(node.category, node.x, node.y + node.radius + 18);
          } else if (node.type === 'project') {
            ctx.fillStyle = '#d8b4fe';
            ctx.font = '8px Plus Jakarta Sans, sans-serif';
            ctx.fillText('Project', node.x, node.y + node.radius + 18);
          }
        }
      }

      ctx.restore();
    });

    ctx.restore();
    ctx.restore();
  }, [
    nodes,
    links,
    offset,
    zoom,
    selectedNode,
    hoveredNode,
    aiQueryResult,
    activePath,
    activeOpportunity,
    viewMode,
    clusterCentroids,
  ]);

  // Redraw when transform or selection changes
  useEffect(() => {
    draw();
  }, [draw]);

  // Window resize handler
  useEffect(() => {
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  // Timeline auto-play
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isTimelinePlaying) {
      timer = setInterval(() => {
        setTimelineYear((curr) => {
          const next = curr + 1;
          if (next > yearNow) {
            setIsTimelinePlaying(false);
            return yearNow;
          }
          return next;
        });
      }, 1600);
    }
    return () => clearInterval(timer);
  }, [isTimelinePlaying]);

  // --- Interaction Event Handlers ---
  const handleMouseDown = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left - canvas.clientWidth / 2 - offset.x;
    const clickY = e.clientY - rect.top - canvas.clientHeight / 2 - offset.y;
    const scaledX = clickX / zoom;
    const scaledY = clickY / zoom;

    // Check if clicked on a node to drag
    const hitNode = nodes.find((n) => {
      const dx = n.x - scaledX;
      const dy = n.y - scaledY;
      return Math.sqrt(dx * dx + dy * dy) <= n.radius + 5;
    });

    if (hitNode && hitNode.id !== 'me') {
      hitNode.isDragging = true;
      setDraggedNode(hitNode);
    } else {
      setIsDraggingCanvas(true);
      setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (draggedNode) {
      const rect = canvas.getBoundingClientRect();
      const currentX = (e.clientX - rect.left - canvas.clientWidth / 2 - offset.x) / zoom;
      const currentY = (e.clientY - rect.top - canvas.clientHeight / 2 - offset.y) / zoom;
      draggedNode.x = currentX;
      draggedNode.y = currentY;
      draggedNode.vx = 0;
      draggedNode.vy = 0;
      draw();
      return;
    }

    if (isDraggingCanvas) {
      setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
      draw();
      return;
    }

    // Hover detection
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left - canvas.clientWidth / 2 - offset.x;
    const mouseY = e.clientY - rect.top - canvas.clientHeight / 2 - offset.y;
    const scaledX = mouseX / zoom;
    const scaledY = mouseY / zoom;

    const hit = nodes.find((n) => {
      const dx = n.x - scaledX;
      const dy = n.y - scaledY;
      return Math.sqrt(dx * dx + dy * dy) <= n.radius + 4;
    });

    if (hit) {
      setHoveredNode(hit);
      setHoverPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    } else {
      setHoveredNode(null);
      setHoverPosition(null);
    }
  };

  const handleMouseUp = () => {
    if (draggedNode) {
      draggedNode.isDragging = false;
      setDraggedNode(null);
    }
    setIsDraggingCanvas(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((prev) => Math.max(0.35, Math.min(2.8, prev * zoomFactor)));
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left - canvas.clientWidth / 2 - offset.x;
    const clickY = e.clientY - rect.top - canvas.clientHeight / 2 - offset.y;
    const scaledX = clickX / zoom;
    const scaledY = clickY / zoom;

    // Check hit node
    const found = nodes.find((n) => {
      const dx = n.x - scaledX;
      const dy = n.y - scaledY;
      return Math.sqrt(dx * dx + dy * dy) <= n.radius + 5;
    });

    if (found) {
      setSelectedNode(found);
      setSelectedLink(null);
      // If pathfinding target is being chosen
      if (pathfindingTargetId) {
        executePathfinding(found.id);
        setPathfindingTargetId(null);
      }
    } else {
      // Check hit link
      let clickedLink: GraphLink | null = null;
      for (const link of links) {
        const s = nodes.find((n) => n.id === link.source);
        const t = nodes.find((n) => n.id === link.target);
        if (s && t) {
          // Point to line segment distance
          const lineDist = distToSegment({ x: scaledX, y: scaledY }, s, t);
          if (lineDist < 8) {
            clickedLink = link;
            break;
          }
        }
      }

      if (clickedLink) {
        setSelectedLink(clickedLink);
        setSelectedNode(null);
      } else {
        // Deselect
        setSelectedNode(null);
        setSelectedLink(null);
      }
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = (e.clientX - rect.left - canvas.clientWidth / 2 - offset.x) / zoom;
    const clickY = (e.clientY - rect.top - canvas.clientHeight / 2 - offset.y) / zoom;

    const found = nodes.find((n) => {
      const dx = n.x - clickX;
      const dy = n.y - clickY;
      return Math.sqrt(dx * dx + dy * dy) <= n.radius + 5;
    });

    if (found) {
      // Smoothly pan camera to center on this node
      setOffset({ x: -found.x * zoom, y: -found.y * zoom });
      setZoom(1.2);
      setSelectedNode(found);
      if (found.type === 'project') {
        setGraphWorkspaceProjectId(found.id);
      }
    }
  };

  // Helper point-to-line segment distance
  function distToSegment(
    p: { x: number; y: number },
    v: { x: number; y: number },
    w: { x: number; y: number }
  ) {
    const l2 = (w.x - v.x) ** 2 + (w.y - v.y) ** 2;
    if (l2 === 0) return Math.sqrt((p.x - v.x) ** 2 + (p.y - v.y) ** 2);
    let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.sqrt(
      (p.x - (v.x + t * (w.x - v.x))) ** 2 + (p.y - (v.y + t * (w.y - v.y))) ** 2
    );
  }

  // --- Zoom Controls ---
  const handleZoomIn = () => setZoom((prev) => Math.min(2.8, prev * 1.2));
  const handleZoomOut = () => setZoom((prev) => Math.max(0.35, prev / 1.2));
  const handleResetView = () => {
    setZoom(0.95);
    setOffset({ x: 0, y: 0 });
    setSelectedNode(null);
    setSelectedLink(null);
    setActivePath(null);
    setAiQueryResult(null);
    setActiveOpportunity(null);
  };

  // --- Introduction Pathfinding Execution ---
  const executePathfinding = (targetId: string) => {
    const result = findIntroductionPath(
      targetId,
      people,
      projects,
      organizations,
      userProfile,
      organizationMemberships
    );
    setActivePath(result);
    // Focus target
    const targetNode = nodes.find((n) => n.id === targetId);
    if (targetNode) {
      setSelectedNode(targetNode);
    }
  };

  // --- AI Query Execution ---
  const handleExecuteAiQuery = async (queryText: string) => {
    if (!queryText.trim()) return;
    setIsAiLoading(true);

    // 1. Instant deterministic local graph search
    const localResult = queryNetworkGraph(
      queryText,
      people,
      projects,
      organizations,
      userProfile,
      organizationMemberships
    );

    setAiQueryResult(localResult);

    // Center camera on matched nodes if any
    if (localResult.matchingNodeIds.size > 1) {
      let avgX = 0;
      let avgY = 0;
      let count = 0;
      nodes.forEach((n) => {
        if (localResult.matchingNodeIds.has(n.id) && n.id !== 'me') {
          avgX += n.x;
          avgY += n.y;
          count++;
        }
      });
      if (count > 0) {
        setOffset({ x: -(avgX / count) * zoom, y: -(avgY / count) * zoom });
      }
    }

    // 2. Optional server Gemini AI query for richer conversational summary
    try {
      const resp = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          prompt: `Analyze the user's relationship graph query: "${queryText}". Output a 2-sentence tactical summary of who to contact and why based only on the network context.`,
          networkContext: {
            peopleCount: people.length,
            projectsCount: projects.length,
            matchedEntities: localResult.matchedEntities,
          },
        }),
      });

      if (resp.ok) {
        const json = await resp.json();
        if (json.message) {
          setAiQueryResult((prev) =>
            prev
              ? {
                  ...prev,
                  explanation: `${prev.explanation} — ${json.message}`,
                }
              : prev
          );
        }
      }
    } catch {
      // Local result already active and accurate
    } finally {
      setIsAiLoading(false);
    }
  };

  // Precomputed health for selected person
  const selectedPersonHealth: RelationshipHealth | null = useMemo(() => {
    if (!selectedNode || selectedNode.type !== 'person' || !selectedNode.data) return null;
    return computeRelationshipHealth(selectedNode.data, interactions, projects, organizations);
  }, [selectedNode, interactions, projects, organizations]);

  // Center node intelligence summary (Requirement 10)
  const networkMetrics = useMemo(() => {
    const totalPeople = people.filter((p) => !p.isArchived).length;
    const strongRelationships = people.filter((p) => !p.isArchived && p.relationshipScore >= 8).length;
    const activeRelationships = people.filter((p) => !p.isArchived && p.relationshipStatus === 'Active').length;
    const dormantRelationships = people.filter((p) => {
      if (p.isArchived) return false;
      const h = computeRelationshipHealth(p, interactions, projects, organizations);
      return h.cadenceStatus === 'overdue';
    }).length;
    const totalMutualReach = people.reduce((acc, p) => acc + (p.knownPersonIds?.length || 0), 0);

    return {
      totalPeople,
      totalProjects: projects.filter((p) => !p.isArchived).length,
      totalOrgs: organizations.length,
      strongRelationships,
      activeRelationships,
      dormantRelationships,
      totalMutualReach,
      averageScore:
        totalPeople > 0
          ? Math.round(
              (people.reduce((acc, p) => acc + (p.relationshipScore || 5), 0) / totalPeople) * 10
            ) / 10
          : 0,
    };
  }, [people, projects, organizations, interactions]);

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-4 animate-in fade-in duration-150">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
            Ecosystem & Topology
          </span>
          <div className="flex items-center gap-2.5 mt-0.5">
            <h1 className="font-serif text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC]">
              Visual Relationship Graph
            </h1>
            <span className="text-[10px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full bg-[#E6EEE7] text-[#244B3B] dark:bg-[#222A25] dark:text-[#A9D1B4] border border-[#244B3B]/30">
              AI Intelligence
            </span>
          </div>
          <p className="text-xs text-[#737B75] dark:text-[#9DA6A0] mt-1">
            Interactive ecosystem map linking You, People, Projects, Organizations, and Introduction Routes
          </p>
        </div>

        {/* Top Controls Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle: Organic vs Cluster (Requirement 8) */}
          <div className="flex items-center bg-[#F6F5F1] dark:bg-[#222A25] p-1 rounded-xl border border-[#E6E5DF] dark:border-[#354139] text-xs">
            <button
              onClick={() => setViewMode('organic')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'organic'
                  ? 'bg-[#244B3B] text-white font-medium shadow-xs'
                  : 'text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
              }`}
            >
              Organic View
            </button>
            <button
              onClick={() => setViewMode('cluster')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'cluster'
                  ? 'bg-[#244B3B] text-white font-medium shadow-xs'
                  : 'text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
              }`}
            >
              Cluster View
            </button>
          </div>

          {/* Node Type Selector */}
          <div className="flex items-center bg-[#F6F5F1] dark:bg-[#222A25] p-1 rounded-xl border border-[#E6E5DF] dark:border-[#354139] text-xs">
            <button
              onClick={() => setSelectedNodeType('all')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                selectedNodeType === 'all'
                  ? 'bg-[#244B3B] text-white font-medium shadow-xs'
                  : 'text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setSelectedNodeType('people')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                selectedNodeType === 'people'
                  ? 'bg-[#244B3B] text-white font-medium shadow-xs'
                  : 'text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
              }`}
            >
              People
            </button>
            <button
              onClick={() => setSelectedNodeType('projects')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                selectedNodeType === 'projects'
                  ? 'bg-[#244B3B] text-white font-medium shadow-xs'
                  : 'text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
              }`}
            >
              Projects
            </button>
            <button
              onClick={() => setSelectedNodeType('orgs')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                selectedNodeType === 'orgs'
                  ? 'bg-[#244B3B] text-white font-medium shadow-xs'
                  : 'text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
              }`}
            >
              Orgs
            </button>
          </div>

          {/* Relationship strength filter slider */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-xl text-xs">
            <span className="text-[#737B75] dark:text-[#9DA6A0] font-medium">Rel: ≥ {minScore}/10</span>
            <input
              type="range"
              min="1"
              max="10"
              value={minScore}
              onChange={(e) => setMinScore(parseInt(e.target.value, 10))}
              className="w-16 h-1 bg-[#E6E5DF] dark:bg-[#354139] rounded-lg appearance-none cursor-pointer accent-[#244B3B]"
            />
          </div>

          {/* Opportunities Toggle (Requirement 6) */}
          <button
            onClick={() => {
              setShowOpportunities(!showOpportunities);
              if (showNetworkGaps) setShowNetworkGaps(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
              showOpportunities
                ? 'bg-amber-500 text-neutral-950 border-amber-400'
                : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Opportunities</span>
            <span className="ml-0.5 text-[10px] px-1.5 py-0.2 rounded-full bg-amber-400/30 text-amber-900 dark:text-amber-200 font-mono">
              {detectedOpportunities.length}
            </span>
          </button>

          {/* Network Gaps Toggle (Requirement 11) */}
          <button
            onClick={() => {
              setShowNetworkGaps(!showNetworkGaps);
              if (showOpportunities) setShowOpportunities(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
              showNetworkGaps
                ? 'bg-purple-600 text-white border-purple-500'
                : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>Network Gaps</span>
          </button>

          {/* Timeline Toggle (Requirement 9) */}
          <button
            onClick={() => setShowTimeline(!showTimeline)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
              showTimeline
                ? 'bg-sky-500 text-neutral-950 border-sky-400 font-semibold'
                : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Timeline</span>
          </button>
        </div>
      </div>

      {/* "Ask My Network ✨" Search & Natural-Language Control (Requirement 4) */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-3 shadow-md space-y-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleExecuteAiQuery(aiQuery);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Sparkles className="w-4 h-4 text-sky-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder="Ask My Network ✨ (e.g. 'Who can introduce me to investors?', 'Who knows someone at Apex Labs?', 'Construction tech experts')..."
              className="w-full pl-10 pr-4 py-2 bg-neutral-950/80 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isAiLoading || !aiQuery.trim()}
            className="px-4 py-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-neutral-950 font-semibold rounded-xl text-xs transition-colors shrink-0 flex items-center gap-1.5 shadow-sm"
          >
            {isAiLoading ? 'Analyzing...' : 'Ask Graph'}
          </button>

          {(aiQueryResult || activePath || activeOpportunity) && (
            <button
              type="button"
              onClick={() => {
                setAiQueryResult(null);
                setActivePath(null);
                setActiveOpportunity(null);
                setAiQuery('');
              }}
              className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-xl text-xs transition-colors"
            >
              Clear Highlighting
            </button>
          )}
        </form>

        {/* Suggestion Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] text-neutral-400">
          <span className="text-neutral-500 shrink-0 font-medium">Quick Prompts:</span>
          {[
            'Who can introduce me to investors?',
            'Who has expertise in construction tech?',
            'Who knows someone at Apex Labs?',
            'Who haven’t I interacted with recently?',
            'Show active project collaborators',
          ].map((promptText, idx) => (
            <button
              key={idx}
              onClick={() => {
                setAiQuery(promptText);
                handleExecuteAiQuery(promptText);
              }}
              className="px-2.5 py-1 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 hover:text-white transition-colors border border-neutral-800 shrink-0 text-left"
            >
              {promptText}
            </button>
          ))}
        </div>

        {/* Query Result Card if active */}
        {aiQueryResult && (
          <div className="p-3 bg-sky-950/40 border border-sky-900/60 rounded-xl text-xs text-sky-200 flex items-start justify-between gap-3 animate-in fade-in duration-100">
            <div className="space-y-1">
              <div className="font-semibold text-sky-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>AI Graph Explanation</span>
              </div>
              <p className="text-[11px] text-sky-200/90 leading-relaxed">
                {aiQueryResult.explanation}
              </p>
              {aiQueryResult.matchedEntities.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {aiQueryResult.matchedEntities.slice(0, 6).map((ent, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        const n = nodes.find((item) => item.id === ent.id);
                        if (n) {
                          setSelectedNode(n);
                          setOffset({ x: -n.x * zoom, y: -n.y * zoom });
                        }
                      }}
                      className="px-2 py-0.5 rounded bg-sky-900/50 hover:bg-sky-800 text-[10px] text-white border border-sky-700/50 transition-colors"
                      title={ent.reason}
                    >
                      {ent.label} · {ent.type}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() => setAiQueryResult(null)}
              className="text-sky-400 hover:text-white p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Graph Viewport Container */}
      <div
        ref={containerRef}
        className="graphbox relative w-full h-[660px] bg-neutral-950 rounded-2xl border border-neutral-800 overflow-hidden shadow-2xl"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);handleMouseDown(e)}}
          onPointerMove={handleMouseMove}
          onPointerUp={handleMouseUp} onPointerCancel={handleMouseUp}
          onClick={handleCanvasClick}
          onDoubleClick={handleDoubleClick}
          onWheel={handleWheel}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Hover Tooltip (Requirement 13) */}
        {hoveredNode && hoverPosition && !selectedNode && (
          <div
            style={{
              left: `${Math.min(hoverPosition.x + 12, (containerRef.current?.clientWidth || 800) - 220)}px`,
              top: `${Math.max(hoverPosition.y - 45, 12)}px`,
            }}
            className="pointer-events-none absolute z-20 w-48 p-2.5 bg-neutral-900/95 backdrop-blur-md border border-neutral-700 rounded-xl shadow-2xl text-white space-y-1 text-xs"
          >
            <div className="font-bold text-xs truncate">{hoveredNode.label}</div>
            <div className="text-[10px] text-neutral-400 truncate">
              {hoveredNode.type === 'me'
                ? 'Central Anchor (You)'
                : hoveredNode.category || hoveredNode.type}
            </div>
            {hoveredNode.relationshipScore && (
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono">
                <span>Strength:</span>
                <span>{hoveredNode.relationshipScore}/10</span>
              </div>
            )}
            <div className="text-[9px] text-neutral-500">Click to inspect relationship</div>
          </div>
        )}

        {/* Graph HUD / Legend Overlay */}
        <div className="absolute top-4 left-4 p-3 bg-neutral-900/90 backdrop-blur-md border border-neutral-800 rounded-xl text-xs space-y-2 text-white shadow-xl max-w-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-neutral-300 text-[11px] uppercase tracking-wider">
              Network Entities ({nodes.length})
            </span>
            <span className="text-[10px] text-neutral-400 font-mono">
              {viewMode === 'cluster' ? 'Cluster Layout' : 'Organic Layout'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border-2 border-sky-400" />
              <span>You (Anchor)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Strong (8–10)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
              <span>Active (6–7)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
              <span>Projects</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-pink-500" />
              <span>Organizations</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t border-dashed border-indigo-400" />
              <span>Mutual Links</span>
            </div>
          </div>
        </div>

        {/* Introduction Path Active Banner (Requirement 5) */}
        {activePath && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 p-2.5 px-4 bg-sky-950/90 backdrop-blur-md border border-sky-700/80 rounded-xl text-xs text-white shadow-xl flex items-center gap-3">
            <Route className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <span className="font-bold text-sky-300">
                Introduction Route: {activePath.degreesOfSeparation} Degrees
              </span>
              <span className="text-[11px] text-neutral-300 ml-2">
                {activePath.hops.map((h) => h.toLabel).join(' → ')}
              </span>
            </div>
            <button
              onClick={() => setActivePath(null)}
              className="text-neutral-400 hover:text-white p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Viewport Zoom & Canvas Controls */}
        <div className="absolute bottom-4 right-4 flex items-center gap-1.5 p-1.5 bg-neutral-900/90 backdrop-blur-md border border-neutral-800 rounded-xl text-white shadow-xl">
          <button
            onClick={handleZoomIn}
            className="p-1.5 hover:bg-neutral-800 rounded-lg transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-1.5 hover:bg-neutral-800 rounded-lg transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetView}
            className="p-1.5 hover:bg-neutral-800 rounded-lg transition-colors"
            title="Reset View"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Timeline Control Drawer (Requirement 9) */}
        {showTimeline && (
          <div className="absolute bottom-4 left-4 right-20 bg-neutral-900/95 backdrop-blur-md border border-neutral-800 rounded-xl p-3 text-white shadow-2xl flex items-center gap-4 animate-in slide-in-from-bottom-2">
            <button
              onClick={() => setIsTimelinePlaying(!isTimelinePlaying)}
              className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg text-white transition-colors shrink-0"
              title={isTimelinePlaying ? 'Pause Timeline' : 'Play Timeline'}
            >
              {isTimelinePlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400 font-medium">Network Evolution:</span>
                <span className="font-bold text-sky-400 font-mono text-sm">{timelineYear}</span>
              </div>
              <input
                type="range"
                min="2023"
                max={yearNow}
                step="1"
                value={timelineYear}
                onChange={(e) => {
                  setTimelineYear(parseInt(e.target.value, 10));
                  setIsTimelinePlaying(false);
                }}
                className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
              />
              <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
                <span>2023</span>
                <span>2024</span>
                <span>2025</span>
                <span>{yearNow} (Present)</span>
              </div>
            </div>

            <button
              onClick={() => {
                setTimelineYear(yearNow);
                setIsTimelinePlaying(false);
              }}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 shrink-0"
            >
              Reset to Present
            </button>
          </div>
        )}

        {/* Opportunities Overlay Drawer (Requirement 6) */}
        {showOpportunities && (
          <div className="absolute top-4 right-4 w-84 max-h-[90%] bg-neutral-900/95 backdrop-blur-md border border-neutral-800 rounded-2xl p-4 text-white shadow-2xl flex flex-col overflow-hidden animate-in fade-in duration-100 z-30">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold">Network Opportunities</h3>
              </div>
              <button
                onClick={() => setShowOpportunities(false)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-2.5 py-3 pr-1 text-xs">
              {detectedOpportunities.map((opp) => (
                <div
                  key={opp.id}
                  onClick={() => {
                    setActiveOpportunity(opp);
                    // Center camera on primary node
                    const n = nodes.find((item) => opp.nodeIds.includes(item.id) && item.id !== 'me');
                    if (n) {
                      setOffset({ x: -n.x * zoom, y: -n.y * zoom });
                    }
                  }}
                  className={`p-3 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                    activeOpportunity?.id === opp.id
                      ? 'bg-amber-950/40 border-amber-500/80 shadow-sm'
                      : 'bg-neutral-800/60 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-400/20 text-amber-300">
                      {opp.tag}
                    </span>
                    <span className="text-[10px] text-neutral-500 font-mono">
                      Synergy: {opp.relevanceScore}/10
                    </span>
                  </div>
                  <div className="font-semibold text-white leading-snug">{opp.title}</div>
                  <p className="text-[11px] text-neutral-400 leading-relaxed">
                    {opp.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Network Gaps Overlay Drawer (Requirement 11) */}
        {showNetworkGaps && (
          <div className="absolute top-4 right-4 w-84 max-h-[90%] bg-neutral-900/95 backdrop-blur-md border border-neutral-800 rounded-2xl p-4 text-white shadow-2xl flex flex-col overflow-hidden animate-in fade-in duration-100 z-30">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold">Network Gaps Analysis</h3>
              </div>
              <button
                onClick={() => setShowNetworkGaps(false)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-3.5 py-3 pr-1 text-xs">
              <p className="text-[11px] text-neutral-300 leading-relaxed bg-neutral-800/40 p-2.5 rounded-xl border border-neutral-800">
                {networkGaps.summary}
              </p>

              <div>
                <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-1.5">
                  Strongest Network Sectors
                </div>
                <div className="space-y-1.5">
                  {networkGaps.strongSectors.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-lg bg-neutral-800/60"
                    >
                      <span>{s.name}</span>
                      <span className="font-mono text-emerald-400 font-bold">{s.count} links</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-1.5">
                  Underrepresented Opportunity Sectors
                </div>
                <div className="space-y-1.5">
                  {networkGaps.underrepresentedSectors.map((gap, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-neutral-800/60 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium text-white">{gap.name}</div>
                        <div className="text-[10px] text-neutral-500">
                          {gap.currentCount === 0 ? '0 direct contacts' : `${gap.currentCount} contact`}
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-purple-950/60 text-purple-300 border border-purple-800">
                        Expansion Area
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Selected Entity Inspector Drawer (Requirement 2, 7, 10) */}
        {selectedNode && (
          <div className="absolute top-4 right-4 w-80 max-h-[92%] bg-neutral-900/95 backdrop-blur-md border border-neutral-800 rounded-2xl p-4 text-white shadow-2xl flex flex-col overflow-hidden animate-in fade-in duration-100 z-20">
            {/* Drawer Header */}
            <div className="flex items-start justify-between pb-3 border-b border-neutral-800">
              <div className="min-w-0 pr-2">
                <span className="text-[10px] uppercase font-bold tracking-wider text-sky-400">
                  {selectedNode.type === 'me'
                    ? 'Center Anchor'
                    : selectedNode.type === 'person'
                    ? 'Person Node'
                    : selectedNode.type === 'project'
                    ? 'Project Node'
                    : 'Organization Node'}
                </span>
                <h3 className="text-base font-bold truncate text-white">{selectedNode.label}</h3>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-neutral-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="overflow-y-auto space-y-4 py-3 text-xs">
              {/* --- VIEW: CENTER ANCHOR 'ME' (Requirement 10) --- */}
              {selectedNode.type === 'me' && (
                <div className="space-y-3.5">
                  <div className="p-3 bg-neutral-800/60 rounded-xl border border-neutral-700/60 space-y-2">
                    <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                      Network Intelligence Overview
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 rounded bg-neutral-900/80">
                        <div className="text-neutral-500 text-[10px]">Total Contacts</div>
                        <div className="text-base font-bold text-white mt-0.5">
                          {networkMetrics.totalPeople}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-neutral-900/80">
                        <div className="text-neutral-500 text-[10px]">Organizations</div>
                        <div className="text-base font-bold text-white mt-0.5">
                          {networkMetrics.totalOrgs}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-neutral-900/80">
                        <div className="text-neutral-500 text-[10px]">Active Ventures</div>
                        <div className="text-base font-bold text-purple-400 mt-0.5">
                          {networkMetrics.totalProjects}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-neutral-900/80">
                        <div className="text-neutral-500 text-[10px]">Strong Links (≥8)</div>
                        <div className="text-base font-bold text-emerald-400 mt-0.5">
                          {networkMetrics.strongRelationships}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 text-neutral-300 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Average Network Score:</span>
                      <span className="font-mono font-bold text-white">
                        {networkMetrics.averageScore}/10
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Total 2nd-Degree Reach:</span>
                      <span className="font-mono font-bold text-sky-400">
                        {networkMetrics.totalMutualReach} links
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Dormant Relationships:</span>
                      <span className="font-mono font-bold text-amber-400">
                        {networkMetrics.dormantRelationships} overdue
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* --- VIEW: PERSON NODE (Requirement 2 & 7) --- */}
              {selectedNode.type === 'person' && selectedNode.data && (
                <div className="space-y-3.5">
                  {/* Basic Info */}
                  <div className="space-y-1">
                    <div className="text-neutral-300 font-medium">
                      {selectedNode.data.profession}
                      {selectedNode.data.company ? ` · ${selectedNode.data.company}` : ''}
                    </div>
                    {selectedNode.data.location && (
                      <div className="text-[11px] text-neutral-500">
                        📍 {selectedNode.data.location}
                      </div>
                    )}
                  </div>

                  {/* Relationship Health Metrics (Requirement 7) */}
                  {selectedPersonHealth && (
                    <div className="p-3 bg-neutral-800/60 rounded-xl border border-neutral-700/60 space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        <span>Relationship Health</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            selectedPersonHealth.cadenceStatus === 'healthy'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : selectedPersonHealth.cadenceStatus === 'due'
                              ? 'bg-amber-950 text-amber-300 border border-amber-800'
                              : 'bg-red-950 text-red-300 border border-red-800'
                          }`}
                        >
                          {selectedPersonHealth.cadenceStatus.toUpperCase()}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <div className="text-neutral-500">Connection Strength:</div>
                          <div className="text-sm font-bold text-emerald-400 font-mono">
                            {selectedPersonHealth.strength}/10
                          </div>
                        </div>
                        <div>
                          <div className="text-neutral-500">Strategic Synergy:</div>
                          <div className="text-sm font-bold text-sky-400 font-mono">
                            {selectedPersonHealth.collaborationPotential}/10
                          </div>
                        </div>
                        <div>
                          <div className="text-neutral-500">Interactions:</div>
                          <div className="font-mono text-white">
                            {selectedPersonHealth.interactionCount} logged
                          </div>
                        </div>
                        <div>
                          <div className="text-neutral-500">Last Contact:</div>
                          <div className="font-mono text-neutral-300">
                            {selectedPersonHealth.recencyDays !== null
                              ? `${selectedPersonHealth.recencyDays}d ago`
                              : 'No date'}
                          </div>
                        </div>
                      </div>

                      {selectedPersonHealth.lastInteractionSummary && (
                        <div className="text-[11px] text-neutral-400 bg-neutral-900/80 p-2 rounded border border-neutral-800">
                          <span className="text-neutral-500 block text-[10px]">Last Touchpoint:</span>
                          "{selectedPersonHealth.lastInteractionSummary}"
                        </div>
                      )}
                    </div>
                  )}

                  {/* Shared Connections Lineage (Requirement 2) */}
                  <div className="space-y-1.5 text-[11px]">
                    <div className="text-neutral-400 font-semibold uppercase tracking-wider text-[10px]">
                      Lineage & Shared Context
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Mutual Connections:</span>
                      <span className="text-white font-medium">
                        {selectedNode.data.knownPersonIds?.length || 0} contacts
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Shared Organizations:</span>
                      <span className="text-white font-medium">
                        {selectedNode.data.organizationIds?.length || 0}
                      </span>
                    </div>
                  </div>

                  {/* Associated Projects & Assigned Tasks Workload */}
                  {(() => {
                    const personProjects = projects.filter((p) =>
                      (p.teamMembers || []).some((m) => m.personId === selectedNode.data.id)
                    );
                    if (personProjects.length === 0) return null;

                    return (
                      <div className="space-y-2 pt-1 border-t border-neutral-800">
                        <div className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold flex items-center justify-between">
                          <span>Associated Projects ({personProjects.length})</span>
                        </div>
                        <div className="space-y-2">
                          {personProjects.map((p) => {
                            const membership = (p.teamMembers || []).find(
                              (m) => m.personId === selectedNode.data.id
                            );
                            const assignedTasks = (p.tasks || []).filter(
                              (t) => t.assignedPersonId === selectedNode.data.id
                            );
                            const pendingTasks = assignedTasks.filter((t) => t.status !== 'Completed');

                            return (
                              <div
                                key={p.id}
                                className="p-2.5 rounded-xl bg-neutral-800/60 border border-neutral-700/80 text-xs space-y-1.5"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-white text-xs">{p.name}</span>
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-700 text-neutral-300">
                                    {membership?.role || 'Member'}
                                  </span>
                                </div>
                                <div className="text-[11px] text-neutral-400">
                                  {pendingTasks.length} active task{pendingTasks.length !== 1 ? 's' : ''} assigned
                                  {assignedTasks.length > 0 && ` (${assignedTasks.length - pendingTasks.length} completed)`}
                                </div>
                                <button
                                  onClick={() => setGraphWorkspaceProjectId(p.id)}
                                  className="w-full py-1 px-2 rounded bg-neutral-700/80 hover:bg-neutral-600 text-[11px] text-teal-300 font-medium transition-colors flex items-center justify-center gap-1"
                                >
                                  <span>Manage Project Workspace & Tasks →</span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Skills Badges */}
                  {selectedNode.data.skills && selectedNode.data.skills.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold">
                        Expertise
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {selectedNode.data.skills.slice(0, 5).map((s: string, i: number) => (
                          <span
                            key={i}
                            className="text-[10px] px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 font-mono"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="pt-2 space-y-2">
                    <button
                      onClick={() => executePathfinding(selectedNode.data.id)}
                      className="w-full py-2 bg-sky-500 hover:bg-sky-400 text-neutral-950 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Route className="w-3.5 h-3.5" />
                      <span>Find Introduction Route</span>
                    </button>

                    <button
                      onClick={() => {
                        setSelectedPersonId(selectedNode.data.id);
                        setActiveTab('people');
                      }}
                      className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 text-white font-medium rounded-xl text-xs transition-colors flex items-center justify-center gap-1"
                    >
                      <span>Open Complete Profile</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* --- VIEW: PROJECT NODE (FULL LIVE INTELLIGENCE & EDITING) --- */}
              {selectedNode.type === 'project' && selectedNode.data && (() => {
                const liveProj = projects.find((p) => p.id === selectedNode.data.id) || selectedNode.data;
                const liveTasks = liveProj.tasks || [];
                const completedTasks = liveTasks.filter((t: any) => t.status === 'Completed').length;
                const progressPercent = liveTasks.length > 0 ? Math.round((completedTasks / liveTasks.length) * 100) : 0;
                const pendingMs = (liveProj.milestones || []).find((m: any) => m.status !== 'Completed');
                const ownerName =
                  liveProj.ownerPersonId === 'me' || !liveProj.ownerPersonId
                    ? 'You'
                    : people.find((p) => p.id === liveProj.ownerPersonId)?.fullName || liveProj.ownerPersonId;

                return (
                  <div className="space-y-3.5">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-purple-400 font-semibold">{liveProj.industry}</span>
                        <span className="px-2 py-0.5 rounded bg-purple-950/60 text-purple-300 text-[10px] font-medium border border-purple-800">
                          {liveProj.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-medium">
                        <Crown className="w-3 h-3 text-amber-400" />
                        <span>Owner: {ownerName}</span>
                      </div>
                      <p className="text-[11px] text-neutral-300 leading-relaxed line-clamp-3">
                        {liveProj.description}
                      </p>
                    </div>

                    {/* Progress Bar & Key Info */}
                    <div className="p-2.5 rounded-xl bg-neutral-800/60 border border-neutral-700 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-[11px] text-neutral-400">
                        <span>Task Progress</span>
                        <span className="text-white font-mono">{progressPercent}% ({completedTasks}/{liveTasks.length})</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-neutral-700 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      {pendingMs && (
                        <div className="text-[10px] text-amber-400 font-mono pt-1 flex items-center gap-1">
                          <Flag className="w-3 h-3" />
                          <span>Milestone: {pendingMs.title} ({pendingMs.dueDate})</span>
                        </div>
                      )}
                    </div>

                    {/* Connected Team Members */}
                    <div className="space-y-1.5">
                      <div className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold">
                        Connected Team ({liveProj.teamMembers?.length || 0})
                      </div>
                      <div className="space-y-1 max-h-36 overflow-y-auto">
                        {liveProj.teamMembers?.map((tm: any, i: number) => {
                          const pName =
                            tm.personId === 'me'
                              ? 'You'
                              : people.find((p) => p.id === tm.personId)?.fullName || tm.personId;
                          const tmTasks = liveTasks.filter((t: any) => t.assignedPersonId === tm.personId).length;
                          return (
                            <div
                              key={i}
                              className="flex items-center justify-between p-1.5 rounded bg-neutral-800/60 text-[11px]"
                            >
                              <span className="text-white font-medium">{pName}</span>
                              <div className="flex items-center gap-1.5">
                                {tmTasks > 0 && (
                                  <span className="text-[10px] text-teal-400 font-mono">{tmTasks}t</span>
                                )}
                                <span className="text-neutral-400 text-[10px]">{tm.role}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Project Graph Actions */}
                    <div className="pt-2 space-y-2">
                      <button
                        onClick={() => setGraphWorkspaceProjectId(liveProj.id)}
                        className="w-full py-2 bg-teal-500 hover:bg-teal-400 text-neutral-950 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Project & Manage Tasks</span>
                      </button>

                      <button
                        onClick={() => setGraphArrangeMeetingProject(liveProj)}
                        className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 text-teal-300 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 border border-neutral-700"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Schedule Project Meeting</span>
                      </button>

                      <button
                        onClick={() => executePathfinding(liveProj.id)}
                        className="w-full py-2 bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 border border-sky-500/30"
                      >
                        <Route className="w-3.5 h-3.5" />
                        <span>Trace Connection Route</span>
                      </button>

                      <button
                        onClick={() => {
                          setSelectedProjectId(liveProj.id);
                          setActiveTab('projects');
                        }}
                        className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 text-white font-medium rounded-xl text-xs transition-colors flex items-center justify-center gap-1"
                      >
                        <span>Open in Projects Tab</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* --- VIEW: ORGANIZATION NODE --- */}
              {selectedNode.type === 'org' && selectedNode.data && (
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <div className="text-rose-400 font-semibold text-xs">
                      {selectedNode.data.industry}
                    </div>
                    {selectedNode.data.location && (
                      <div className="text-[11px] text-neutral-500">
                        📍 {selectedNode.data.location}
                      </div>
                    )}
                    <p className="text-[11px] text-neutral-300 leading-relaxed line-clamp-3">
                      {selectedNode.data.description}
                    </p>
                  </div>

                  {/* Affiliated People in Network */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold">
                      Affiliated People in Network
                    </div>
                    <div className="space-y-1 max-h-36 overflow-y-auto">
                      {people
                        .filter((p) => p.organizationIds?.includes(selectedNode.data.id))
                        .map((p) => (
                          <div
                            key={p.id}
                            onClick={() => {
                              setSelectedPersonId(p.id);
                              setActiveTab('people');
                            }}
                            className="p-1.5 rounded bg-neutral-800/60 hover:bg-neutral-800 cursor-pointer text-[11px] flex items-center justify-between"
                          >
                            <span className="text-white font-medium">{p.fullName}</span>
                            <span className="text-neutral-400 text-[10px] font-mono">
                              {p.relationshipScore}/10
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 space-y-2">
                    <button
                      onClick={() => executePathfinding(selectedNode.data.id)}
                      className="w-full py-2 bg-sky-500 hover:bg-sky-400 text-neutral-950 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Route className="w-3.5 h-3.5" />
                      <span>Find Introduction Route</span>
                    </button>
                    <button
                      onClick={() => {
                        setSelectedOrganizationId(selectedNode.data.id);
                        setActiveTab('organizations');
                      }}
                      className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 text-white font-medium rounded-xl text-xs transition-colors flex items-center justify-center gap-1"
                    >
                      <span>View Organization Profile</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Selected Link Inspector Drawer (Requirement 2 & 3) */}
        {selectedLink && !selectedNode && (
          <div className="absolute top-4 right-4 w-76 bg-neutral-900/95 backdrop-blur-md border border-neutral-800 rounded-2xl p-4 text-white shadow-2xl space-y-3 animate-in fade-in duration-100 z-20 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <span className="text-[10px] uppercase font-bold tracking-wider text-sky-400">
                Relationship Link
              </span>
              <button
                onClick={() => setSelectedLink(null)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-white">
                {selectedLink.metadata?.context || 'Active Network Relationship'}
              </div>
              {selectedLink.metadata?.role && (
                <div>
                  <span className="text-neutral-500">Role: </span>
                  <span className="text-neutral-300 font-medium">{selectedLink.metadata.role}</span>
                </div>
              )}
              {selectedLink.strength && (
                <div className="flex items-center gap-1.5 text-emerald-400 font-mono">
                  <span>Strength:</span>
                  <span>{selectedLink.strength}/10</span>
                </div>
              )}
              <div className="text-[11px] text-neutral-400">
                Type:{' '}
                <span className="text-neutral-200 uppercase font-mono">{selectedLink.type}</span>
              </div>
            </div>
          </div>
        )}

        {/* Direct Project Workspace Modal from Graph Context */}
        {graphWorkspaceProjectId && (
          <ProjectWorkspaceModal
            projectId={graphWorkspaceProjectId}
            isOpen={!!graphWorkspaceProjectId}
            onClose={() => setGraphWorkspaceProjectId(null)}
          />
        )}

        {/* Direct Schedule Meeting Modal from Graph Context */}
        {graphArrangeMeetingProject && (
          <ArrangeMeetModal
            project={graphArrangeMeetingProject}
            isOpen={!!graphArrangeMeetingProject}
            onClose={() => setGraphArrangeMeetingProject(null)}
          />
        )}
      </div>
    </div>
  );
};
