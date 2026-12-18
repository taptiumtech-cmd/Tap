import React from 'react';
import { NetworkProvider, useNetwork } from './context/NetworkContext';
import { AppLayout } from './components/layout/AppLayout';
import { HomeDashboard } from './components/home/HomeDashboard';
import { PeopleList } from './components/people/PeopleList';
const PersonDetail = React.lazy(()=>import('./components/people/PersonDetail').then(m=>({default:m.PersonDetail})));
const ProjectsView = React.lazy(()=>import('./components/projects/ProjectsView').then(m=>({default:m.ProjectsView})));
const NetworkGraphView = React.lazy(()=>import('./components/network/NetworkGraphView').then(m=>({default:m.NetworkGraphView})));
const OpportunitiesView = React.lazy(()=>import('./components/opportunities/OpportunitiesView').then(m=>({default:m.OpportunitiesView})));
const IntroductionsView = React.lazy(()=>import('./components/introductions/IntroductionsView').then(m=>({default:m.IntroductionsView})));
const OrganizationsView = React.lazy(()=>import('./components/organizations/OrganizationsView').then(m=>({default:m.OrganizationsView})));
const InteractionsView = React.lazy(()=>import('./components/interactions/InteractionsView').then(m=>({default:m.InteractionsView})));

const EventsView = React.lazy(()=>import('./components/events/EventsView').then(m=>({default:m.EventsView})));
const NetworkJournalView = React.lazy(()=>import('./components/tools/NetworkJournalView').then(m=>({default:m.NetworkJournalView})));
const UserProfileView = React.lazy(()=>import('./components/profile/UserProfileView').then(m=>({default:m.UserProfileView})));
const SettingsView = React.lazy(()=>import('./components/settings/SettingsView').then(m=>({default:m.SettingsView})));

import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import { ActionModals } from './components/modals/ActionModals';
import { CardScannerModal } from './components/tools/CardScannerModal';
import { QrProfileModal } from './components/tools/QrProfileModal';

const AppContent: React.FC = () => {
  const { activeTab, selectedPersonId, setSelectedPersonId } = useNetwork();

  return (
    <AppLayout>
      <React.Suspense fallback={<p className="p-6 text-sm" role="status">Loading…</p>}>
      {activeTab === 'home' && <HomeDashboard />}

      {activeTab === 'people' &&
        (selectedPersonId ? (
          <PersonDetail
            personId={selectedPersonId}
            onBack={() => setSelectedPersonId(null)}
          />
        ) : (
          <PeopleList />
        ))}

      {activeTab === 'projects' && <ProjectsView />}

      {activeTab === 'network' && <NetworkGraphView />}

      {activeTab === 'opportunities' && <OpportunitiesView />}

      {activeTab === 'introductions' && <IntroductionsView />}

      {activeTab === 'organizations' && <OrganizationsView />}

      {activeTab === 'interactions' && <InteractionsView />}



      {activeTab === 'events' && <EventsView />}

      {activeTab === 'journal' && <NetworkJournalView />}

      {activeTab === 'profile' && <UserProfileView />}

      {activeTab === 'settings' && <SettingsView />}

      </React.Suspense>
      <GlobalSearchModal />
      <ActionModals />
      <CardScannerModal />
      <QrProfileModal />
    </AppLayout>
  );
};

export default function App() {
  return (
    <NetworkProvider>
      <AppContent />
    </NetworkProvider>
  );
}
