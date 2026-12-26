import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles,
  Send,
  Bot,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  LogIn,
  UserPlus,
  X,
} from 'lucide-react';
import Button from '../ui/Button';
import FlightHandoffCard from '../common/FlightHandoffCard';
import aiService from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { clearPendingTripSession, savePendingTripSession, getPendingTripSession } from '../../utils/pendingTripStorage';

const DEFAULT_SUGGESTED_PROMPTS = [
  'Plan a 7-day trip from Ahmedabad to Goa for 2 people under ₹40,000',
  'Plan a 4-day trip from Ahmedabad to Jaipur for 2 people',
  'Plan a 5-day trip from Surat to Tirthan Valley',
  'Plan a road trip from Mumbai to Goa',
  'Plan a 4-day trip to Gokarna under ₹25,000',
  'Optimize my Goa trip under ₹20,000',
];

const LANDING_PROMPTS = [
  '7 days from Ahmedabad to Goa for 2 under ₹40,000',
  '4 days in Jaipur from Ahmedabad',
  '5 days in Tirthan Valley, Himachal Pradesh',
];

const STARTER_ACTIONS = [
  { label: 'Plan a trip', prompt: 'Help me plan a complete trip anywhere in India. Ask for destination, origin city, dates, travelers, and ₹ budget.' },
  { label: 'Flights & Trains', prompt: 'Open travel route options (flights, trains, buses) for my India trip.' },
  { label: 'Stays', prompt: 'Find hotel or homestay options for my Indian trip with neighborhood fit and photos.' },
  { label: 'Restaurants', prompt: 'Suggest nearby Indian restaurants matching my route and food preferences.' },
  { label: 'Travel requirements', prompt: 'Show domestic travel ID, permit, and packing guidance for this destination in India.' },
];

