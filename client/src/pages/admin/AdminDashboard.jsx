import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/common/LoadingState';
import StatCard from '../../components/ui/StatCard';
import PageHeader from '../../components/common/PageHeader';
import {
  ShieldAlert,
  Users,
  MapPin,
  Compass,
  Layers,
  Flag,
  Settings,
  Activity,
  ArrowRight,
  Info,
  CheckCircle2,
  Code2,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import adminService from '../../services/adminService';
import { useToast } from '../../context/ToastContext';

const AdminDashboard = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [providersData, setProvidersData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, providerRes] = await Promise.all([
        adminService.getStats(),
        adminService.getProviderStatus(),
      ]);

      if (statsRes && statsRes.success) setStats(statsRes.data);
      if (providerRes && providerRes.success) setProvidersData(providerRes.data);
    } catch (err) {
      showToast('Failed to load admin overview metrics', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Connected':
        return <Badge variant="success" size="sm">Connected</Badge>;
      case 'Unavailable':
        return <Badge variant="danger" size="sm">Unavailable</Badge>;
      case 'Mock/Development':
        return <Badge variant="warning" size="sm">Mock/Development</Badge>;
      case 'Integration Ready':
        return <Badge variant="info" size="sm">Integration Ready</Badge>;
      default:
        return <Badge variant="neutral" size="sm">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="py-12">
        <LoadingState message="Loading administrative metrics & provider status..." />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        kicker="Administrative Control Center"
        title="TripPilot AI System Control"
        description="Manage users, curated content, travel collections, moderation flags, system configurations, and external provider integration health."
        actions={<Badge variant="accent" size="sm">Admin Authorized</Badge>}
      />

      <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 flex items-center gap-3 text-xs text-stone-700 dark:text-stone-300">
        <Info className="w-4 h-4 shrink-0 text-secondary-600 dark:text-secondary-400" />
        <span>
          <strong>Architectural Guideline:</strong> {stats?.infrastructureNotice || 'The destination database is supporting infrastructure, NOT the primary product.'}
        </span>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Users"
          value={stats?.users?.total || 0}
          helper={`${stats?.users?.active || 0} Active · ${stats?.users?.admins || 0} Admins`}
          icon={Users}
          tone="teal"
        />
        <StatCard
          label="Destinations"
          value={stats?.destinations?.total || 0}
          helper={`${stats?.destinations?.featured || 0} Featured Spots`}
          icon={MapPin}
          tone="emerald"
        />
        <StatCard
          label="Curated Content"
          value={(stats?.curatedContent?.activities || 0) + (stats?.curatedContent?.attractions || 0)}
          helper={`${stats?.curatedContent?.collections || 0} Collections · ${stats?.curatedContent?.activities || 0} Activities`}
          icon={Compass}
          tone="amber"
        />
        <StatCard
          label="Pending Flags"
          value={stats?.reports?.pending || 0}
          helper="Community moderation queue"
          icon={Flag}
          tone="slate"
        />
      </div>

      {/* Provider Status Quick Summary Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-stone-900 dark:text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-500" />
            Integration Dashboard: External Providers
          </h2>
          <Link to="/admin/providers">
            <Button variant="outline" size="sm" icon={ArrowRight}>
              Full Provider View
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {providersData?.summary?.map((provider, idx) => (
            <Card key={idx} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-stone-900 dark:text-white truncate">
                  {provider.name}
                </h3>
                {getStatusBadge(provider.status)}
              </div>
              <p className="text-xs text-stone-500 line-clamp-2">{provider.details}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* Admin Modules Quick Grid */}
      <div className="space-y-4">
        <h2 className="text-xl font-black text-stone-900 dark:text-white">
          Administrative Modules
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/admin/users">
            <Card className="p-6 space-y-3 hover:border-amber-500/50 transition group">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center font-bold">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-stone-900 dark:text-white group-hover:text-amber-500 transition">
                User Management
              </h3>
              <p className="text-xs text-stone-400">
                Control user accounts, roles (USER/ADMIN), active statuses, and account deletions.
              </p>
            </Card>
          </Link>

          <Link to="/admin/destinations">
            <Card className="p-6 space-y-3 hover:border-amber-500/50 transition group">
              <div className="w-10 h-10 rounded-xl bg-olive-500/10 text-olive-500 flex items-center justify-center font-bold">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-stone-900 dark:text-white group-hover:text-amber-500 transition">
                Destinations Infrastructure
              </h3>
              <p className="text-xs text-stone-400">
                Manage curated destinations database supporting trip generation.
              </p>
            </Card>
          </Link>

          <Link to="/admin/collections">
            <Card className="p-6 space-y-3 hover:border-amber-500/50 transition group">
              <div className="w-10 h-10 rounded-xl bg-secondary-500/10 text-secondary-600 flex items-center justify-center font-bold">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-stone-900 dark:text-white group-hover:text-amber-500 transition">
                Travel Collections
              </h3>
              <p className="text-xs text-stone-400">
                Curate travel themes, weekend packages, and featured itinerary guides.
              </p>
            </Card>
          </Link>

          <Link to="/admin/attractions">
            <Card className="p-6 space-y-3 hover:border-amber-500/50 transition group">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                <Compass className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-stone-900 dark:text-white group-hover:text-amber-500 transition">
                Curated Experiences & Activities
              </h3>
              <p className="text-xs text-stone-400">
                Manage attractions, activities, and dining places across all destinations.
              </p>
            </Card>
          </Link>

          <Link to="/admin/reports">
            <Card className="p-6 space-y-3 hover:border-amber-500/50 transition group">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center font-bold">
                <Flag className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-stone-900 dark:text-white group-hover:text-amber-500 transition">
                Reported Content Moderation
              </h3>
              <p className="text-xs text-stone-400">
                Review and resolve user-submitted content flags and safety reports.
              </p>
            </Card>
          </Link>

          <Link to="/admin/settings">
            <Card className="p-6 space-y-3 hover:border-amber-500/50 transition group">
              <div className="w-10 h-10 rounded-xl bg-stone-500/10 text-stone-400 flex items-center justify-center font-bold">
                <Settings className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-stone-900 dark:text-white group-hover:text-amber-500 transition">
                System Configuration
              </h3>
              <p className="text-xs text-stone-400">
                Toggle feature flags, default currencies, rate limit rules, and maintenance mode.
              </p>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
