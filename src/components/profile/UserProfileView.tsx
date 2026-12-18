import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { UserProfile } from '../../types';
import {
  User,
  QrCode,
  Save,
  CheckCircle,
  Plus,
  X,
  Mail,
  Phone,
  Globe,
  MapPin,
  Sparkles,
} from 'lucide-react';

export const UserProfileView: React.FC = () => {
  const { userProfile, updateUserProfile, openModal } = useNetwork();
  const [form, setForm] = useState<UserProfile>(userProfile);
  const [savedNotice, setSavedNotice] = useState(false);

  const [newSkill, setNewSkill] = useState('');
  const [newOffer, setNewOffer] = useState('');
  const [newNeed, setNewNeed] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleAddSkill = () => {
    if (!newSkill.trim()) return;
    setForm((prev) => ({
      ...prev,
      skills: [...prev.skills, newSkill.trim()],
    }));
    setNewSkill('');
  };

  const handleRemoveSkill = (skill: string) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const handleAddOffer = () => {
    if (!newOffer.trim()) return;
    setForm((prev) => ({
      ...prev,
      whatICanDo: {
        ...prev.whatICanDo,
        thingsICanProvide: [...prev.whatICanDo.thingsICanProvide, newOffer.trim()],
      },
    }));
    setNewOffer('');
  };

  const handleRemoveOffer = (offer: string) => {
    setForm((prev) => ({
      ...prev,
      whatICanDo: {
        ...prev.whatICanDo,
        thingsICanProvide: prev.whatICanDo.thingsICanProvide.filter((o) => o !== offer),
      },
    }));
  };

  const handleAddNeed = () => {
    if (!newNeed.trim()) return;
    setForm((prev) => ({
      ...prev,
      whatImLookingFor: {
        ...prev.whatImLookingFor,
        opportunities: [...prev.whatImLookingFor.opportunities, newNeed.trim()],
      },
    }));
    setNewNeed('');
  };

  const handleRemoveNeed = (need: string) => {
    setForm((prev) => ({
      ...prev,
      whatImLookingFor: {
        ...prev.whatImLookingFor,
        opportunities: prev.whatImLookingFor.opportunities.filter((n) => n !== need),
      },
    }));
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
            Identity & Orbit
          </span>
          <h1 className="font-serif text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC] mt-0.5">
            Personal Profile ("Me")
          </h1>
          <p className="text-xs text-[#737B75] dark:text-[#9DA6A0] mt-1">
            Who you are, what you offer to your network, and what you are seeking
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openModal('QR_PROFILE')}
            className="flex items-center gap-1.5 px-3 py-2 border border-[#E6E5DF] dark:border-[#2A352E] text-[#202723] dark:text-[#F1F2EC] text-xs font-semibold rounded-lg hover:bg-[#F6F5F1] dark:hover:bg-[#222A25] transition-colors cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[#244B3B] dark:text-[#A9D1B4]" />
            <span>QR Profile Card</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white text-xs font-semibold rounded-lg transition-colors shadow-xs cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile</span>
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="p-3 bg-[#E6EEE7] text-[#244B3B] dark:bg-[#222A25] dark:text-[#A9D1B4] rounded-xl text-xs flex items-center gap-2 border border-[#244B3B]/30">
          <CheckCircle className="w-4 h-4" />
          <span>Profile changes saved successfully.</span>
        </div>
      )}

      {/* Main Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Identity & Basic Details */}
        <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
            Identity & Contact
          </h2>

          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-[#F0EFEA] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#2A352E] shrink-0">
              <img src={form.photo} alt={form.fullName} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <label className="block text-[11px] font-medium text-[#737B75] dark:text-[#9DA6A0] mb-1">
                Profile photo (PNG or JPEG, up to 500 KB)
              </label>
              <input
                type="file" accept="image/png,image/jpeg"
                onChange={(e) => {
                  const file=e.target.files?.[0];if(!file)return;
                  if(!['image/jpeg','image/png'].includes(file.type)||file.size>500000){alert('Select a PNG or JPEG under 500 KB.');return}
                  const reader=new FileReader();
                  reader.onload=()=>setForm(prev=>({...prev,photo:String(reader.result)}));
                  reader.readAsDataURL(file);
                }}
                className="w-full px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-[#737B75] dark:text-[#9DA6A0] mb-1">Full Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
              />
            </div>
            <div>
              <label className="block font-medium text-[#737B75] dark:text-[#9DA6A0] mb-1">Current Role / Title</label>
              <input
                type="text"
                value={form.currentRole}
                onChange={(e) => setForm({ ...form, currentRole: e.target.value })}
                className="w-full px-3 py-2 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
              />
            </div>
            <div>
              <label className="block font-medium text-[#737B75] dark:text-[#9DA6A0] mb-1">Profession</label>
              <input
                type="text"
                value={form.profession}
                onChange={(e) => setForm({ ...form, profession: e.target.value })}
                className="w-full px-3 py-2 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
              />
            </div>
            <div>
              <label className="block font-medium text-[#737B75] dark:text-[#9DA6A0] mb-1">Location / Cities</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
              />
            </div>
            <div>
              <label className="block font-medium text-[#737B75] dark:text-[#9DA6A0] mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
              />
            </div>
            <div>
              <label className="block font-medium text-[#737B75] dark:text-[#9DA6A0] mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
              />
            </div>
          </div>
        </div>

        {/* Skills Tag Manager */}
        <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
            Skills & Core Capabilities (Unlimited)
          </h2>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="Type a skill and hit Enter or click Add (e.g. System Architecture, Python)..."
              className="flex-1 px-3 py-2 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              + Add
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {form.skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F1EBDD] dark:bg-[#2A352E] text-[#202723] dark:text-[#E6EEE7] text-xs font-mono"
              >
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  className="text-[#737B75] hover:text-red-500 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Value Exchange Setup: What I Can Do vs What I'm Looking For */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* What I can do */}
          <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#244B3B] dark:text-[#A9D1B4]">
              What I Can Do (Provide to Network)
            </h2>
            <p className="text-xs text-[#737B75] dark:text-[#9DA6A0]">
              Knowledge, resources, introductions, equipment, problems you can solve.
            </p>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newOffer}
                onChange={(e) => setNewOffer(e.target.value)}
                placeholder="Add something you can provide..."
                className="flex-1 px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
              />
              <button
                type="button"
                onClick={handleAddOffer}
                className="px-3 py-1.5 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
              >
                Add
              </button>
            </div>

            <ul className="space-y-1 text-xs text-[#202723] dark:text-[#F1F2EC]">
              {form.whatICanDo.thingsICanProvide.map((item, idx) => (
                <li key={idx} className="flex items-center justify-between p-2 rounded-lg bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF]/60 dark:border-[#354139]/60">
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveOffer(item)}
                    className="text-[#737B75] hover:text-red-500 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* What I'm looking for */}
          <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#527563] dark:text-[#E6EEE7]">
              What I'm Looking For (Network Requests)
            </h2>
            <p className="text-xs text-[#737B75] dark:text-[#9DA6A0]">
              Collaborators, partners, investors, mentors, projects, specific skills.
            </p>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newNeed}
                onChange={(e) => setNewNeed(e.target.value)}
                placeholder="Add people / skills / opportunities needed..."
                className="flex-1 px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
              />
              <button
                type="button"
                onClick={handleAddNeed}
                className="px-3 py-1.5 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
              >
                Add
              </button>
            </div>

            <ul className="space-y-1 text-xs text-[#202723] dark:text-[#F1F2EC]">
              {form.whatImLookingFor.opportunities.map((item, idx) => (
                <li key={idx} className="flex items-center justify-between p-2 rounded-lg bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF]/60 dark:border-[#354139]/60">
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveNeed(item)}
                    className="text-[#737B75] hover:text-red-500 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </form>
    </div>
  );
};
