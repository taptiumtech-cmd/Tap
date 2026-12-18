import {headers,config} from '../../services/cloud';
import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { CreditCard, Upload, Sparkles, X, CheckCircle, AlertTriangle } from 'lucide-react';

export const CardScannerModal: React.FC = () => {
  const { modalState, closeModal, addPerson, findDuplicatePerson, setSelectedPersonId, setActiveTab } = useNetwork();
  const isOpen = modalState.type === 'SCAN_CARD';

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [extracted, setExtracted] = useState<any | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<any | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setImagePreview(base64);
      processImage(base64, file.type);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async (base64: string, mimeType: string) => {
    setLoading(true);
    setExtracted(null);
    setDuplicateWarning(null);

    try {
      const res = await fetch('/api/gemini/scan-card', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: mimeType || 'image/jpeg',
        }),
      });

      if (!res.ok) throw new Error('Card scanning failed');
      const data = await res.json();
      setExtracted(data);

      // Check duplicates
      const dup = findDuplicatePerson({
        name: data.fullName,
        email: data.email,
        phone: data.phone,
      });
      if (dup) {
        setDuplicateWarning(dup);
      }
    } catch (err: any) {
      console.error('Scan error:', err);
      alert('Scanning failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSave = () => {
    if (!extracted || !extracted.fullName) return;

    const newPerson = addPerson({
      fullName: extracted.fullName,
      profession: extracted.jobTitle || 'Professional',
      company: extracted.company || 'Company',
      industry: extracted.industry || 'Technology',
      relationshipScore: 5,
      collaborationPotential: 5,
      relationshipTypes: ['Professional'],
      relationshipStatus: 'Active',
      cadence: 'Monthly',
      email: extracted.email || '',
      phone: extracted.phone || '',
      location: extracted.location || extracted.city || '',
      city: extracted.city || '',
      country: extracted.country || '',
      website: extracted.website || '',
      linkedin: extracted.linkedin || '',
      twitter: extracted.twitter || '',
      tags: ['Business Card Scan'],
      categories: [extracted.industry || 'Technology'],
      projectIds: [],
      organizationIds: [],
      knownPersonIds: [],
      skills: extracted.skills || [],
      languages: ['English'],
      whoTheyAre: {
        background: extracted.notes || 'Scanned from business card.',
        communities: [],
      },
      whatTheyCareAbout: { interests: [], hobbies: [], ambitions: '', causes: [], frequentTopics: [] },
      whatTheyreGoodAt: { skillsSummary: '', uniqueCapabilities: [], problemsTheyCanSolve: [], resources: [] },
      whatTheyreBuilding: { currentProjects: [], startups: [], goals: [] },
      howICanHelpThem: { introductionsICanMake: [], resourcesICanProvide: [], skillsICanProvide: [], notes: '' },
      howTheyCanHelpMe: { skillsTheyCanProvide: [], connectionsTheyCanMake: [], resourcesTheyCanProvide: [], notes: '' },
    });

    closeModal();
    setSelectedPersonId(newPerson.id);
    setActiveTab('people');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6E5DF] dark:border-[#2A352E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#244B3B] dark:text-[#A9D1B4]" />
            <h2 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC]">
              AI Business Card Scanner
            </h2>
          </div>
          <button onClick={closeModal} className="text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Upload Area */}
          <div className="border-2 border-dashed border-[#E6E5DF] dark:border-[#354139] bg-[#F6F5F1] dark:bg-[#222A25] rounded-xl p-6 text-center hover:border-[#244B3B] transition-colors cursor-pointer relative">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <Upload className="w-8 h-8 mx-auto text-[#737B75] mb-2" />
            <p className="font-semibold text-[#202723] dark:text-[#F1F2EC]">
              Upload Business Card or Identity Card
            </p>
            <p className="text-[11px] text-[#737B75] mt-1">PNG, JPG, or WEBP up to 10MB</p>
          </div>

          {loading && (
            <div className="p-6 text-center space-y-2">
              <Sparkles className="w-6 h-6 text-[#244B3B] dark:text-[#A9D1B4] animate-spin mx-auto" />
              <div className="font-medium text-[#202723] dark:text-[#F1F2EC]">
                Gemini Multimodal is parsing text, handles, and layout...
              </div>
            </div>
          )}

          {/* Duplicate warning if detected */}
          {duplicateWarning && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold">
                <AlertTriangle className="w-4 h-4" />
                <span>Possible Duplicate Detected</span>
              </div>
              <p className="text-[#202723] dark:text-[#F1F2EC]">
                You already have <span className="font-bold">{duplicateWarning.fullName}</span> ({duplicateWarning.company}) in your network.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeModal();
                  setSelectedPersonId(duplicateWarning.id);
                  setActiveTab('people');
                }}
                className="text-xs text-amber-900 dark:text-amber-200 font-bold underline cursor-pointer"
              >
                View Existing Profile →
              </button>
            </div>
          )}

          {/* Extracted Details Confirmation Form */}
          {extracted && (
            <div className="space-y-4 pt-2 border-t border-[#E6E5DF] dark:border-[#2A352E]">
              <div className="font-bold text-[#244B3B] dark:text-[#A9D1B4] uppercase tracking-wider text-[10px]">
                Confirm Extracted Contact Details
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#737B75] dark:text-[#9DA6A0] mb-1">Full Name</label>
                  <input
                    type="text"
                    value={extracted.fullName || ''}
                    onChange={(e) => setExtracted({ ...extracted, fullName: e.target.value })}
                    className="w-full px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
                  />
                </div>
                <div>
                  <label className="block text-[#737B75] dark:text-[#9DA6A0] mb-1">Job Title</label>
                  <input
                    type="text"
                    value={extracted.jobTitle || ''}
                    onChange={(e) => setExtracted({ ...extracted, jobTitle: e.target.value })}
                    className="w-full px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
                  />
                </div>
                <div>
                  <label className="block text-[#737B75] dark:text-[#9DA6A0] mb-1">Company</label>
                  <input
                    type="text"
                    value={extracted.company || ''}
                    onChange={(e) => setExtracted({ ...extracted, company: e.target.value })}
                    className="w-full px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
                  />
                </div>
                <div>
                  <label className="block text-[#737B75] dark:text-[#9DA6A0] mb-1">Industry</label>
                  <input
                    type="text"
                    value={extracted.industry || 'Technology'}
                    onChange={(e) => setExtracted({ ...extracted, industry: e.target.value })}
                    className="w-full px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
                  />
                </div>
                <div>
                  <label className="block text-[#737B75] dark:text-[#9DA6A0] mb-1">Email</label>
                  <input
                    type="email"
                    value={extracted.email || ''}
                    onChange={(e) => setExtracted({ ...extracted, email: e.target.value })}
                    className="w-full px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
                  />
                </div>
                <div>
                  <label className="block text-[#737B75] dark:text-[#9DA6A0] mb-1">Phone</label>
                  <input
                    type="text"
                    value={extracted.phone || ''}
                    onChange={(e) => setExtracted({ ...extracted, phone: e.target.value })}
                    className="w-full px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
                  />
                </div>
                <div>
                  <label className="block text-[#737B75] dark:text-[#9DA6A0] mb-1">Website</label>
                  <input
                    type="text"
                    value={extracted.website || ''}
                    onChange={(e) => setExtracted({ ...extracted, website: e.target.value })}
                    className="w-full px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
                  />
                </div>
                <div>
                  <label className="block text-[#737B75] dark:text-[#9DA6A0] mb-1">Location</label>
                  <input
                    type="text"
                    value={extracted.location || ''}
                    onChange={(e) => setExtracted({ ...extracted, location: e.target.value })}
                    className="w-full px-3 py-1.5 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] focus:outline-none focus:border-[#244B3B]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#F6F5F1] dark:bg-[#151916] border-t border-[#E6E5DF] dark:border-[#2A352E] flex items-center justify-end gap-2">
          <button
            onClick={closeModal}
            className="px-3.5 py-1.5 text-xs text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirmSave}
            disabled={!extracted || !extracted.fullName}
            className="px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white font-semibold text-xs rounded-lg disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
          >
            Create Person Record
          </button>
        </div>
      </div>
    </div>
  );
};
