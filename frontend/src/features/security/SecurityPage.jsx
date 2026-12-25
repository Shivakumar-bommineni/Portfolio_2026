import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import TwoStepCard from './components/TwoStepCard';
import BackupCard from './components/BackupCard';
import './SecurityPage.css';

export default function SecurityPage() {
  return (
    <div className="dash-layout">
      <DashSidebar active="security" />
      <div className="dash-main">
        <DashTopbar title="Security & Backup" subtitle="Protect your login and keep a copy of your work" />
        <div className="dash-content safe-grid">
          <TwoStepCard />
          <BackupCard />
        </div>
      </div>
    </div>
  );
}
