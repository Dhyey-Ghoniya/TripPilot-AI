import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Send,
  Compass,
  MapPin,
  Calendar,
  Users,
  Wallet,
  Plane,
  CheckCircle2,
  Clock,
  Zap,
  ArrowRight,
  Bot,
  User as UserIcon,
  RefreshCw,
  Layers,
  ChevronRight,
  HelpCircle,
  Eye,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import aiService from '../../services/aiService';
import tripService from '../../services/tripService';
import BrandLogo from '../../components/common/BrandLogo';
import ActivityPhoto from '../../components/common/ActivityPhoto';
import { cleanDestinationName } from '../../utils/activityImageResolver';
import { savePendingTripSession } from '../../utils/pendingTripStorage';

const PRESET_PROMPTS = [
  'Plan a 7-day trip from Ahmedabad to Goa for 2 people under ₹40,000.',
  'Plan a 4-day trip from Ahmedabad to Jaipur for 2 people.',
  'Plan a 5-day trip from Surat to Tirthan Valley for 2.',
  'Plan a 4-day trip from Mumbai to Gokarna under ₹25,000.',
  'Plan a trip to Ziro Valley, Arunachal Pradesh.',
];

const AiPlanner = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToast } = useToast();

  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedParams, setExtractedParams] = useState({});
  const [destinationContext, setDestinationContext] = useState(null);
  const [generatedTrip, setGeneratedTrip] = useState(null);
  const [generatedItinerary, setGeneratedItinerary] = useState(null);
  const [planningStage, setPlanningStage] = useState(0); // 0: Idle, 1: Extracting, 2: Resolving, 3: Synthesizing, 4: Done

  const chatContainerRef = useRef(null);

  // Initialize AI session on mount
  useEffect(() => {
    const initSession = async () => {
      try {
        const response = await aiService.createOrGetSession();
        if (response?.data?.session) {
          setSessionId(response.data.session.sessionId);
          setMessages(response.data.session.messages || []);
        }
      } catch (err) {
        console.error('[AiPlanner Session Init Error]:', err);
      }
    };
    initSession();
  }, []);

  // Auto scroll chat transcript container only (never scroll the main window)
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isProcessing]);

  const handleSendMessage = async (customText = null) => {
    const textToSend = customText || inputPrompt;
    if (!textToSend || !textToSend.trim() || isProcessing) return;

    const userMessageText = textToSend.trim();
    if (!customText) setInputPrompt('');

    // Optimistically add user message
    const tempUserMessage = {
      sender: 'user',
      content: userMessageText,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMessage]);
    setIsProcessing(true);

    // Telemetry progress stages animation
    setPlanningStage(1);
    const stageTimer1 = setTimeout(() => setPlanningStage(2), 600);
    const stageTimer2 = setTimeout(() => setPlanningStage(3), 1200);

    try {
      let activeSessionId = sessionId;
      if (!activeSessionId) {
        const sessionRes = await aiService.createOrGetSession();
        activeSessionId = sessionRes.data.session.sessionId;
        setSessionId(activeSessionId);
      }

      const response = await aiService.sendMessage(activeSessionId, userMessageText);

      clearTimeout(stageTimer1);
      clearTimeout(stageTimer2);
      setPlanningStage(4);

      if (response && response.data) {
        const { session, result } = response.data;
        if (session && session.messages) {
          setMessages(session.messages);
        }

        if (result) {
          if (result.extractedParams) setExtractedParams(result.extractedParams);
          if (result.destinationContext) setDestinationContext(result.destinationContext);
          if (result.trip) setGeneratedTrip(result.trip);
          if (result.itinerary) setGeneratedItinerary(result.itinerary);

          if (result.isComplete && result.trip) {
            addToast(`Synthesized ${result.trip.title}!`, 'success');
          }
        }
      }
    } catch (err) {
      console.error('[AiPlanner Message Error]:', err);
      addToast('Error processing prompt. Please try again.', 'error');
      setPlanningStage(0);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveOrViewTrip = () => {
    const targetId = generatedTrip?._id;

    if (isAuthenticated) {
      if (targetId) {
        addToast('Opening full trip workspace!', 'success');
        navigate(`/trips/${targetId}`);
      } else {
        navigate('/my-trips');
      }
    } else {
      if (targetId) {
        const lastUserMessage = [...messages].reverse().find((message) => message.sender === 'user');
        savePendingTripSession({
          activeTrip: generatedTrip,
          sessionId,
          chatLog: messages,
          lastPrompt: lastUserMessage?.content || '',
        });
        addToast('Please sign in to save and customize your trip blueprint.', 'info');
        navigate('/login', { state: { from: { pathname: `/trips/${targetId}` } } });
      } else {
        navigate('/login');
      }
    }
  };

  return (
    <div className="page-shell space-y-8 pb-16 pt-8 animate-fadeUp">
      {/* Header Banner */}
      <div className="space-y-3">
        <p className="section-kicker">
          <Sparkles className="w-3.5 h-3.5" />
          Chat planner
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#24231F] dark:text-[#F3EEE3] tracking-tight">
          Plan a trip in plain language
        </h1>
        <p className="text-sm sm:text-base text-[#6B6257] dark:text-[#C4BCAF] max-w-2xl leading-relaxed">
          Send destination, days, travelers, and budget. The planner extracts those details and builds a day-by-day itinerary you can open in the workspace.
        </p>
      </div>

      {/* Quick Prompt Presets */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-[#6B6257] dark:text-[#9A9184] uppercase tracking-wider block">
          Try Quick Prompt Presets:
        </span>
        <div className="flex flex-wrap gap-2">
          {PRESET_PROMPTS.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(preset)}
              className="px-3.5 py-2 rounded-xl bg-[#EFE8DA] dark:bg-[#2E2B25] hover:bg-[#F6E7DD] dark:hover:bg-[#2E2B25] text-xs font-semibold text-[#24231F] dark:text-[#C4BCAF] border border-[#DED3C2] dark:border-[#3A362F] transition flex items-center gap-1.5"
            >
              <span>{preset}</span>
              <ArrowRight className="w-3 h-3 text-[#B85C3B] dark:text-[#E8A87C]" />
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Conversational Copilot Chat (7 cols) */}
        <div className="lg:col-span-7 space-y-4 flex flex-col h-[650px]">
          <Card className="flex-1 flex flex-col p-6 space-y-4 overflow-hidden border border-[#DED3C2] dark:border-[#443F37]">
            {/* Chat Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#DED3C2] dark:border-[#3A362F]">
              <div className="flex items-center gap-2.5">
                <BrandLogo size="sm" to={null} />
                <div>
                  <h3 className="text-sm font-bold text-[#24231F] dark:text-[#F3EEE3]">TripPilot Agent</h3>
                  <p className="text-[11px] text-olive-500 font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-lg bg-olive-500 animate-pulse" />
                    Active Copilot Engine
                  </p>
                </div>
              </div>
              {planningStage > 0 && planningStage < 4 && (
                <div className="flex items-center gap-2 text-xs text-[#B85C3B] dark:text-[#E8A87C] font-bold bg-[#B85C3B]/10 px-3 py-1 rounded-md">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Synthesizing...</span>
                </div>
              )}
            </div>

            {/* Chat Transcript Stream */}
            <div ref={chatContainerRef} className="flex-1 overflow-y-auto space-y-4 pr-2">
              {messages.map((msg, index) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={index}
                    className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
                  >
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                        isUser
                          ? 'bg-[#B85C3B] text-white'
                          : 'bg-primary-900 text-white'
                      }`}
                    >
                      {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                    <div
                      className={`max-w-[82%] p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                        isUser
                          ? 'bg-[#B85C3B] text-white rounded-tr-none'
                          : 'bg-[#EFE8DA] dark:bg-[#2E2B25] text-[#24231F] dark:text-[#F3EEE3] rounded-tl-none border border-[#DED3C2] dark:border-[#3A362F]/50 dark:border-white/15/50'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.content}</p>

                      {/* Attached Metadata Preview Badge */}
                      {msg.metadata?.destinationContext && (
                        <div className="mt-3 p-3 rounded-xl bg-[#24231F] text-white space-y-1 text-xs">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#B85C3B] dark:text-[#E8A87C] block">
                            Resolved Context
                          </span>
                          <p className="font-bold">{msg.metadata.destinationContext.name}, {msg.metadata.destinationContext.country}</p>
                          <p className="text-[11px] text-stone-300 line-clamp-2">
                            {msg.metadata.destinationContext.description}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isProcessing && (
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-xl bg-primary-900 text-white flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="p-3.5 rounded-2xl rounded-tl-none bg-[#EFE8DA] dark:bg-[#2E2B25] text-xs text-[#6B6257] dark:text-[#9A9184] flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#B85C3B] dark:text-[#E8A87C]" />
                    <span>Processing parameters and resolving destination context...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="pt-3 border-t border-[#DED3C2] dark:border-[#3A362F] flex gap-2"
            >
              <input
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                placeholder="Ask TripPilot India (e.g. 'Plan a 7-day trip from Ahmedabad to Goa under ₹40,000')..."
                className="flex-1 px-4 py-3 text-xs sm:text-sm rounded-xl bg-[#F6F1E8] dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] text-[#24231F] dark:text-[#F3EEE3] focus:outline-none focus:ring-2 focus:ring-secondary-500"
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                icon={Send}
                disabled={isProcessing || !inputPrompt.trim()}
              >
                Send
              </Button>
            </form>
          </Card>
        </div>

        {/* Right Column: Live Telemetry, Extracted Params & Blueprint Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Planning Pipeline Progress */}
          <Card className="p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6257] dark:text-[#9A9184] flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C]" />
              AI Planning Telemetry
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#24231F] dark:text-[#C4BCAF]">1. Parse Prompt</span>
                {planningStage >= 1 ? (
                  <span className="text-olive-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Parsed
                  </span>
                ) : (
                  <span className="text-[#8A8173] dark:text-[#9A9184]">Pending</span>
                )}
              </div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#24231F] dark:text-[#C4BCAF]">2. Destination Resolver</span>
                {planningStage >= 2 ? (
                  <span className="text-olive-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                  </span>
                ) : (
                  <span className="text-[#8A8173] dark:text-[#9A9184]">Pending</span>
                )}
              </div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#24231F] dark:text-[#C4BCAF]">3. Synthesize Itinerary</span>
                {planningStage >= 3 ? (
                  <span className="text-olive-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Synthesized
                  </span>
                ) : (
                  <span className="text-[#8A8173] dark:text-[#9A9184]">Pending</span>
                )}
              </div>
            </div>
          </Card>

          {/* Extracted Parameters Card */}
          {extractedParams && Object.keys(extractedParams).length > 0 && (
            <Card className="p-6 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6257] dark:text-[#9A9184] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C]" />
                Extracted Parameters
              </h3>
              <div className="flex flex-wrap gap-2 text-xs">
                {extractedParams.destination && (
                  <Badge variant="secondary" size="md">
                    Destination: {extractedParams.destination}
                  </Badge>
                )}
                {extractedParams.origin && (
                  <Badge variant="secondary" size="md">
                    Origin: {extractedParams.origin}
                  </Badge>
                )}
                {extractedParams.durationDays && (
                  <Badge variant="accent" size="md">
                    {extractedParams.durationDays} Days
                  </Badge>
                )}
                {extractedParams.travelersCount && (
                  <Badge variant="neutral" size="md">
                    {extractedParams.travelersCount} Traveler(s)
                  </Badge>
                )}
                {extractedParams.budget && (
                  <Badge variant="emerald" size="md">
                    Budget: {extractedParams.currency || '₹'}
                    {extractedParams.budget.toLocaleString()}
                  </Badge>
                )}
              </div>
            </Card>
          )}

          {/* Generated Trip Blueprint Preview */}
          {generatedTrip ? (
            <Card className="p-6 bg-[#24231F] text-white border border-[#3A362F] space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#3A362F]">
                <span className="text-xs font-bold uppercase tracking-wider text-olive-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Trip Blueprint Synthesized
                </span>
                <Badge variant="accent" size="sm">
                  {generatedTrip.destination?.name}
                </Badge>
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-black">{generatedTrip.title}</h3>
                <p className="text-xs text-[#8A8173] dark:text-[#9A9184]">
                  Origin: {generatedTrip.origin?.name || 'Ahmedabad'} · Duration:{' '}
                  {generatedTrip.dates?.durationDays} Days
                </p>
              </div>

              {/* Itinerary Days Breakdown with Authentic Activity Photos */}
              {generatedItinerary && (
                <div className="space-y-3 pt-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-300 block">
                    Day-by-Day Itinerary Blueprint:
                  </span>
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {generatedItinerary.days?.map((day) => {
                      const firstAct = day.activities?.[0] || {};
                      const destRaw = generatedTrip.destinations?.[0]?.name || generatedTrip.destination?.name || 'Bangalore';
                      const cleanDest = cleanDestinationName(destRaw);

                      const cleanTheme = (day.theme || `Day ${day.dayNumber}`).replace(/Plan \d+ days in/gi, '').trim();
                      const cleanActivity = (firstAct.activity || day.summary || 'Explore regional landmarks & local dining').replace(/Plan \d+ days in/gi, '').trim();
                      const cleanLocation = cleanDestinationName(firstAct.location || cleanDest);

                      return (
                        <div
                          key={day.dayNumber}
                          className="rounded-2xl bg-[#2E2B25] border border-[#3A362F] overflow-hidden shadow-lg space-y-0 flex flex-col sm:flex-row"
                        >
                          <ActivityPhoto
                            activity={firstAct}
                            destination={cleanDest}
                            tripId={generatedTrip._id}
                            activityKey={`day-${day.dayNumber}`}
                            className="h-32 w-full object-cover sm:h-32 sm:w-36"
                          />
                          <div className="p-3.5 flex-1 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-[#B85C3B] dark:text-[#E8A87C]">
                                Day {day.dayNumber}: {cleanTheme}
                              </span>
                              <span className="text-[11px] text-olive-400 font-bold bg-olive-950/60 px-2 py-0.5 rounded-md border border-olive-800/50">
                                ₹{day.estimatedDayCost?.toLocaleString() || '1,500'}
                              </span>
                            </div>

                            <p className="text-[11px] text-stone-200 font-medium leading-relaxed">
                              {cleanActivity}
                            </p>

                            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                              <span className="px-2 py-0.5 rounded-lg bg-[#2E2B25] text-[#C4BCAF] font-semibold flex items-center gap-1">
                                {cleanLocation}
                              </span>
                              {firstAct.transportModeToNext && (
                                <span className="px-2 py-0.5 rounded-lg bg-[#B85C3B]/25 text-[#E8A87C] font-semibold border border-[#E8A87C]/25">
                                  {firstAct.transportModeToNext}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <Button
                variant="accent"
                size="lg"
                icon={Eye}
                onClick={handleSaveOrViewTrip}
                className="w-full bg-[#D47A45] hover:bg-[#B85C3B] text-white font-bold text-sm"
              >
                {isAuthenticated ? 'Open Full Trip Workspace ' : 'Sign In to Save Blueprint '}
              </Button>
            </Card>
          ) : (
            <Card className="p-8 text-center space-y-3 bg-[#F6F1E8] dark:bg-[#1F1D19] border-dashed border-2 border-[#DED3C2] dark:border-[#443F37]">
              <Compass className="w-8 h-8 text-[#8A8173] dark:text-[#9A9184] mx-auto" />
              <h4 className="text-sm font-bold text-[#24231F] dark:text-[#C4BCAF]">
                No Trip Blueprint Generated Yet
              </h4>
              <p className="text-xs text-[#6B6257] dark:text-[#9A9184]">
                Type a travel query or click a quick prompt preset above to start synthesizing!
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default AiPlanner;
