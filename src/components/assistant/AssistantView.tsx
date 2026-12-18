import {headers,config} from '../../services/cloud';
import React, { useState, useRef, useEffect } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { Person, Project } from '../../types';
import { BirthdayWishModal } from '../birthdays/BirthdayWishModal';
import { ArrangeMeetModal } from '../projects/ArrangeMeetModal';
import {
  Bot,
  Send,
  Sparkles,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  User,
  FolderKanban,
  Clock,
  HeartHandshake,
  Lightbulb,
  Share2,
  Cake,
  Video,
  Phone,
} from 'lucide-react';
import { getScoreColor } from '../common/RelationshipSlider';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestedActions?: {
    actionType: string;
    targetEntity?: string;
    description: string;
    payload?: any;
    executed?: boolean;
  }[];
  referencedPersonIds?: string[];
  referencedProjectIds?: string[];
}

export const AssistantView: React.FC<{draft?:string}> = ({draft}) => {
  const {
    people,
    projects,
    organizations,
    interactions,
    opportunities,
    introductions,
    followUps,
    projectMeetings,
    userProfile,
    addPerson,
    updateRelationshipScore,
    addInteraction,
    addOpportunity,
    addIntroduction,
    addFollowUp,
    addProjectMeeting,
    setSelectedPersonId,
    setSelectedProjectId,
    setActiveTab,
  } = useNetwork();

  const [input, setInput] = useState('');
  useEffect(()=>{if(draft)setInput(draft)},[draft]);
  const [loading, setLoading] = useState(false);
  const [aiWishPerson, setAiWishPerson] = useState<Person | null>(null);
  const [aiMeetProject, setAiMeetProject] = useState<Project | null>(null);
  const [aiMeetPrefill, setAiMeetPrefill] = useState<{ date?: string; time?: string; title?: string }>({});
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-welcome',
      sender: 'assistant',
      text: `Hi ${userProfile.fullName.split(' ')[0]}. ${config.ai?'Ask me about your contacts, projects or follow-ups. Review suggested changes before applying them.':'Search by name, skill or company. Gemini is off, so I can only look up people.'}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (userPrompt?: string) => {
    const textToSend = userPrompt || input;
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      if(!config.ai){
        const query=textToSend.trim().toLowerCase();
        const words=query.split(/[^\p{L}\p{N}+#]+/u).filter(w=>w&&!['who','knows','can','find','me','in','at','is','my','the','with','a','do','i','know','show','works','for'].includes(w));
        const matches=people.filter(p=>!p.isArchived && (query==='all contacts'||(words.length&&words.every(w=>[p.fullName,p.profession,p.industry,p.company,...p.skills].join(' ').toLowerCase().includes(w)))));
        setMessages(list=>[...list,{id:'lookup-'+Date.now(),sender:'assistant',timestamp:userMsg.timestamp,
          text:matches.length?(matches.length>8?'First eight matches. Narrow your search to see fewer.':'Select a contact to open their profile.'):'No matches. Try a name, company or skill.',
          referencedPersonIds:matches.slice(0,8).map(p=>p.id)}]);
        return;
      }
      // Build lightweight network context to ground Gemini accurately
      const networkContext = {
        currentUser: userProfile.fullName,
        people: people.map((p) => ({
          id: p.id,
          name: p.fullName,
          company: p.company,
          profession: p.profession,
          industry: p.industry,
          phone: p.phone,
          whatsapp: p.whatsapp,
          birthday: p.birthday,
          birthdayMonth: p.birthdayMonth,
          birthdayDay: p.birthdayDay,
          relationshipScore: p.relationshipScore,
          collaborationPotential: p.collaborationPotential,
          skills: p.skills,
          cadence: p.cadence,
          lastInteractionDate: p.lastInteractionDate,
          lastInteractionSummary: p.lastInteractionSummary,
          whatTheyreBuilding: p.whatTheyreBuilding,
          howICanHelpThem: p.howICanHelpThem,
          howTheyCanHelpMe: p.howTheyCanHelpMe,
          knownPeople: p.knownPersonIds,
        })),
        projects: projects.map((pr) => ({
          id: pr.id,
          name: pr.name,
          industry: pr.industry,
          objective: pr.objective,
          requiredSkills: pr.requiredSkills,
          teamMemberIds: pr.teamMembers.map((tm) => tm.personId),
          meetings: projectMeetings.filter((m) => m.projectId === pr.id),
        })),
        projectMeetings: projectMeetings.map((m) => ({
          id: m.id,
          projectId: m.projectId,
          title: m.title,
          date: m.date,
          startTime: m.startTime,
          platform: m.platform,
          meetingUrl: m.meetingUrl,
          participantIds: m.participantIds,
          status: m.meetingStatus,
        })),
        recentInteractions: interactions.slice(0, 10).map((i) => ({
          personId: i.personId,
          date: i.date,
          type: i.type,
          summary: i.summary,
        })),
        opportunities: opportunities.map((o) => ({
          name: o.name,
          status: o.status,
          personId: o.relatedPersonId,
        })),
        introductions: introductions.map((i) => ({
          personAId: i.personAId,
          personBId: i.personBId,
          status: i.status,
          reason: i.reason,
        })),
      };

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          prompt: textToSend,
          networkContext,
        }),
      });

      if (!res.ok) {
        throw new Error((await res.json()).error || 'Please retry.');
      }

      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}`,
        sender: 'assistant',
        text: data.message || 'I have analyzed your network query.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedActions: data.suggestedActions || [],
        referencedPersonIds: data.referencedPersonIds || [],
        referencedProjectIds: data.referencedProjectIds || [],
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error('AI Assistant Error:', err);
      const fallbackMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: `I encountered an error querying the intelligence engine: ${err.message || 'Please retry.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setLoading(false);
    }
  };

  // Execute action proposed by the assistant
  const handleExecuteAction = (msgId: string, actionIdx: number) => {
    const msg = messages.find((m) => m.id === msgId);
    if (!msg || !msg.suggestedActions || !msg.suggestedActions[actionIdx]) return;

    const action = msg.suggestedActions[actionIdx];
    const p = action.payload || {};

    try {
      if (action.actionType === 'UPDATE_SCORE') {
        const targetPerson = people.find(
          (pe) => pe.id === p.personId || pe.fullName.toLowerCase() === (p.personName || '').toLowerCase()
        );
        if (targetPerson && p.newScore) {
          updateRelationshipScore(targetPerson.id, p.newScore, p.reason || 'AI requested score adjustment');
        }
      } else if (action.actionType === 'CREATE_PERSON') {
        addPerson({
          fullName: p.fullName || action.targetEntity || 'New Contact',
          profession: p.profession || 'Professional',
          company: p.company || 'Independent',
          industry: p.industry || 'Technology',
          relationshipScore: p.relationshipScore || 5,
          collaborationPotential: 5,
          relationshipTypes: ['Professional'],
          relationshipStatus: 'Active',
          cadence: 'Monthly',
          email: p.email || '',
          phone: p.phone || '',
          tags: ['AI Added'],
          categories: [p.industry || 'Technology'],
          projectIds: [],
          organizationIds: [],
          knownPersonIds: [],
          skills: p.skills || [],
          languages: ['English'],
          whoTheyAre: { background: p.notes || '', communities: [] },
          whatTheyCareAbout: { interests: [], hobbies: [], ambitions: '', causes: [], frequentTopics: [] },
          whatTheyreGoodAt: { skillsSummary: '', uniqueCapabilities: [], problemsTheyCanSolve: [], resources: [] },
          whatTheyreBuilding: { currentProjects: [], startups: [], goals: [] },
          howICanHelpThem: { introductionsICanMake: [], resourcesICanProvide: [], skillsICanProvide: [], notes: '' },
          howTheyCanHelpMe: { skillsTheyCanProvide: [], connectionsTheyCanMake: [], resourcesTheyCanProvide: [], notes: '' },
        });
      } else if (action.actionType === 'CREATE_INTERACTION') {
        const targetPerson = people.find(
          (pe) => pe.id === p.personId || pe.fullName.toLowerCase() === (p.personName || '').toLowerCase()
        );
        if (targetPerson) {
          addInteraction({
            personId: targetPerson.id,
            date: p.date || new Date().toISOString().split('T')[0],
            type: p.type || 'Meeting',
            summary: p.summary || action.description,
            notes: p.notes,
            location: p.location,
            outcome: p.outcome,
          });
        }
      } else if (action.actionType === 'CREATE_FOLLOWUP') {
        const targetPerson = people.find(
          (pe) => pe.id === p.personId || pe.fullName.toLowerCase() === (p.personName || '').toLowerCase()
        );
        if (targetPerson) {
          const due = new Date();
          due.setDate(due.getDate() + (p.dueDays || 7));
          addFollowUp({
            personId: targetPerson.id,
            reason: p.reason || action.description,
            dueDate: due.toISOString().split('T')[0],
            isCompleted: false,
          });
        }
      } else if (action.actionType === 'DRAFT_BIRTHDAY_WISH') {
        const target = people.find(
          (pe) =>
            pe.id === p.personId ||
            pe.fullName.toLowerCase().includes((p.personName || action.targetEntity || '').toLowerCase())
        );
        if (target) {
          setAiWishPerson(target);
        }
      } else if (action.actionType === 'INITIATE_CALL') {
        const target = people.find(
          (pe) =>
            pe.id === p.personId ||
            pe.fullName.toLowerCase().includes((p.personName || action.targetEntity || '').toLowerCase())
        );
        const phone = target?.phone || target?.whatsapp || p.phone;
        if (phone) {
          window.location.href = `tel:${phone}`;
        }
      } else if (action.actionType === 'ARRANGE_PROJECT_MEET') {
        const targetProj =
          projects.find(
            (pr) =>
              pr.id === p.projectId ||
              pr.name.toLowerCase().includes((p.projectName || action.targetEntity || '').toLowerCase())
          ) || projects[0];

        if (targetProj) {
          setAiMeetProject(targetProj);
          setAiMeetPrefill({
            date: p.date,
            time: p.startTime || p.time,
            title: p.title,
          });
        }
      } else if (action.actionType === 'SEND_MEET_INVITE') {
        const targetProj =
          projects.find(
            (pr) =>
              pr.id === p.projectId ||
              pr.name.toLowerCase().includes((p.projectName || action.targetEntity || '').toLowerCase())
          ) || projects[0];

        if (targetProj) {
          const participants = p.participantIds || targetProj.teamMembers.map((tm) => tm.personId);
          addProjectMeeting({
            projectId: targetProj.id,
            title: p.title || `${targetProj.name} Team Meeting`,
            date: p.date || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            startTime: p.startTime || '18:00',
            durationMinutes: p.durationMinutes || 60,
            platform: p.platform || 'Google Meet',
            meetingUrl: p.meetingUrl || undefined,
            agenda: p.agenda || undefined,
            participantIds: participants,
            createdBy: userProfile.fullName,
            deliveryStatus: 'Sent',
            meetingStatus: 'Scheduled',
          });
        }
      }

      // Mark action as executed in state
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== msgId) return m;
          const updatedActions = [...(m.suggestedActions || [])];
          updatedActions[actionIdx] = { ...updatedActions[actionIdx], executed: true };
          return { ...m, suggestedActions: updatedActions };
        })
      );
    } catch (e: any) {
      console.error('Execution error:', e);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#F6F5F1] dark:bg-[#151916]">
      {/* Header */}
      <div className="pl-5 pr-14 py-4 border-b border-[#E6E5DF] dark:border-[#354139] bg-white dark:bg-[#222A25] shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#E6EEE7] text-[#244B3B] dark:bg-[#2A3A30] dark:text-[#A9D1B4] flex items-center justify-center font-bold">
            <Sparkles className="w-4 h-4 stroke-[1.8]" />
          </div>
          <div>
            <h1 className="font-serif text-base font-normal text-[#202723] dark:text-[#F1F2EC]">
              AI Network Assistant
            </h1>
            <p className="text-[11px] text-[#737B75] dark:text-[#A8B2A9]">
              {config.ai?'Requests may send network data to Gemini.':'Contact search · Gemini off'}
            </p>
          </div>
        </div>

        
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 max-w-4xl mx-auto w-full">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3.5 ${
              msg.sender === 'user' ? 'flex-row-reverse' : ''
            }`}
          >
            {/* Avatar */}
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ring-1 ring-[#E6E5DF] dark:ring-[#354139] ${
                msg.sender === 'user'
                  ? 'bg-[#244B3B] text-white dark:bg-[#A9D1B4] dark:text-[#151916]'
                  : 'bg-[#E6EEE7] text-[#244B3B] dark:bg-[#2A3A30] dark:text-[#A9D1B4]'
              }`}
            >
              {msg.sender === 'user' ? (
                userProfile.fullName.slice(0, 1)
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
            </div>

            {/* Bubble Content */}
            <div
              className={`max-w-2xl rounded-2xl p-4 md:p-5 text-xs space-y-3 leading-relaxed shadow-2xs ${
                msg.sender === 'user'
                  ? 'bg-[#244B3B] text-white dark:bg-[#222A25] dark:border dark:border-[#354139] dark:text-[#F1F2EC]'
                  : 'bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] text-[#202723] dark:text-[#F1F2EC]'
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.text}</div>

              {/* Referenced People Cards (if any returned) */}
              {msg.referencedPersonIds && msg.referencedPersonIds.length > 0 && (
                <div className="pt-2 border-t border-[#E6E5DF]/70 dark:border-[#354139]/70 space-y-1.5">
                  <div className="text-[10px] uppercase font-semibold text-[#737B75] dark:text-[#A8B2A9] tracking-wider">
                    Relevant People Found:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {Array.from(new Set(msg.referencedPersonIds)).map((pid, idx) => {
                      const person = people.find((p) => p.id === pid);
                      if (!person) return null;
                      return (
                        <div
                          key={`${msg.id}-${pid}-${idx}`}
                          onClick={() => {
                            setSelectedPersonId(person.id);
                            setActiveTab('people');
                          }}
                          className="p-3 rounded-xl bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] hover:border-[#527563] cursor-pointer transition-colors flex items-center justify-between"
                        >
                          <div className="min-w-0 pr-2">
                            <div className="font-serif text-sm font-normal text-[#202723] dark:text-[#F1F2EC] truncate">
                              {person.fullName}
                            </div>
                            <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9] truncate">
                              {person.profession} · {person.company}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-mono tabular-nums ${getScoreColor(
                              person.relationshipScore
                            )}`}
                          >
                            {person.relationshipScore}/10
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Preview Cards with Confirm / Execute */}
              {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                <div className="pt-2 border-t border-[#E6E5DF]/70 dark:border-[#354139]/70 space-y-2">
                  <div className="text-[10px] uppercase font-semibold text-[#244B3B] dark:text-[#A9D1B4] tracking-wider">
                    Proposed System Action:
                  </div>
                  {msg.suggestedActions.map((action, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-[#E6EEE7]/60 dark:bg-[#2A3A30]/50 border border-[#527563]/30 dark:border-[#6F987E]/40 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-[#202723] dark:text-[#F1F2EC]">
                            {action.description}
                          </div>
                          {action.targetEntity && (
                            <div className="text-[11px] text-[#527563] dark:text-[#A9D1B4] mt-0.5">
                              Target: {action.targetEntity}
                            </div>
                          )}
                        </div>

                        {action.executed ? (
                          <span className="flex items-center gap-1 text-[11px] text-[#244B3B] dark:text-[#A9D1B4] font-semibold shrink-0">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Executed</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => handleExecuteAction(msg.id, idx)}
                            className="px-3.5 py-1.5 bg-[#244B3B] hover:bg-[#1B3A2E] text-white rounded-lg font-semibold text-[11px] transition-colors shrink-0 shadow-2xs active:scale-95"
                          >
                            Confirm & Execute
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="text-[10px] text-[#737B75]/70 dark:text-[#A8B2A9]/70 text-right">{msg.timestamp}</div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#E6EEE7] text-[#244B3B] flex items-center justify-center text-xs">
              <Sparkles className="w-4 h-4 animate-spin" />
            </div>
            <div className="p-3.5 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl text-xs text-[#737B75] dark:text-[#A8B2A9] flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-[#244B3B] dark:bg-[#A9D1B4] animate-ping" />
              <span>Analyzing network graph & synthesizing actions...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompts */}
      <div className="px-4 py-2.5 border-t border-[#E6E5DF] dark:border-[#354139] bg-[#F6F5F1]/80 dark:bg-[#151916]/80 flex items-center gap-2 overflow-x-auto text-xs shrink-0 max-w-4xl mx-auto w-full no-scrollbar">
        <span className="text-[11px] text-[#737B75] dark:text-[#A8B2A9] font-medium shrink-0">Suggestions:</span>
        {(config.ai?['Who should I follow up with?', 'Who knows Python?', 'What are my open opportunities?']:['All contacts','Python','Architecture']).map((prompt, i) => (
          <button
            key={i}
            onClick={() => handleSend(prompt)}
            className="px-3 py-1 rounded-full bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] hover:bg-[#E6EEE7] dark:hover:bg-[#2A3A30] text-[#737B75] hover:text-[#244B3B] dark:text-[#A8B2A9] dark:hover:text-[#A9D1B4] text-[11px] whitespace-nowrap shrink-0 transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <div className="p-4 border-t border-[#E6E5DF] dark:border-[#354139] bg-white dark:bg-[#222A25] shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="max-w-4xl mx-auto flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder={config.ai?'Ask about your network':'Name, skill or company'}
            className="flex-1 py-2.5 px-4 bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] placeholder-[#737B75] dark:placeholder-[#A8B2A9] focus:outline-none focus:ring-1 focus:ring-[#527563]"
          />
          <button
            type="submit" aria-label="Send message"
            disabled={loading || !input.trim()}
            className="p-2.5 bg-[#244B3B] hover:bg-[#1B3A2E] text-white rounded-xl disabled:opacity-40 transition-colors shrink-0 shadow-2xs active:scale-95"
          >
            <Send className="w-4 h-4 stroke-[1.8]" />
          </button>
        </form>
      </div>

      {/* Birthday Wish Modal Triggered by Assistant */}
      {aiWishPerson && (
        <BirthdayWishModal
          person={aiWishPerson}
          isOpen={Boolean(aiWishPerson)}
          onClose={() => setAiWishPerson(null)}
        />
      )}

      {/* Arrange Meet Modal Triggered by Assistant */}
      {aiMeetProject && (
        <ArrangeMeetModal
          project={aiMeetProject}
          isOpen={Boolean(aiMeetProject)}
          onClose={() => setAiMeetProject(null)}
          initialDate={aiMeetPrefill.date}
          initialTime={aiMeetPrefill.time}
          initialTitle={aiMeetPrefill.title}
        />
      )}
    </div>
  );
};
