import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import { Calendar, Plus, MapPin, Users, Search } from 'lucide-react';

export const EventsView: React.FC = () => {
  const {
    events,
    people,
    openModal,
    setSelectedPersonId,
    setActiveTab,
  } = useNetwork();

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
            Gatherings & Origins
          </span>
          <h1 className="font-serif text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC] mt-0.5">
            Network Events & Gatherings
          </h1>
          <p className="text-xs text-[#737B75] dark:text-[#9DA6A0] mt-1">
            Conferences, summits, dinners, and meetups where relationships originate
          </p>
        </div>

        <button
          onClick={() => {
            const name = prompt('Event Name:');
            if (!name) return;
            const location = prompt('Location (e.g. Zurich, San Francisco, Pune):') || '';
            const desc = prompt('Short description:') || '';
            // Add event
            const today = new Date().toISOString().split('T')[0];
            // Open interaction or create event
          }}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white text-xs font-semibold rounded-lg transition-colors shadow-xs self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Event</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {events.map((evt) => {
          const attendees = people.filter((p) => evt.peopleMetIds?.includes(p.id));

          return (
            <div
              key={evt.id}
              className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-4 hover:border-[#244B3B]/40 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC]">
                    {evt.name}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-[#737B75] dark:text-[#9DA6A0] mt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#527563]" />
                      <span>{evt.date}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#527563]" />
                      <span>{evt.location}</span>
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#737B75] dark:text-[#9DA6A0] leading-relaxed">
                {evt.description}
              </p>

              {evt.notes && (
                <div className="p-3 bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC]">
                  <span className="font-semibold block mb-0.5 text-[#244B3B] dark:text-[#A9D1B4]">Notes:</span>
                  {evt.notes}
                </div>
              )}

              {/* People Met */}
              <div className="pt-2 border-t border-[#E6E5DF] dark:border-[#2A352E] space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
                  People Met ({attendees.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {attendees.map((person, idx) => (
                    <button
                      key={`${evt.id}-${person.id}-${idx}`}
                      onClick={() => {
                        setSelectedPersonId(person.id);
                        setActiveTab('people');
                      }}
                      className="text-xs px-2.5 py-1 rounded-lg bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] text-[#202723] dark:text-[#F1F2EC] hover:border-[#244B3B] transition-colors cursor-pointer"
                    >
                      {person.fullName}
                    </button>
                  ))}
                  <button
                    onClick={() => openModal('ADD_PERSON')}
                    className="text-xs px-2.5 py-1 rounded-lg border border-dashed border-[#E6E5DF] dark:border-[#354139] text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] transition-colors cursor-pointer"
                  >
                    + Add New Contact
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
