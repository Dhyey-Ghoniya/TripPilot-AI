import React, { useCallback, useEffect, useState } from 'react';
import { Building2, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import Card from '../../components/common/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import adminService from '../../services/adminService';
import { useToast } from '../../context/ToastContext';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'verified', label: 'Verified' },
  { id: 'rejected', label: 'Rejected' },
];

const STATUS_BADGE = {
  pending: { label: 'Pending', variant: 'warning' },
  verified: { label: 'Verified', variant: 'emerald' },
  rejected: { label: 'Rejected', variant: 'danger' },
};

const AdminPartners = () => {
  const { showToast } = useToast();
  const [partners, setPartners] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState('');

  const fetchPartners = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getPartners(filter === 'all' ? {} : { status: filter });
      setPartners(Array.isArray(res) ? res : []);
    } catch (error) {
      showToast(error.customMessage || 'Could not load partners.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [filter, showToast]);

  useEffect(() => {
    fetchPartners();
  }, [fetchPartners]);

  const handleStatus = async (partner, status) => {
    if (busyId) return;
    setBusyId(partner._id);
    try {
      await adminService.updatePartnerStatus(partner._id, {
        status,
        adminNote: notes[partner._id] ?? partner.adminNote ?? '',
      });
      showToast(
        status === 'verified' ? `${partner.businessName} is verified.` : `${partner.businessName} is rejected.`,
        'success'
      );
      await fetchPartners();
    } catch (error) {
      showToast(error.customMessage || 'Could not update this partner.', 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">Partner verification</h1>
        <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
          Review travel businesses and decide who can publish listings in the partner directory.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter partners">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#24231F] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12]'
                  : 'border border-[#DED3C2] bg-white text-[#24231F] hover:border-[#B85C3B] dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#F3EEE3]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : partners.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[#6B6257] dark:text-[#C4BCAF]">
          No partners in this view.
        </Card>
      ) : (
        <div className="space-y-4">
          {partners.map((partner) => {
            const badge = STATUS_BADGE[partner.status] || STATUS_BADGE.pending;
            const ownerName = [partner.userId?.firstName, partner.userId?.lastName].filter(Boolean).join(' ')
              || partner.userId?.name
              || partner.userId?.email
              || 'Unknown owner';
            const noteValue = notes[partner._id] ?? partner.adminNote ?? '';
            return (
              <Card key={partner._id} className="space-y-4 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F6E7DD] text-[#B85C3B] dark:bg-[#6E3320] dark:text-[#F3EEE3]">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">{partner.businessName}</h2>
                        <Badge variant={badge.variant} size="sm">{badge.label}</Badge>
                      </div>
                      <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                        {partner.businessType}
                        {[partner.city, partner.state].filter(Boolean).length > 0
                          ? ` - ${[partner.city, partner.state].filter(Boolean).join(', ')}`
                          : ''}
                        {` - owner: ${ownerName}`}
                      </p>
                      <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                        {[partner.email, partner.phone].filter(Boolean).join(' - ') || 'No contact details'}
                        {partner.website ? ` - ${partner.website}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                    {(partner.listings || []).length} {(partner.listings || []).length === 1 ? 'listing' : 'listings'}
                  </span>
                </div>

                {partner.description && (
                  <p className="max-w-3xl text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">{partner.description}</p>
                )}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1 space-y-1">
                    <label htmlFor={`partner-note-${partner._id}`} className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                      Admin note (shown to the partner on rejection)
                    </label>
                    <input
                      id={`partner-note-${partner._id}`}
                      type="text"
                      maxLength={500}
                      value={noteValue}
                      onChange={(e) => setNotes((current) => ({ ...current, [partner._id]: e.target.value }))}
                      placeholder="Optional note"
                      className="planner-field"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="teal"
                      size="sm"
                      icon={CheckCircle2}
                      disabled={busyId === partner._id || partner.status === 'verified'}
                      onClick={() => handleStatus(partner, 'verified')}
                    >
                      Verify
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={ShieldAlert}
                      disabled={busyId === partner._id || partner.status === 'rejected'}
                      onClick={() => handleStatus(partner, 'rejected')}
                    >
                      Reject
                    </Button>
                    {partner.status !== 'pending' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Clock}
                        disabled={busyId === partner._id}
                        onClick={() => handleStatus(partner, 'pending')}
                      >
                        Back to review
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminPartners;
