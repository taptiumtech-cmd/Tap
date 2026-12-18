import {QRCodeSVG} from 'qrcode.react';
import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { QrCode, X, ShieldCheck, Copy, Check } from 'lucide-react';

export const QrProfileModal: React.FC = () => {
  const { modalState, closeModal, userProfile } = useNetwork();
  const isOpen = modalState.type === 'QR_PROFILE';

  const [sharePhone, setSharePhone] = useState(false);
  const [shareEmail, setShareEmail] = useState(false);
  const [shareSkills, setShareSkills] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const publicData = {
    name: userProfile.fullName,
    role: userProfile.currentRole,
    company: userProfile.companies[0] || '',
    profession: userProfile.profession,
    email: shareEmail ? userProfile.email : undefined,
    phone: sharePhone ? userProfile.phone : undefined,
    skills: shareSkills ? userProfile.skills.slice(0, 5) : undefined,
    website: userProfile.website,
    linkedin: userProfile.linkedin,
    twitter: userProfile.twitter,
  };

  const field=(v?:string)=>String(v||'').replace(/[\r\n]/g,' ').replace(/([\\;,])/g,'\\$1').slice(0,80);
  const shareText=['BEGIN:VCARD','VERSION:3.0','FN:'+field(publicData.name),'N:'+field(publicData.name)+';;;;',
    publicData.company&&'ORG:'+field(publicData.company), 'TITLE:'+field(publicData.role||publicData.profession),
    publicData.email&&'EMAIL:'+field(publicData.email),publicData.phone&&'TEL:'+field(publicData.phone),
    publicData.skills?.length?'NOTE:'+field(publicData.skills.join(', ')):'','END:VCARD'].filter(Boolean).join('\r\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md max-h-[92dvh] bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6E5DF] dark:border-[#2A352E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-[#244B3B] dark:text-[#A9D1B4]" />
            <h2 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC]">
              Instant Profile Exchange
            </h2>
          </div>
          <button onClick={closeModal} className="text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-6 space-y-5 text-xs text-center">
          {/* Privacy statement */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#244B3B] dark:text-[#A9D1B4] bg-[#E6EEE7] dark:bg-[#222A25] py-1.5 px-3 rounded-lg border border-[#244B3B]/30">
            <ShieldCheck className="w-4 h-4 text-[#244B3B] dark:text-[#A9D1B4]" />
            <span>Private CRM notes & relationship scores are strictly protected</span>
          </div>

          <QRCodeSVG className="mx-auto" value={shareText} size={212} marginSize={4}/>
          <div>
            <h3 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC]">
              {userProfile.fullName}
            </h3>
            <p className="text-[#737B75] dark:text-[#9DA6A0]">{userProfile.profession} · {userProfile.currentRole}</p>
          </div>

          {/* Privacy field toggles */}
          <div className="text-left space-y-2 pt-2 border-t border-[#E6E5DF] dark:border-[#2A352E]">
            <span className="text-[10px] uppercase font-bold text-[#737B75] dark:text-[#9DA6A0] tracking-wider">
              Shareable Fields:
            </span>
            <div className="flex items-center justify-between">
              <span className="text-[#202723] dark:text-[#F1F2EC]">Include Email ({userProfile.email})</span>
              <input
                type="checkbox"
                checked={shareEmail}
                onChange={(e) => setShareEmail(e.target.checked)}
                className="accent-[#244B3B] cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#202723] dark:text-[#F1F2EC]">Include Phone ({userProfile.phone})</span>
              <input
                type="checkbox"
                checked={sharePhone}
                onChange={(e) => setSharePhone(e.target.checked)}
                className="accent-[#244B3B] cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#202723] dark:text-[#F1F2EC]">Include Top Skills</span>
              <input
                type="checkbox"
                checked={shareSkills}
                onChange={(e) => setShareSkills(e.target.checked)}
                className="accent-[#244B3B] cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#F6F5F1] dark:bg-[#151916] border-t border-[#E6E5DF] dark:border-[#2A352E] flex items-center justify-between">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 text-xs text-[#202723] dark:text-[#F1F2EC] hover:text-[#244B3B] dark:hover:text-[#A9D1B4] cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#244B3B] dark:text-[#A9D1B4]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied Card Data' : 'Copy Public Card'}</span>
          </button>
          <button
            onClick={closeModal}
            className="px-4 py-1.5 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
