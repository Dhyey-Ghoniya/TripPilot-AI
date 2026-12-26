import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CreditCard, Info, ShieldCheck, X } from 'lucide-react';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import subscriptionService from '../../services/subscriptionService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const formatMoney = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const Pricing = () => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [plans, setPlans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mine, setMine] = useState(null);
  const [requestTarget, setRequestTarget] = useState(null);
  const [note, setNote] = useState('');
  const [isSending, setIsSending] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const plansRes = await subscriptionService.getPlans();
      setPlans(plansRes?.data?.plans || []);
      if (isAuthenticated) {
        try {
          const meRes = await subscriptionService.getMe();
          setMine(meRes?.data || null);
        } catch {
          setMine(null);
        }
      } else {
        setMine(null);
      }
    } catch (error) {
      showToast(error.customMessage || 'Could not load plans.', 'error');
      setPlans([]);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const currentPlanCode = mine?.subscription?.planCode || '';
  const requestedCode = mine?.subscription?.requestedPlanCode || '';

  const openRequest = (plan) => {
    setRequestTarget(plan);
    setNote('');
  };

  const handleRequest = async (e) => {
    e.preventDefault();
    if (!requestTarget || isSending) return;
    setIsSending(true);
    try {
      const response = await subscriptionService.requestPlan(requestTarget.code, note);
      const result = response?.data;
      if (result) setMine(result);
      setRequestTarget(null);
      showToast('Plan request sent. An admin will review it. No payment was taken.', 'success');
    } catch (error) {
      showToast(error.customMessage || error.response?.data?.message || 'Could not send the request.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  const handleCancelRequest = async () => {
    if (isSending) return;
    setIsSending(true);
    try {
      const response = await subscriptionService.cancelRequest();
      if (response?.data) setMine(response.data);
      showToast('Plan request cancelled.', 'success');
    } catch (error) {
      showToast(error.customMessage || 'Could not cancel the request.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="bg-[#F6F1E8] text-[#24231F] dark:bg-[#171613] dark:text-[#F3EEE3]">
      <div className="page-shell space-y-8 py-10 pb-20">
        <div className="max-w-3xl space-y-3">
          <span className="section-kicker">
            <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
            Plans
          </span>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Simple plans for every kind of India trip
          </h1>
          <p className="text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF] sm:text-base">
            Plans are set by the TripPilot team and can change. Choose a plan and send a request. An admin reviews it
            and activates the plan on your account.
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#DED3C2] bg-white p-4 text-sm leading-relaxed text-[#24231F] dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#F3EEE3]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
          <p>
            <span className="font-semibold">No payment is taken on this site.</span> No payment gateway is connected yet.
            Activating a paid plan is a manual step by an admin. No features are locked on your account at this time.
          </p>
        </div>

        {isAuthenticated && mine && (
          <Card className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">Your plan</p>
              <p className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                {mine.plan?.name || currentPlanCode}
                <Badge variant="emerald" size="sm">{mine.subscription?.status === 'cancelled' ? 'Cancelled' : 'Active'}</Badge>
                {requestedCode && (
                  <Badge variant="warning" size="sm">Requested: {requestedCode}</Badge>
                )}
              </p>
              <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                {mine.subscription?.expiresAt
                  ? `Current period ends ${formatDate(mine.subscription.expiresAt)}.`
                  : 'No end date set.'}
                {` ${mine.usage?.trips || 0} saved ${mine.usage?.trips === 1 ? 'trip' : 'trips'}.`}
              </p>
            </div>
            {requestedCode && (
              <Button variant="outline" size="sm" onClick={handleCancelRequest} disabled={isSending}>
                Cancel plan request
              </Button>
            )}
          </Card>
        )}

        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : plans.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[#6B6257] dark:text-[#C4BCAF]">
            Plans are not available right now. Please check back soon.
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {plans.map((plan) => {
              const isCurrent = isAuthenticated && currentPlanCode === plan.code;
              const isRequested = isAuthenticated && requestedCode === plan.code;
              return (
                <Card key={plan.code} className="flex h-full flex-col gap-5 p-6">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-2xl font-semibold">{plan.name}</h2>
                      {isCurrent && <Badge variant="emerald" size="sm">Your plan</Badge>}
                      {isRequested && <Badge variant="warning" size="sm">Requested</Badge>}
                    </div>
                    <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">{plan.tagline}</p>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-semibold">
                      {plan.priceInr > 0 ? formatMoney(plan.priceInr) : 'Free'}
                    </span>
                    {plan.priceInr > 0 && (
                      <span className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                        / {plan.interval === 'year' ? 'year' : 'month'}
                      </span>
                    )}
                  </div>

                  <ul className="flex flex-1 flex-col gap-2">
                    {(plan.features || []).map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm text-[#24231F] dark:text-[#F3EEE3]">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#747653] dark:text-[#B9BB94]" aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {!isAuthenticated ? (
                    <Link to="/register">
                      <Button variant="primary" className="w-full">Create account to choose</Button>
                    </Link>
                  ) : isCurrent ? (
                    <Button variant="outline" className="w-full" disabled>Your current plan</Button>
                  ) : isRequested ? (
                    <Button variant="outline" className="w-full" disabled>Waiting for admin review</Button>
                  ) : (
                    <Button variant="primary" className="w-full" onClick={() => openRequest(plan)}>
                      {plan.priceInr > 0 ? 'Request this plan' : 'Switch to this plan'}
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        <p className="flex items-start gap-2 text-xs leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Plan requests are stored on your account. TripPilot does not collect card, bank or UPI details on this site.
        </p>
      </div>

      <Modal isOpen={Boolean(requestTarget)} onClose={() => (!isSending ? setRequestTarget(null) : null)} title="Request a plan">
        {requestTarget && (
          <form onSubmit={handleRequest} className="space-y-4">
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              You are requesting the <span className="font-semibold text-[#24231F] dark:text-[#F3EEE3]">{requestTarget.name}</span> plan
              {requestTarget.priceInr > 0
                ? ` (${formatMoney(requestTarget.priceInr)} / ${requestTarget.interval === 'year' ? 'year' : 'month'})`
                : ''}.
            </p>
            <div className="space-y-1">
              <label htmlFor="plan-request-note" className="block text-xs font-semibold">Note for the team (optional)</label>
              <textarea
                id="plan-request-note"
                rows={3}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Tell us how you plan to use TripPilot or how to reach you."
                className="planner-field resize-none"
              />
            </div>
            <p className="rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 text-xs leading-relaxed text-[#6B6257] dark:border-[#3A362F] dark:bg-[#1F1D19] dark:text-[#C4BCAF]">
              This sends a request only. No payment is taken and the plan is not active until an admin approves it.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="ghost" icon={X} onClick={() => setRequestTarget(null)} disabled={isSending}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={isSending} disabled={isSending}>
                Send request
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default Pricing;
