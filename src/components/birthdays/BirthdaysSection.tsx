import React, { useState } from 'react';
import { Person } from '../../types';
import { useNetwork } from '../../context/NetworkContext';
import { BirthdayWishModal } from './BirthdayWishModal';
import { getScoreColor } from '../common/RelationshipSlider';
import { Cake, Phone, Sparkles } from 'lucide-react';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

interface BirthdayInfo {
  person: Person;
  month: number;
  day: number;
  year?: number;
  isToday: boolean;
}

export const BirthdaysSection: React.FC = () => {
  const { people, setSelectedPersonId, setActiveTab } = useNetwork();
  const [wishingPerson, setWishingPerson] = useState<Person | null>(null);

  const now = new Date();
  const currentMonth = now.getMonth() + 1; // 1-12
  const currentDay = now.getDate(); // 1-31

  // Extract birthday information for each person with a known birthday
  const birthdayPeople: BirthdayInfo[] = [];
  for (const person of people) {
    if (person.isArchived) continue;
    let m = person.birthdayMonth;
    let d = person.birthdayDay;
    let y = person.birthdayYear;

    if ((!m || !d) && person.birthday) {
      const parts = person.birthday.split(/[-/]/).map((num) => parseInt(num, 10));
      if (parts.length === 3) {
        if (parts[0] > 1000) {
          y = parts[0];
          m = parts[1];
          d = parts[2];
        } else {
          y = parts[2];
          m = parts[0];
          d = parts[1];
        }
      } else if (parts.length === 2) {
        m = parts[0];
        d = parts[1];
      }
    }

    if (m && d && !isNaN(m) && !isNaN(d)) {
      birthdayPeople.push({
        person,
        month: m,
        day: d,
        year: y,
        isToday: m === currentMonth && d === currentDay,
      });
    }
  }

  // Filter 1: Today's birthdays
  const todaysBirthdays = birthdayPeople.filter((b) => b.isToday);

  // Filter 2: Upcoming birthdays this month (day > currentDay, same month)
  const upcomingThisMonth = birthdayPeople
    .filter((b) => b.month === currentMonth && b.day > currentDay)
    .sort((a, b) => a.day - b.day);

  const hasBirthdays = todaysBirthdays.length > 0 || upcomingThisMonth.length > 0;

  const handlePersonClick = (personId: string) => {
    setSelectedPersonId(personId);
    setActiveTab('people');
  };

  const handleCall = (e: React.MouseEvent, person: Person) => {
    e.stopPropagation();
    const phone = person.phone || person.whatsapp;
    if (phone) {
      window.location.href = `tel:${phone}`;
    }
  };

  const handleWish = (e: React.MouseEvent, person: Person) => {
    e.stopPropagation();
    setWishingPerson(person);
  };

  return (
    <>
      <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-5 md:p-6 shadow-2xs space-y-5">
        {/* Section Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cake className="w-4 h-4 text-[#527563] dark:text-[#A9D1B4]" />
            <h3 className="font-serif text-base font-normal text-[#202723] dark:text-[#F1F2EC]">
              Birthdays & Milestones
            </h3>
          </div>
          <div className="text-xs text-[#737B75] dark:text-[#A8B2A9] font-mono">
            {MONTH_NAMES[currentMonth - 1]} {now.getFullYear()}
          </div>
        </div>

        {!hasBirthdays ? (
          <div className="py-6 text-center text-xs text-[#737B75] dark:text-[#A8B2A9]">
            No upcoming birthdays recorded for {MONTH_NAMES[currentMonth - 1]}.
          </div>
        ) : (
          <div className="space-y-5">
            {/* TODAY'S BIRTHDAYS */}
            {todaysBirthdays.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#93370d] dark:text-[#fbcfe8]">
                  <span>Today's Celebration</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {todaysBirthdays.map(({ person }, idx) => {
                    const hasPhone = Boolean(person.phone || person.whatsapp);
                    return (
                      <div
                        key={`today-${person.id}-${idx}`}
                        onClick={() => handlePersonClick(person.id)}
                        className="p-3.5 rounded-xl border border-[#F5E8E1] dark:border-[#3D302C] bg-[#F5E8E1]/40 dark:bg-[#3D302C]/40 flex items-center justify-between gap-3 cursor-pointer hover:shadow-xs transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {person.photo ? (
                            <img
                              src={person.photo}
                              alt={person.fullName}
                              className="w-10 h-10 rounded-full object-cover ring-2 ring-[#527563] shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-[#E6EEE7] text-[#244B3B] font-bold flex items-center justify-center text-xs shrink-0">
                              {person.fullName.slice(0, 2).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC] truncate group-hover:underline">
                                {person.fullName}
                              </span>
                              <span
                                className={`px-1.5 py-0.2 rounded border text-[10px] font-mono tabular-nums ${getScoreColor(
                                  person.relationshipScore
                                )}`}
                              >
                                {person.relationshipScore}/10
                              </span>
                            </div>
                            <div className="text-[11px] font-medium text-[#527563] dark:text-[#A9D1B4] flex items-center gap-1 mt-0.5">
                              <span>Birthday today 🎉</span>
                            </div>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleWish(e, person)}
                            className="px-3 py-1.5 bg-[#244B3B] hover:bg-[#1B3A2E] text-white text-xs font-semibold rounded-xl transition-colors shadow-2xs flex items-center gap-1"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Wish</span>
                          </button>

                          {hasPhone && (
                            <button
                              type="button"
                              onClick={(e) => handleCall(e, person)}
                              className="p-1.5 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] text-[#202723] dark:text-[#F1F2EC] hover:bg-[#F0EFEA] rounded-xl transition-colors"
                              title={`Call ${person.fullName}`}
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* THIS MONTH (Upcoming later this month) */}
            {upcomingThisMonth.length > 0 && (
              <div className="space-y-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#737B75] dark:text-[#A8B2A9]">
                  Upcoming this month
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {upcomingThisMonth.map(({ person, day }, idx) => {
                    const hasPhone = Boolean(person.phone || person.whatsapp);
                    return (
                      <div
                        key={`upcoming-${person.id}-${day}-${idx}`}
                        onClick={() => handlePersonClick(person.id)}
                        className="p-3 rounded-xl border border-[#E6E5DF] dark:border-[#354139] bg-[#F6F5F1] dark:bg-[#1B211D] hover:bg-white dark:hover:bg-[#222A25] transition-all flex items-center justify-between gap-2.5 cursor-pointer group shadow-2xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {person.photo ? (
                            <img
                              src={person.photo}
                              alt={person.fullName}
                              className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-[#E6E5DF] dark:ring-[#354139]"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#F0EFEA] dark:bg-[#29332D] text-[#737B75] dark:text-[#A8B2A9] font-bold flex items-center justify-center text-xs shrink-0">
                              {person.fullName.slice(0, 2).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC] truncate group-hover:underline">
                              {person.fullName}
                            </div>
                            <div className="text-[11px] text-[#737B75] dark:text-[#A8B2A9] font-mono">
                              {day} {MONTH_NAMES[currentMonth - 1]}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleWish(e, person)}
                            className="px-2.5 py-1 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] hover:bg-[#F0EFEA] text-[#202723] dark:text-[#F1F2EC] text-[11px] font-medium rounded-lg transition-colors"
                          >
                            Wish
                          </button>
                          {hasPhone && (
                            <button
                              type="button"
                              onClick={(e) => handleCall(e, person)}
                              className="p-1 text-[#737B75] hover:text-[#244B3B] dark:hover:text-[#A9D1B4] transition-colors"
                              title={`Call ${person.fullName}`}
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Birthday Wish Modal */}
      {wishingPerson && (
        <BirthdayWishModal
          person={wishingPerson}
          isOpen={Boolean(wishingPerson)}
          onClose={() => setWishingPerson(null)}
        />
      )}
    </>
  );
};