const TripPilotChat = ({
  initialPrompt = '',
  autoSendInitialPrompt = false,
  initialTripId = null,
  onTripGenerated = null,
  compact = false,
  className = '',
  title = 'AI Travel Copilot Workspace',
  variant = 'standard',
}) => {
  const isLanding = variant === 'landing';
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const chatContainerRef = useRef(null);
  const pendingResumeStarted = useRef(false);
  const autoPromptStarted = useRef(false);

  const [promptInput, setPromptInput] = useState(initialPrompt);
  const [isExecuting, setIsExecuting] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [activeTrip, setActiveTrip] = useState(null);
  const [activeItinerary, setActiveItinerary] = useState(null);
  const [handoffModalItem, setHandoffModalItem] = useState(null);

  const [chatLog, setChatLog] = useState([
    {
      sender: 'assistant',
      text: 'Welcome to TripPilot India! Tell me any Indian destination (city, state, hill station, beach, village, or landmark), your starting city, days, and budget in ₹.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // Restore the guest conversation and finish it under the signed-in user's account.
  useEffect(() => {
    // A destination-card launch starts a new plan. Do not hydrate an unrelated
    // unfinished guest conversation into that fresh destination context.
    if (initialPrompt.trim()) return;

    const pending = getPendingTripSession();
    if (!pending) return;

    if (pending.chatLog?.length > 0) {
      setChatLog(pending.chatLog.map((message) => ({
        ...message,
        text: message.text ?? message.content ?? '',
        time: message.time || (message.timestamp
          ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : ''),
      })));
    }
    if (pending.sessionId) setSessionId(pending.sessionId);
    if (pending.activeTrip && !isAuthenticated) setActiveTrip(pending.activeTrip);

    if (!isAuthenticated || !pending.lastPrompt || pendingResumeStarted.current) return;
    pendingResumeStarted.current = true;
    setIsExecuting(true);

    const resumePendingPlan = async () => {
      try {
        let currentSessionId = pending.sessionId;
        if (!currentSessionId) {
          const sessionResponse = await aiService.createOrGetSession();
          currentSessionId = sessionResponse?.data?.session?.sessionId;
        }
        if (!currentSessionId) throw new Error('Could not restore the planner session.');

        setSessionId(currentSessionId);
        const response = await aiService.sendMessage(currentSessionId, pending.lastPrompt);
        const result = response?.data?.result || response?.result || response?.data || {};
        const summary = result.copilotMessage || result.message || 'Your trip plan has been updated.';

        if (result.trip) {
          setActiveTrip(result.trip);
          clearPendingTripSession();
        }
        if (result.itinerary) setActiveItinerary(result.itinerary);
        setChatLog((previous) => [
          ...previous,
          {
            sender: 'assistant',
            text: result.trip ? `${summary} Your trip is saved to your account.` : summary,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            metadata: result,
          },
        ]);
      } catch (error) {
        console.error('[TripPilotChat Resume Error]:', error);
        setPromptInput(pending.lastPrompt);
        addToast('Your saved trip details are still here. Please send the prompt again to finish planning.', 'error');
      } finally {
        setIsExecuting(false);
      }
    };

    resumePendingPlan();
  }, [isAuthenticated, addToast, initialPrompt]);

  // Auto-scroll chat transcript internally (never scrolls window)
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatLog, isExecuting]);

  // Handle prompt execution
  const handleSendMessage = async (textToRun = null) => {
    const text = textToRun || promptInput;
    if (!text || !text.trim() || isExecuting) return;

    const userMsg = text.trim();
    if (!textToRun) setPromptInput('');

    const newChatLog = [
      ...chatLog,
      {
        sender: 'user',
        text: userMsg,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ];
    setChatLog(newChatLog);
    setIsExecuting(true);

    try {
      // Create or retrieve backend session
      let currentSessionId = sessionId;
      if (!currentSessionId) {
        const sessionRes = await aiService.createOrGetSession();
        currentSessionId =
          sessionRes?.data?.session?.sessionId ||
          sessionRes?.session?.sessionId ||
          `session_${Date.now()}`;
        setSessionId(currentSessionId);
      }

      // Send payload to backend travel orchestrator via aiService
      const response = await aiService.sendMessage(currentSessionId, userMsg);
      const orchestratorResult = response?.data?.result || response?.result || response?.data || response;

      const summary =
        orchestratorResult?.copilotMessage ||
        orchestratorResult?.message ||
        'Updated trip blueprint based on your prompt.';
      const tripData = orchestratorResult?.trip;
      const itinData = orchestratorResult?.itinerary;

      if (tripData) setActiveTrip(tripData);
      if (itinData) setActiveItinerary(itinData);

      if (tripData && onTripGenerated) {
        onTripGenerated(tripData);
      }

      const updatedLog = [
        ...newChatLog,
        {
          sender: 'assistant',
          text: summary,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          metadata: orchestratorResult,
        },
      ];
      setChatLog(updatedLog);

      // Save unauthenticated pending state to localStorage if guest
      if (!isAuthenticated) {
        savePendingTripSession({
          chatLog: updatedLog,
          sessionId: currentSessionId,
          activeTrip: tripData || activeTrip,
          lastPrompt: userMsg,
        });
      }
    } catch (err) {
      console.error('[TripPilotChat Error]:', err);
      const errorLog = [
        ...newChatLog,
        {
          sender: 'assistant',
          text: 'I ran into a temporary issue researching your request. Please retry or adjust your prompt.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ];
      setChatLog(errorLog);
      addToast('AI research request failed. Check server connection.', 'error');
    } finally {
      setIsExecuting(false);
    }
  };

  useEffect(() => {
    if (!autoSendInitialPrompt || !initialPrompt.trim() || autoPromptStarted.current) return;
    const promptKey = `trippilot:sent-destination-prompt:${initialPrompt.trim().toLowerCase()}`;
    try {
      if (window.sessionStorage.getItem(promptKey)) return;
      window.sessionStorage.setItem(promptKey, '1');
    } catch {
      // The ref still prevents duplicate submissions during this mounted page session.
    }
    autoPromptStarted.current = true;
    handleSendMessage(initialPrompt);
  }, [autoSendInitialPrompt, initialPrompt, isExecuting]);

  return (
    <div className={`${isLanding ? 'bg-transparent p-0 shadow-none border-0' : 'bg-white dark:bg-[#25231E] p-5 sm:p-6 rounded-xl shadow-soft border border-[#DED3C2] dark:border-[#3A362F]'} text-[#24231F] dark:text-[#F3EEE3] max-w-4xl mx-auto text-left space-y-4 ${className}`}>
      {/* Workspace Header */}
      {isLanding ? (
        <div className="border-b border-[#DED3C2] pb-4 dark:border-[#3A362F]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B85C3B] dark:text-[#E8A87C]">TripPilot planner</p>
          <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-tight text-[#24231F] dark:text-[#F3EEE3]">Where would you like to go?</h2>
          <p className="mt-1 text-sm leading-5 text-[#6B6257] dark:text-[#C4BCAF]">Start with an Indian destination, dates, travelers, or rupee budget.</p>
        </div>
      ) : (
      <div className="flex items-center justify-between pb-3 border-b border-[#DED3C2] dark:border-[#3A362F]">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-[#F6E7DD] dark:bg-[#6E3320] text-[#B85C3B] dark:text-[#E8A87C]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3] flex items-center gap-2">
              {title}
            </h3>
            <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">India-wide conversational planner - Maintains trip context</p>
          </div>
        </div>

        {!isAuthenticated && (
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-[11px] text-[#9C4A2E] dark:text-[#FFB68C] font-semibold flex items-center gap-1 bg-[#FFEDE5] dark:bg-[#753400]/50 px-2.5 py-1 rounded-md border border-[#D47A45]/30">
              <LogIn className="w-3 h-3" /> Guest session saved locally
            </span>
          </div>
        )}
      </div>
      )}

      {/* Suggested Prompts Strip */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-semibold text-[#8A8173] dark:text-[#9A9184] uppercase tracking-wider block">
          {isLanding ? 'Try a prompt' : 'Suggested prompts'}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(isLanding ? LANDING_PROMPTS : DEFAULT_SUGGESTED_PROMPTS).map((promptText, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(promptText)}
              disabled={isExecuting}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#EFE8DA] dark:bg-[#1F1D19] hover:bg-[#F6E7DD] dark:hover:bg-[#6E3320] text-[#24231F] dark:text-[#F3EEE3] border border-[#DED3C2] dark:border-[#3A362F] hover:border-[#B85C3B] transition-colors duration-150 flex items-center gap-1 text-left"
            >
              <span>{promptText}</span>
            </button>
          ))}
        </div>
      </div>

      {/* One-step planning entry points */}
      {!isLanding && <div className="space-y-1.5">
        <span className="text-[11px] font-semibold text-[#8A8173] dark:text-[#9A9184] uppercase tracking-wider block">
          Start with one thing
        </span>
        <div className="flex flex-wrap gap-1.5">
          {STARTER_ACTIONS.map(({ label, prompt }) => (
            <button
              key={label}
              type="button"
              onClick={() => handleSendMessage(prompt)}
              disabled={isExecuting}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#1F1D19] hover:bg-[#F6E7DD] dark:hover:bg-[#2E2B25] text-[#24231F] dark:text-[#F3EEE3] border border-[#DED3C2] dark:border-[#3A362F] transition-colors duration-150 disabled:opacity-50"
            >
              {label}
            </button>
          ))}
          <Link
            to="/contact"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B85C3B] dark:text-[#E8A87C] border border-[#B85C3B]/30 hover:bg-[#F6E7DD] dark:hover:bg-[#6E3320]/40 transition-colors duration-150"
          >
            Talk to an expert
          </Link>
        </div>
      </div>}

      {/* Chat Stream History */}
      {(!isLanding || chatLog.length > 1) && <div
        ref={chatContainerRef}
        className={`bg-[#F6F1E8] dark:bg-[#1F1D19] border border-[#DED3C2] dark:border-[#3A362F] rounded-xl p-4 overflow-y-auto space-y-4 text-sm ${
          compact ? 'max-h-[280px]' : 'max-h-[400px]'
        }`}
      >
        <AnimatePresence initial={false}>
        {chatLog.map((msg, idx) => {
          if (isLanding && idx === 0) return null;
          const isUser = msg.sender === 'user';
          const meta = msg.metadata;
          const sData = meta?.structuredData;

          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              role="group"
              aria-label={isUser ? 'Your message' : 'TripPilot response'}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs ${
                  isUser
                    ? 'bg-[#24231F] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12]'
                    : 'bg-[#F6E7DD] text-[#B85C3B] dark:bg-[#6E3320] dark:text-[#E8A87C] border border-[#B85C3B]/20'
                }`}
              >
                {isUser ? 'U' : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`p-4 rounded-xl max-w-[88%] leading-relaxed ${
                  isUser
                    ? 'bg-[#24231F] text-white dark:bg-[#233142] dark:text-[#F3EEE3] rounded-tr-sm'
                    : 'bg-white dark:bg-[#25231E] text-[#24231F] dark:text-[#F3EEE3] rounded-tl-sm border border-[#DED3C2] dark:border-[#3A362F] shadow-soft'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.text}</div>

                {/* ACTIVE TRIP GENERATED BADGE & WORKSPACE LINK */}
                {meta?.trip && (
                  <div className="mt-3 p-3 rounded-xl bg-secondary-500/10 border border-secondary-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold text-secondary-600 dark:text-secondary-400 block">
                        Active Trip Blueprint: {meta.trip.title}
                      </span>
                      <span className="text-[10px] text-stone-500">
                        {meta.trip.destinations?.[0]?.name} · {meta.trip.dates?.durationDays || 5} Days ·{' '}
                        {meta.trip.travelers?.count || 2} Travelers
                      </span>
                    </div>
                    <Link to={`/trips/${meta.trip._id}`}>
                      <Button variant="primary" size="sm" icon={ArrowRight}>
                        Open Full Workspace
                      </Button>
                    </Link>
                  </div>
                )}

                {sData?.handoffLinks?.length > 0 && (
                  <div className="mt-3 w-full"><FlightHandoffCard searchParams={sData.searchParams} handoffLinks={sData.handoffLinks} /></div>
                )}

                {/* INLINE HOTEL CARDS */}
                {sData?.hotels?.length > 0 && (
                  <div className="mt-3 space-y-2 w-full">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                      Sample stay estimates, not live availability
                    </p>
                    {sData.hotels.slice(0, 2).map((ht, hIdx) => (
                      <div
                        key={hIdx}
                        className="bg-stone-50 dark:bg-stone-800/80 p-2.5 rounded-xl border border-stone-200 dark:border-stone-700 flex justify-between items-center text-[11px]"
                      >
                        <div>
                          <span className="font-bold text-stone-900 dark:text-white">{ht.name}</span>
                          <span className="text-[9px] text-stone-400 block">{ht.neighborhood || ht.address}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-olive-600 dark:text-olive-400 block">
                            {ht.pricePerNight?.amount || ht.pricePerNight ? `₹${(ht.pricePerNight?.amount || ht.pricePerNight).toLocaleString()}/nt` : 'Price unavailable'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setHandoffModalItem({
                                type: 'Hotel',
                                title: ht.name,
                                provider: ht.providerName || 'Booking.com',
                                price: ht.pricePerNight?.amount || ht.pricePerNight ? `₹${(ht.pricePerNight?.amount || ht.pricePerNight).toLocaleString()}/nt` : 'Price unavailable',
                                bookingUrl: ht.bookingUrl || '',
                              })
                            }
                            className="text-[9px] text-secondary-600 dark:text-secondary-400 font-bold hover:underline"
                          >
                            Book Stay
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* INLINE ROAD TRIP CARD */}
                {sData?.isRoadTrip && (
                  <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] space-y-1">
                    <span className="font-bold text-amber-600 dark:text-amber-400 block">
                      Road Trip Route Overview
                    </span>
                    <span>
                      Total Distance: {sData.totalDistanceKm} km · Driving Time: ~{sData.totalDrivingHours} hrs ·
                      Daily Cap: 350 km
                    </span>
                  </div>
                )}

                <span className="text-[9px] opacity-60 block text-right mt-1.5">{msg.time}</span>
              </div>
            </motion.div>
          );
        })}
        </AnimatePresence>

        {isExecuting && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-2.5 py-2"
          >
            <div className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 bg-stone-900 text-secondary-400 border border-stone-700/80">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            </div>
            <div className="flex-1 max-w-md rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-3.5 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-secondary-700 dark:text-secondary-300">
                  Planning itinerary, routes, and stays...
                </p>
                <span className="inline-flex items-center gap-1">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      className="h-1.5 w-1.5 rounded-sm bg-secondary-500"
                      animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.18 }}
                    />
                  ))}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="h-2.5 w-4/5 rounded shimmer-bar" />
                <div className="h-2.5 w-3/5 rounded shimmer-bar" />
              </div>
            </div>
          </motion.div>
        )}
      </div>}

      {/* Prominent Chat Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className={`${isLanding ? 'flex flex-col gap-2 rounded-xl border border-[#E5DFD5] bg-[#F7F8F5] p-2.5 focus-within:border-[#C96B45] focus-within:bg-white dark:border-stone-700 dark:bg-stone-800/60 dark:focus-within:bg-[#1C1B18] transition-colors duration-200' : 'flex items-center gap-2 pt-1'}`}
      >
        <textarea
          rows={isLanding ? 2 : 1}
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              handleSendMessage();
            }
          }}
          placeholder={isLanding ? 'Example: 5 days in Goa, flying from Ahmedabad, under ₹40,000' : "Ask TripPilot anything... e.g. 'Plan 5 days in Goa' or 'Add Dudhsagar Falls to Day 4'..."}
          className={`${isLanding ? 'w-full resize-none border-0 bg-transparent px-3 py-2 text-sm leading-6' : 'flex-1 rounded-lg border border-[#DED3C2] dark:border-[#3A362F] bg-[#F6F1E8] dark:bg-[#1F1D19] px-4 py-3 text-sm font-medium'} text-[#24231F] dark:text-[#F3EEE3] placeholder-[#8A8173] focus:outline-none focus:ring-1 focus:ring-[#B85C3B]`}
        />
        <Button
          type="submit"
          variant="primary"
          size="md"
          icon={Send}
          disabled={isExecuting || !promptInput.trim()}
          className={`${isLanding ? 'self-end rounded-lg px-5 py-2.5' : 'px-5 py-3'}`}
        >
          {isLanding ? 'Plan this trip' : 'Send'}
        </Button>
      </form>

      {/* Guest Mode Auth Prompt Strip */}
      {!isAuthenticated && chatLog.length > 2 && (
        <div className="p-3 rounded-xl bg-stone-900 text-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs border border-stone-700">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              This conversation is stored on this device. Sign in to save it to your account.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link to="/login">
              <Button variant="accent" size="sm" icon={LogIn}>
                Log In
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="outline" size="sm" icon={UserPlus} className="text-white border-white/40 hover:bg-white/10">
                Register
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Provider Handoff Modal */}
      {handoffModalItem && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 rounded-xl p-6 max-w-md w-full border border-stone-200 dark:border-stone-800 shadow-modal space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100 dark:border-stone-800">
              <span className="text-xs font-bold uppercase text-secondary-600 flex items-center gap-1">
                <ExternalLink className="w-4 h-4" /> Provider Booking Link
              </span>
              <button onClick={() => setHandoffModalItem(null)} className="text-stone-400 hover:text-stone-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <h3 className="text-lg font-bold text-stone-900 dark:text-white">{handoffModalItem.title}</h3>
              <p className="text-xs text-stone-500">Review the provider's current availability and final price before booking.</p>
            </div>
            <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-stone-500">Provider Partner:</span>
                <span className="font-bold text-stone-900 dark:text-white">{handoffModalItem.provider}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Price shown:</span>
                <span className="font-bold text-olive-600">{handoffModalItem.price}</span>
              </div>
            </div>
            <div className="space-y-2">
              {handoffModalItem.bookingUrl ? (
                <a
                  href={handoffModalItem.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  onClick={() => setHandoffModalItem(null)}
                  className="w-full py-2.5 rounded-xl bg-secondary-600 hover:bg-secondary-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition"
                >
                  <span>Continue to {handoffModalItem.provider}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  A booking link is not available for this result. Search the provider directly and confirm its current price and availability.
                </p>
              )}
              <button
                type="button"
                onClick={() => setHandoffModalItem(null)}
                className="w-full py-2 rounded-xl text-xs font-semibold text-stone-500 hover:text-stone-700"
              >
                Return to Conversation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TripPilotChat;
