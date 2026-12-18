import {headers,config} from '../../services/cloud';
import React, { useState, useEffect } from 'react';
import { Person } from '../../types';
import { useNetwork } from '../../context/NetworkContext';
import {
  X,
  Sparkles,
  Send,
  MessageSquare,
  Phone,
  Copy,
  Check,
  RefreshCw,
  Sliders,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface BirthdayWishModalProps {
  person: Person;
  isOpen: boolean;
  onClose: () => void;
}

type ToneOption = 'warm' | 'short' | 'professional' | 'casual';

export const BirthdayWishModal: React.FC<BirthdayWishModalProps> = ({
  person,
  isOpen,
  onClose,
}) => {
  const { addInteraction, userProfile } = useNetwork();

  const [message, setMessage] = useState('');
  const [tone, setTone] = useState<ToneOption>('warm');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmStep, setConfirmStep] = useState<null | 'whatsapp' | 'sms' | 'inapp'>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Generate fallback contextual draft when Gemini API isn't called or is loading
  const generateLocalDraft = (selectedTone: ToneOption): string => {
    const firstName = person.nickname || person.fullName.split(' ')[0];
    const roleOrCompany = person.company ? ` at ${person.company}` : '';
    const interest =
      person.whatTheyCareAbout?.interests?.[0] ||
      person.whatTheyreBuilding?.startups?.[0] ||
      person.industry ||
      '';

    if (selectedTone === 'short') {
      return `Happy birthday, ${firstName}! Wishing you a wonderful year ahead and continued success with everything you're building!`;
    }

    if (selectedTone === 'casual') {
      return `Hey ${firstName}! Hope you're having an awesome birthday today! Wishing you the best year yet—let's grab coffee and catch up soon!`;
    }

    if (selectedTone === 'professional') {
      return `Dear ${firstName}, wishing you a very happy birthday. It is a pleasure collaborating with you${roleOrCompany}. Wishing you continued success, good health, and impactful milestones in the year ahead.`;
    }

    // Default 'warm'
    if (interest) {
      return `Happy birthday, ${firstName}! Hope you have an amazing celebration today. Wishing you plenty of breakthrough success with ${interest} and all your ventures this year. Warmest regards!`;
    }

    return `Happy birthday, ${firstName}! Hope you have an amazing year ahead. Wishing you plenty of success, happiness, and momentum with everything you're building!`;
  };

  // Draft with AI via server endpoint, falling back locally
  const draftWithAI = async (selectedTone: ToneOption) => {
    setIsGenerating(true);
    setActionNotice(null);
    try {
      const res = await fetch('/api/gemini/draft-birthday-wish', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          person: {
            fullName: person.fullName,
            nickname: person.nickname,
            profession: person.profession,
            company: person.company,
            industry: person.industry,
            relationshipScore: person.relationshipScore,
            relationshipTypes: person.relationshipTypes,
            interests: person.whatTheyCareAbout?.interests,
            building: person.whatTheyreBuilding?.currentProjects,
            lastSummary: person.lastInteractionSummary,
          },
          userName: userProfile.fullName,
          tone: selectedTone,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.draft) {
          setMessage(data.draft);
          return;
        }
      }
      // Fallback
      setMessage(generateLocalDraft(selectedTone));
    } catch {
      setMessage(generateLocalDraft(selectedTone));
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setConfirmStep(null);
      setActionNotice(null);
      draftWithAI(tone);
    }
  }, [isOpen, person.id]);

  if (!isOpen) return null;

  const handleToneChange = (newTone: ToneOption) => {
    setTone(newTone);
    draftWithAI(newTone);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const cleanPhone = (person.whatsapp || person.phone || '').replace(/[^0-9+]/g, '');

  const handleSendWhatsApp = () => {
    if (!cleanPhone) {
      setActionNotice('No phone number or WhatsApp available for this contact.');
      return;
    }
    const cleanDigits = cleanPhone.replace(/[^0-9]/g, '');
    const url = `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');

    // Record interaction in system
    addInteraction({
      personId: person.id,
      date: new Date().toISOString().split('T')[0],
      type: 'WhatsApp',
      summary: `Sent birthday wish via WhatsApp to ${person.fullName}.`,
      notes: message,
    });

    setActionNotice('WhatsApp launched. Interaction recorded.');
    setConfirmStep(null);
  };

  const handleSendSMS = () => {
    if (!cleanPhone) {
      setActionNotice('No phone number available for this contact.');
      return;
    }
    const url = `sms:${cleanPhone}?body=${encodeURIComponent(message)}`;
    window.location.href = url;

    // Record interaction in system
    addInteraction({
      personId: person.id,
      date: new Date().toISOString().split('T')[0],
      type: 'Phone call',
      summary: `Sent birthday message via SMS to ${person.fullName}.`,
      notes: message,
    });

    setActionNotice('Text/SMS application opened. Interaction recorded.');
    setConfirmStep(null);
  };

  const handleRecordInApp = () => {
    addInteraction({
      personId: person.id,
      date: new Date().toISOString().split('T')[0],
      type: 'Other',
      summary: `Wished ${person.fullName} for their birthday.`,
      notes: message,
    });
    setActionNotice('Birthday interaction logged successfully.');
    setConfirmStep(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#E6E5DF] dark:border-[#2A352E] flex items-center justify-between">
          <div className="flex items-center gap-3">
            {person.photo ? (
              <img
                src={person.photo}
                alt={person.fullName}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-[#244B3B]/20"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#E6EEE7] dark:bg-[#222A25] text-[#244B3B] dark:text-[#A9D1B4] font-bold flex items-center justify-center text-sm">
                {person.fullName
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)}
              </div>
            )}
            <div>
              <h2 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC] flex items-center gap-1.5">
                <span>Wish {person.fullName}</span>
                <span className="text-xs text-amber-500">🎂</span>
              </h2>
              <p className="text-xs text-[#737B75] dark:text-[#9DA6A0]">
                AI contextual composer · Stored relationship facts only
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Tone Selector & Regenerate */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] p-1 rounded-xl text-xs">
              <button
                type="button"
                onClick={() => handleToneChange('warm')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  tone === 'warm'
                    ? 'bg-[#244B3B] text-white shadow-xs'
                    : 'text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
                }`}
              >
                Warmer
              </button>
              <button
                type="button"
                onClick={() => handleToneChange('casual')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  tone === 'casual'
                    ? 'bg-[#244B3B] text-white shadow-xs'
                    : 'text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
                }`}
              >
                Casual
              </button>
              <button
                type="button"
                onClick={() => handleToneChange('professional')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  tone === 'professional'
                    ? 'bg-[#244B3B] text-white shadow-xs'
                    : 'text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
                }`}
              >
                Professional
              </button>
              <button
                type="button"
                onClick={() => handleToneChange('short')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  tone === 'short'
                    ? 'bg-[#244B3B] text-white shadow-xs'
                    : 'text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
                }`}
              >
                Shorter
              </button>
            </div>

            <button
              type="button"
              onClick={() => draftWithAI(tone)}
              disabled={isGenerating}
              className="text-xs font-semibold text-[#244B3B] dark:text-[#A9D1B4] hover:underline flex items-center gap-1 p-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
          </div>

          {/* Message Textarea */}
          <div className="relative">
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Edit your birthday message here..."
              className="w-full p-3.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs sm:text-sm text-[#202723] dark:text-[#F1F2EC] placeholder-[#737B75] focus:outline-none focus:border-[#244B3B] focus:ring-1 focus:ring-[#244B3B] leading-relaxed"
            />
            {isGenerating && (
              <div className="absolute inset-0 bg-white/70 dark:bg-[#1D231F]/70 backdrop-blur-xs flex items-center justify-center rounded-xl">
                <div className="flex items-center gap-2 text-xs font-medium text-[#244B3B] dark:text-[#A9D1B4]">
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>Drafting tailored birthday wish...</span>
                </div>
              </div>
            )}
          </div>

          {/* Stored Context Tagline */}
          <div className="text-[11px] text-[#737B75] flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-[#244B3B] dark:text-[#A9D1B4] shrink-0" />
            <span>
              Drafted using {person.fullName}'s stored role ({person.profession}), company ({person.company}), and active interests.
            </span>
          </div>

          {actionNotice && (
            <div className="p-3 bg-[#E6EEE7] dark:bg-[#222A25] border border-[#244B3B]/30 text-[#244B3B] dark:text-[#A9D1B4] rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#244B3B] dark:text-[#A9D1B4]" />
              <span>{actionNotice}</span>
            </div>
          )}

          {/* Explicit Confirmation Step */}
          {confirmStep && (
            <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/20 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>Explicit Confirmation Required</span>
              </div>
              <p className="text-xs text-neutral-700 dark:text-neutral-300">
                {confirmStep === 'whatsapp' &&
                  `Ready to open WhatsApp to message ${person.fullName} (${cleanPhone || 'phone on file'}). You will review and tap Send in WhatsApp.`}
                {confirmStep === 'sms' &&
                  `Ready to open your device SMS/Text app to message ${person.fullName} (${cleanPhone}). You will review and tap Send.`}
                {confirmStep === 'inapp' &&
                  `Log this birthday wish as a completed relationship interaction in ${person.fullName}'s timeline?`}
              </p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmStep(null)}
                  className="px-3 py-1.5 text-xs text-[#737B75] hover:text-[#202723] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmStep === 'whatsapp') handleSendWhatsApp();
                    if (confirmStep === 'sms') handleSendSMS();
                    if (confirmStep === 'inapp') handleRecordInApp();
                  }}
                  className="px-3.5 py-1.5 bg-[#244B3B] hover:bg-[#1B382C] text-white text-xs font-semibold rounded-lg transition-colors shadow-xs cursor-pointer"
                >
                  Confirm & Proceed
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 bg-[#F6F5F1] dark:bg-[#151916] border-t border-[#E6E5DF] dark:border-[#2A352E] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 border border-[#E6E5DF] dark:border-[#354139] text-[#202723] dark:text-[#F1F2EC] hover:bg-white dark:hover:bg-[#222A25] rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#244B3B] dark:text-[#A9D1B4]" /> : <Copy className="w-3.5 h-3.5 text-[#737B75]" />}
            <span>{copied ? 'Copied!' : 'Copy Text'}</span>
          </button>

          <div className="flex items-center gap-2">
            {/* WhatsApp option if phone/whatsapp available */}
            {cleanPhone && (
              <button
                type="button"
                onClick={() => setConfirmStep('whatsapp')}
                className="px-3.5 py-1.5 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>
            )}

            {/* SMS / Text option */}
            {cleanPhone && (
              <button
                type="button"
                onClick={() => setConfirmStep('sms')}
                className="px-3 py-1.5 bg-[#527563] hover:bg-[#3D5749] text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Text / SMS</span>
              </button>
            )}

            {/* In-App Log option */}
            <button
              type="button"
              onClick={() => setConfirmStep('inapp')}
              className="px-3.5 py-1.5 bg-[#202723] dark:bg-white text-white dark:text-[#202723] rounded-lg text-xs font-semibold hover:bg-black dark:hover:bg-[#F6F5F1] transition-colors shadow-xs cursor-pointer"
            >
              Log Wish
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
