import React, { useCallback, useEffect, useState } from 'react';
import { Check, CreditCard, Plus, X } from 'lucide-react';
import Card from '../../components/common/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import adminService from '../../services/adminService';
import { useToast } from '../../context/ToastContext';

const toForm = (plan) => ({
  name: plan.name || '',
  tagline: plan.tagline || '',
  priceInr: plan.priceInr != null ? String(plan.priceInr) : '0',
  interval: plan.interval || 'month',
  featuresText: (plan.features || []).join('\n'),
  isActive: plan.isActive !== false,
  sortOrder: plan.sortOrder != null ? String(plan.sortOrder) : '0',
});

const EMPTY_NEW_PLAN = {
  code: '',
  name: '',
  tagline: '',
  priceInr: '0',
  interval: 'month',
  featuresText: '',
  sortOrder: '10',
};

const AdminSubscriptions = () => {
  const { showToast } = useToast();
  const [plans, setPlans] = useState([]);
  const [requests, setRequests] = useState([]);
  const [forms, setForms] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [newPlan, setNewPlan] = useState(EMPTY_NEW_PLAN);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [plansRes, requestsRes] = await Promise.all([
        adminService.getPlans(),
        adminService.getUpgradeRequests(),
      ]);
      const planList = Array.isArray(plansRes) ? plansRes : [];
      setPlans(planList);
      setForms(Object.fromEntries(planList.map((plan) => [plan.code, toForm(plan)])));
      setRequests(Array.isArray(requestsRes) ? requestsRes : []);
    } catch (error) {
      showToast(error.customMessage || 'Could not load plans.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const buildPayload = (form) => ({
    name: form.name,
    tagline: form.tagline,
    priceInr: Number(form.priceInr) || 0,
    interval: form.interval,
    features: String(form.featuresText || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
    isActive: Boolean(form.isActive),
    sortOrder: Number(form.sortOrder) || 0,
  });

  const handleSave = async (code) => {
    const form = forms[code];
    if (!form || busyKey) return;
    setBusyKey(`plan-${code}`);
    try {
      await adminService.savePlan(code, buildPayload(form));
      showToast(`Plan "${form.name || code}" saved.`, 'success');
      await loadData();
    } catch (error) {
      showToast(error.customMessage || 'Could not save the plan.', 'error');
    } finally {
      setBusyKey('');
    }
  };

  const handleAddPlan = async (e) => {
    e.preventDefault();
    if (busyKey) return;
    const code = newPlan.code.trim().toLowerCase();
    if (!/^[a-z0-9-]{2,40}$/.test(code)) {
      showToast('Plan code must use 2 to 40 lowercase letters, numbers or hyphens.', 'error');
      return;
    }
    if (newPlan.name.trim().length < 2) {
      showToast('Enter a plan name.', 'error');
      return;
    }
    setBusyKey('new-plan');
    try {
      await adminService.savePlan(code, { ...buildPayload({ ...newPlan, isActive: true }), isActive: true });
      setNewPlan(EMPTY_NEW_PLAN);
      showToast('Plan added.', 'success');
      await loadData();
    } catch (error) {
      showToast(error.customMessage || 'Could not add the plan.', 'error');
    } finally {
      setBusyKey('');
    }
  };

  const handleResolve = async (user, approve) => {
    if (busyKey) return;
    setBusyKey(`req-${user._id}`);
    try {
      await adminService.resolveUpgradeRequest(user._id, { approve });
      showToast(approve ? `Plan activated for ${user.email}.` : `Request dismissed for ${user.email}.`, 'success');
      await loadData();
    } catch (error) {
      showToast(error.customMessage || 'Could not update the request.', 'error');
    } finally {
      setBusyKey('');
    }
  };

  if (isLoading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">Plans and subscriptions</h1>
        <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
          Edit plan names, prices and features here. No payment gateway is connected. Approving a request activates the plan on the user account.
        </p>
      </div>

      {/* Upgrade requests */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#24231F] dark:text-[#F3EEE3]">
          Upgrade requests {requests.length > 0 ? `(${requests.length})` : ''}
        </h2>
        {requests.length === 0 ? (
          <Card className="p-6 text-sm text-[#6B6257] dark:text-[#C4BCAF]">No pending plan requests.</Card>
        ) : (
          <div className="space-y-3">
            {requests.map((user) => {
              const sub = user.subscription || {};
              const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.name || user.email;
              return (
                <Card key={user._id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">{name}</p>
                      <Badge variant="warning" size="sm">Wants: {sub.requestedPlanCode}</Badge>
                      <Badge variant="neutral" size="sm">Current: {sub.planCode || 'free'}</Badge>
                    </div>
                    <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                      {user.email}
                      {sub.requestedAt ? ` - requested ${new Date(sub.requestedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                    </p>
                    {sub.requestNote && (
                      <p className="max-w-2xl text-xs leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">&quot;{sub.requestNote}&quot;</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      variant="teal"
                      size="sm"
                      icon={Check}
                      disabled={busyKey === `req-${user._id}`}
                      onClick={() => handleResolve(user, true)}
                    >
                      Approve and activate
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={X}
                      disabled={busyKey === `req-${user._id}`}
                      onClick={() => handleResolve(user, false)}
                    >
                      Dismiss
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Plans */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[#24231F] dark:text-[#F3EEE3]">
          <CreditCard className="h-5 w-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
          Plans
        </h2>

        <div className="grid gap-4 lg:grid-cols-2">
          {plans.map((plan) => {
            const form = forms[plan.code] || toForm(plan);
            const update = (field, value) => setForms((current) => ({ ...current, [plan.code]: { ...form, [field]: value } }));
            return (
              <Card key={plan.code} className="space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">{plan.name}</h3>
                    <Badge variant="neutral" size="xs">{plan.code}</Badge>
                    <Badge variant={plan.isActive ? 'emerald' : 'neutral'} size="xs">{plan.isActive ? 'Active' : 'Hidden'}</Badge>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => update('isActive', e.target.checked)}
                      className="h-4 w-4 accent-[#B85C3B]"
                    />
                    Visible on pricing page
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor={`plan-name-${plan.code}`} className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Name</label>
                    <input id={`plan-name-${plan.code}`} type="text" value={form.name} onChange={(e) => update('name', e.target.value)} className="planner-field" />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor={`plan-tagline-${plan.code}`} className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Tagline</label>
                    <input id={`plan-tagline-${plan.code}`} type="text" value={form.tagline} onChange={(e) => update('tagline', e.target.value)} className="planner-field" />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor={`plan-price-${plan.code}`} className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Price (INR)</label>
                    <input id={`plan-price-${plan.code}`} type="number" min={0} step={50} value={form.priceInr} onChange={(e) => update('priceInr', e.target.value)} className="planner-field" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor={`plan-interval-${plan.code}`} className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Billing</label>
                      <select id={`plan-interval-${plan.code}`} value={form.interval} onChange={(e) => update('interval', e.target.value)} className="planner-field">
                        <option value="month">Monthly</option>
                        <option value="year">Yearly</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`plan-order-${plan.code}`} className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Order</label>
                      <input id={`plan-order-${plan.code}`} type="number" value={form.sortOrder} onChange={(e) => update('sortOrder', e.target.value)} className="planner-field" />
                    </div>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label htmlFor={`plan-features-${plan.code}`} className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Features (one per line)</label>
                    <textarea id={`plan-features-${plan.code}`} rows={4} value={form.featuresText} onChange={(e) => update('featuresText', e.target.value)} className="planner-field resize-none" />
                  </div>
                </div>

                <Button variant="primary" size="sm" isLoading={busyKey === `plan-${plan.code}`} disabled={busyKey === `plan-${plan.code}`} onClick={() => handleSave(plan.code)}>
                  Save plan
                </Button>
              </Card>
            );
          })}
        </div>

        <Card className="space-y-4 p-5">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">
            <Plus className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
            Add a plan
          </h3>
          <form onSubmit={handleAddPlan} className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="new-plan-code" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Code</label>
              <input id="new-plan-code" type="text" value={newPlan.code} onChange={(e) => setNewPlan((p) => ({ ...p, code: e.target.value }))} placeholder="e.g. family" className="planner-field" />
            </div>
            <div className="space-y-1">
              <label htmlFor="new-plan-name" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Name</label>
              <input id="new-plan-name" type="text" value={newPlan.name} onChange={(e) => setNewPlan((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Family" className="planner-field" />
            </div>
            <div className="space-y-1">
              <label htmlFor="new-plan-price" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Price (INR)</label>
              <input id="new-plan-price" type="number" min={0} step={50} value={newPlan.priceInr} onChange={(e) => setNewPlan((p) => ({ ...p, priceInr: e.target.value }))} className="planner-field" />
            </div>
            <div className="space-y-1 sm:col-span-3">
              <label htmlFor="new-plan-features" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Features (one per line)</label>
              <textarea id="new-plan-features" rows={3} value={newPlan.featuresText} onChange={(e) => setNewPlan((p) => ({ ...p, featuresText: e.target.value }))} className="planner-field resize-none" />
            </div>
            <div>
              <Button type="submit" variant="teal" icon={Plus} isLoading={busyKey === 'new-plan'} disabled={busyKey === 'new-plan'}>
                Add plan
              </Button>
            </div>
          </form>
        </Card>
      </section>
    </div>
  );
};

export default AdminSubscriptions;
