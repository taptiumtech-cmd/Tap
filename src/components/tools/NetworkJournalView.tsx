import {headers,config} from '../../services/cloud';
import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { JournalEntry } from '../../types';
import {
  BookOpen,
  Sparkles,
  Plus,
  Calendar,
  CheckCircle,
  Tag,
  ArrowRight,
  Clock,
} from 'lucide-react';

export const NetworkJournalView: React.FC = () => {
  const {
    journalEntries,
    people,
    addJournalEntry,
    addInteraction,
    addFollowUp,
  } = useNetwork();

  const [entryContent, setEntryContent] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<any | null>(null);
  const [appliedNotice, setAppliedNotice] = useState(false);

  const handleStructureWithAI = async () => {
    if (!entryContent.trim() || extracting) return;
    setExtracting(true);
    setExtractedData(null);

    try {
      const res = await fetch('/api/gemini/journal-extract', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          journalText: entryContent,
          existingPeople: people,
        }),
      });

      if (!res.ok) throw new Error('Structuring request failed');
      const data = await res.json();
      setExtractedData(data);
    } catch (e: any) {
      console.error('AI Journal Structuring error:', e);
      alert('Could not structure journal entry: ' + e.message);
    } finally {
      setExtracting(false);
    }
  };

  const handleSaveAndApply = () => {
    if (!entryContent.trim()) return;

    // 1. Save Journal Entry
    const peopleNames = extractedData?.peopleMentioned || [];
    const tags = extractedData?.tags || ['Reflection'];
    addJournalEntry({
      date: new Date().toISOString().split('T')[0],
      content: entryContent,
      peopleMentioned: peopleNames,
      tags,
    });

    // 2. If AI extracted interactions, record them
    if (extractedData?.extractedInteractions) {
      for (const item of extractedData.extractedInteractions) {
        const matchedPerson = people.find(
          (p) => p.fullName.toLowerCase() === (item.personName || '').toLowerCase()
        );
        if (matchedPerson) {
          addInteraction({
            personId: matchedPerson.id,
            date: new Date().toISOString().split('T')[0],
            type: item.type || 'Meeting',
            summary: item.summary,
            notes: item.notes,
            outcome: item.outcome,
          });
        }
      }
    }

    // 3. If AI extracted follow-ups, record them
    if (extractedData?.extractedFollowUps) {
      for (const fu of extractedData.extractedFollowUps) {
        const matchedPerson = people.find(
          (p) => p.fullName.toLowerCase() === (fu.personName || '').toLowerCase()
        );
        if (matchedPerson) {
          const due = new Date();
          due.setDate(due.getDate() + (fu.suggestedDueDays || 7));
          addFollowUp({
            personId: matchedPerson.id,
            reason: fu.reason,
            dueDate: due.toISOString().split('T')[0],
            notes: fu.notes,
            isCompleted: false,
          });
        }
      }
    }

    setEntryContent('');
    setExtractedData(null);
    setAppliedNotice(true);
    setTimeout(() => setAppliedNotice(false), 3000);
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
          Reflections & Memory
        </span>
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC] mt-0.5">
          Private Network Journal
        </h1>
        <p className="text-xs text-[#737B75] dark:text-[#9DA6A0] mt-1">
          Capture daily reflections, meeting notes, ideas, and let AI structure them into records
        </p>
      </div>

      {appliedNotice && (
        <div className="p-3 bg-[#E6EEE7] text-[#244B3B] dark:bg-[#222A25] dark:text-[#A9D1B4] rounded-xl text-xs flex items-center gap-2 border border-[#244B3B]/30">
          <CheckCircle className="w-4 h-4" />
          <span>Journal entry and structured touchpoints saved to your database.</span>
        </div>
      )}

      {/* Editor Box */}
      <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#737B75] dark:text-[#9DA6A0]">
            Today's Network Reflection ({new Date().toISOString().split('T')[0]})
          </span>
          <button
            type="button"
            onClick={handleStructureWithAI}
            disabled={extracting || !entryContent.trim()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E6EEE7]" />
            <span>{extracting ? 'Structuring...' : 'Structure with AI'}</span>
          </button>
        </div>

        <textarea
          rows={5}
          value={entryContent}
          onChange={(e) => setEntryContent(e.target.value)}
          placeholder="E.g. Met with Rahul Sharma in Baner to review the Constrag CAD parser. He mentioned Canary Wharf test files are needed soon. I should follow up with Marcus Vance on Thursday. Also spoke briefly with Priya Patel about solar LoRa telemetry in Baramati..."
          className="w-full p-4 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] placeholder-[#737B75] focus:outline-none focus:border-[#244B3B] focus:ring-1 focus:ring-[#244B3B] leading-relaxed resize-none"
        />

        {/* AI Structuring Preview Drawer */}
        {extractedData && (
          <div className="p-4 rounded-xl bg-[#E6EEE7]/50 dark:bg-[#222A25] border border-[#244B3B]/20 dark:border-[#354139] space-y-3 text-xs animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#244B3B] dark:text-[#A9D1B4] uppercase tracking-wider text-[10px]">
                Extracted Intelligence Preview
              </span>
              <button
                onClick={handleSaveAndApply}
                className="px-3 py-1 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-md font-semibold text-xs shadow-xs cursor-pointer"
              >
                Confirm & Create All Records
              </button>
            </div>

            {extractedData.summary && (
              <p className="text-[#202723] dark:text-[#F1F2EC] italic font-serif text-sm">
                "{extractedData.summary}"
              </p>
            )}

            {extractedData.peopleMentioned?.length > 0 && (
              <div>
                <span className="font-semibold text-[#737B75] dark:text-[#9DA6A0] block mb-1">
                  People Detected:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {extractedData.peopleMentioned.map((name: string, i: number) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#354139] font-medium text-[#202723] dark:text-[#F1F2EC]">
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {extractedData.extractedInteractions?.length > 0 && (
              <div>
                <span className="font-semibold text-[#737B75] dark:text-[#9DA6A0] block mb-1">
                  Interactions to Log:
                </span>
                <ul className="list-disc pl-4 space-y-0.5 text-[#202723] dark:text-[#F1F2EC]">
                  {extractedData.extractedInteractions.map((int: any, idx: number) => (
                    <li key={idx}>
                      <span className="font-medium">{int.personName}</span>: {int.summary} ({int.type})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {extractedData.extractedFollowUps?.length > 0 && (
              <div>
                <span className="font-semibold text-[#737B75] dark:text-[#9DA6A0] block mb-1">
                  Follow-ups to Schedule:
                </span>
                <ul className="list-disc pl-4 space-y-0.5 text-[#202723] dark:text-[#F1F2EC]">
                  {extractedData.extractedFollowUps.map((fu: any, idx: number) => (
                    <li key={idx}>
                      <span className="font-medium">{fu.personName}</span>: {fu.reason} (in {fu.suggestedDueDays || 7} days)
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleSaveAndApply}
            disabled={!entryContent.trim()}
            className="px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white text-xs font-semibold rounded-lg disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
          >
            Save Journal Entry
          </button>
        </div>
      </div>

      {/* Existing Journal Entries List */}
      <div className="space-y-4">
        <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
          Previous Entries ({journalEntries.length})
        </h2>

        {journalEntries.map((j) => (
          <div
            key={j.id}
            className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-3 hover:border-[#244B3B]/30 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-[#737B75] dark:text-[#9DA6A0] tabular-nums">
                {j.date}
              </span>
              <div className="flex flex-wrap gap-1">
                {j.tags?.map((t, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-[#F1EBDD] dark:bg-[#2A352E] text-[#202723] dark:text-[#E6EEE7] font-medium"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>

            <p className="text-xs text-[#202723] dark:text-[#F1F2EC] leading-relaxed whitespace-pre-wrap">
              {j.content}
            </p>

            {j.peopleMentioned && j.peopleMentioned.length > 0 && (
              <div className="pt-2 text-[11px] text-[#737B75] dark:text-[#9DA6A0] border-t border-[#E6E5DF] dark:border-[#2A352E]">
                Mentioned: <span className="font-medium text-[#202723] dark:text-[#F1F2EC]">{j.peopleMentioned.join(', ')}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
