import React, { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ToastProvider, RequireAuth, homeFor, useUser } from './ui/kit';
import { DemoPanel } from './screens/Demo';
import { Login } from './screens/Login';
import { Register, VideoScreen, Pending } from './screens/Register';
import { Home, OfficeScreen, OfferDetail, Matches, UpgradeScreen, SuggestTeaser } from './screens/Browse';
import { Agreement } from './screens/Agreement';
import { Coordination } from './screens/CoordinationScreen';
import { InterestsList, InterestDetail, InterestCompose } from './screens/Interests';
import { Notifications, Account, ChatScreen } from './screens/Account';
import { CoordinatorHome } from './screens/Coordinator';
import { AdminHome } from './screens/Admin';
import { tick } from './store';

function Root() {
  const u = useUser();
  return <Navigate to={u ? homeFor(u) : '/login'} replace />;
}
function Scroller() {
  const { pathname } = useLocation();
  useEffect(() => { document.querySelector('.scroll')?.scrollTo(0, 0); }, [pathname]);
  return null;
}

export function App() {
  useEffect(() => { tick(); const t = setInterval(tick, 60000); return () => clearInterval(t); }, []);
  const man = ['man', 'woman'];
  return (
    <ToastProvider>
      <div className="stage">
        <div className="app">
          <Scroller />
          <Routes>
            <Route path="/" element={<Root />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register/:step" element={<Register />} />
            <Route path="/video" element={<VideoScreen />} />
            <Route path="/pending" element={<RequireAuth><Pending /></RequireAuth>} />
            <Route path="/home" element={<RequireAuth roles={man}><Home /></RequireAuth>} />
            <Route path="/office/:id" element={<RequireAuth roles={man}><OfficeScreen /></RequireAuth>} />
            <Route path="/offer/:id" element={<RequireAuth roles={man}><OfferDetail /></RequireAuth>} />
            <Route path="/upgrade" element={<RequireAuth roles={['man']}><UpgradeScreen /></RequireAuth>} />
            <Route path="/suggest/:id" element={<RequireAuth roles={['man']}><SuggestTeaser /></RequireAuth>} />
            <Route path="/agreement/:id" element={<RequireAuth roles={['man']}><Agreement /></RequireAuth>} />
            <Route path="/matches" element={<RequireAuth roles={man}><Matches /></RequireAuth>} />
            <Route path="/coordination" element={<RequireAuth roles={man}><Coordination /></RequireAuth>} />
            <Route path="/interests" element={<RequireAuth roles={man}><InterestsList /></RequireAuth>} />
            <Route path="/interest/new/:offerId" element={<RequireAuth roles={['man']}><InterestCompose /></RequireAuth>} />
            <Route path="/interest/:id" element={<RequireAuth roles={man}><InterestDetail /></RequireAuth>} />
            <Route path="/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
            <Route path="/account" element={<RequireAuth roles={man}><Account /></RequireAuth>} />
            <Route path="/chat/:room" element={<RequireAuth><ChatScreen /></RequireAuth>} />
            <Route path="/coordinator" element={<RequireAuth roles={['coordinator']}><CoordinatorHome /></RequireAuth>} />
            <Route path="/admin" element={<RequireAuth roles={['admin']}><AdminHome /></RequireAuth>} />
            <Route path="*" element={<Root />} />
          </Routes>
          <DemoPanel />
        </div>
      </div>
    </ToastProvider>
  );
}
