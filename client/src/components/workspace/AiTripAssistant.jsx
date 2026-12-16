import React, { useState } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  RefreshCw,
  Zap,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Calendar,
  Compass,
  MapPin,
  Utensils,
  Car,
  FileText,
  Package,
  X,
  Plane,
  Building2,
  Star,
} from 'lucide-react';
import Card from '../common/Card';
import FlightHandoffCard from '../common/FlightHandoffCard';
import Button from '../ui/Button';
import affiliateLinksService from '../../services/affiliateLinksService';

const COMMAND_PRESETS = [
  'Optimize trip under ₹40,000',
  'Add Dudhsagar Falls to Day 5',
  'Make Day 3 less crowded',
  'Replace my hotel',
  'Find a cheaper hotel',
  'Suggest vegetarian restaurants',
  'Change departure city to Mumbai',
  'Add 1 day to my trip',
  'Give me a booking checklist',
];

const AiTripAssistant = ({ tripId, destination, onExecuteCommand }) => {
  const [promptInput, setPromptInput] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [handoffModalItem, setHandoffModalItem] = useState(null);
  const [chatLog, setChatLog] = useState([
    {
      sender: 'assistant',
      text: 'Hello! I am your TripPilot India Travel Agent. Ask me to add Indian spots to any day, replace stays, find nearby vegetarian restaurants, change your departure city, or rebalance your ₹ budget.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const handleSubmit = async (textToRun = null) => {
    const text = textToRun || promptInput;
    if (!text || !text.trim() || isExecuting) return;

    const userMsg = text.trim();
    if (!textToRun) setPromptInput('');

    setChatLog((prev) => [
      ...prev,
      {
        sender: 'user',
        text: userMsg,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    setIsExecuting(true);
    try {
      const response = await onExecuteCommand(userMsg);
      const summary = response?.copilotMessage || response?.message || 'Updated trip blueprint based on your instruction.';

      setChatLog((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: summary,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          metadata: response,
        },
      ]);
    } catch (err) {
      setChatLog((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: 'Error modifying trip context. Please try another prompt.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <Card className="p-5 space-y-4 border border-slate-200 dark:border-slate-800 flex flex-col h-full relative">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary-900 via-teal-700 to-secondary-500 text-white flex items-center justify-center shadow-sm">
            <Bot className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">TripPilot AI Travel Agent</h3>
            <p className="text-[11px] text-slate-500">Conversational trip state controller</p>
          </div>
        </div>
        <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
          Active Trip Memory
        </span>
      </div>

      {/* Preset Command Shortcuts */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
          Agent Command Presets:
        </span>
        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto pr-1">
          {COMMAND_PRESETS.map((cmd, idx) => (
            <button
              key={idx}
              onClick={() => handleSubmit(cmd)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-secondary-50 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition border border-slate-200/60 dark:border-slate-700"
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>

      {/* Message History Stream */}
      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 text-xs min-h-[320px]">
        {chatLog.map((msg, index) => {
          const isUser = msg.sender === 'user';
          const meta = msg.metadata;
          const sData = meta?.structuredData;

          return (
            <div
              key={index}
              className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`p-3.5 rounded-2xl max-w-[90%] leading-relaxed ${isUser
                    ? 'bg-secondary-600 text-white rounded-tr-none shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none border border-slate-200/50 dark:border-slate-700/50 shadow-sm'
                  }`}
              >
                <div className="whitespace-pre-wrap">{msg.text}</div>

                {sData?.handoffLinks?.length > 0 && (
                  <div className="mt-3 w-full"><FlightHandoffCard searchParams={sData.searchParams} handoffLinks={sData.handoffLinks} /></div>
                )}

                {/* 2. HOTEL CARDS */}
                {sData?.hotels?.length > 0 && (
                  <div className="mt-3 space-y-2 w-full">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Neighborhood Hotel Fit Score</p>
                    {sData.hotels.slice(0, 3).map((hotel, idx) => (
                      <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 rounded-xl flex flex-col gap-2 shadow-sm">
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <span className="font-bold text-[12px] text-slate-900 dark:text-white flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5 text-secondary-500" />
                              {hotel.name}
                            </span>
                            <span className="text-[10px] text-slate-500">{hotel.neighborhood || hotel.address || 'India Directory'}</span>
                          </div>
                          <div className="flex flex-col items-end">
                            <span className="font-black text-emerald-600 dark:text-emerald-400 text-xs">
                              {hotel.pricePerNight?.amount
                                ? `~₹${Number(hotel.pricePerNight.amount).toLocaleString('en-IN')}/night`
                                : hotel.pricePerNight > 0
                                  ? `~₹${Number(hotel.pricePerNight).toLocaleString('en-IN')}/night`
                                  : 'Check live rate'}
                            </span>
                            {hotel.hotelFit?.fitScore && (
                              <span className="text-[9px] text-blue-600 font-bold border border-blue-200 bg-blue-50 px-1.5 py-0.5 rounded mt-0.5">Fit Score: {hotel.hotelFit.fitScore}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
                          <span>{hotel.rating ? `Rating ${hotel.rating}/5` : hotel.providerName || 'Directory listing'}</span>
                          {hotel.bookingUrl ? (
                            <a
                              href={hotel.bookingUrl}
                              target="_blank"
                              rel="noopener noreferrer sponsored"
                              className="text-secondary-600 dark:text-secondary-400 font-bold hover:underline flex items-center gap-1"
                            >
                              <span>Compare Rates</span> <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setHandoffModalItem({ type: 'Hotel', title: hotel.name, provider: hotel.providerName || 'Booking.com', price: 'Check live tariff in INR' })}
                              className="text-secondary-600 dark:text-secondary-400 font-bold hover:underline flex items-center gap-1"
                            >
                              <span>Provider Handoff</span> <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 3. RESTAURANT CARDS */}
                {sData?.restaurants?.length > 0 && (
                  <div className="mt-3 space-y-2 w-full">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <Utensils className="w-3 h-3 text-amber-500" /> Nearby Indian Restaurants
                    </p>
                    {sData.restaurants.slice(0, 5).map((rest, idx) => (
                      <div key={rest.restaurantId || idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl flex items-center justify-between gap-2.5 shadow-sm">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {rest.imageUrl && (
                            <img
                              src={rest.imageUrl.startsWith('/api/') ? rest.imageUrl : `/api/images/proxy?url=${encodeURIComponent(rest.imageUrl)}`}
                              alt={rest.name}
                              className="h-11 w-11 rounded-lg object-cover shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <span className="font-bold text-[11px] text-slate-900 dark:text-white flex items-center gap-1 truncate">
                              {rest.name}
                            </span>
                            <p className="text-[10px] text-slate-500 truncate">
                              {rest.cuisine}{rest.vegetarianFriendly ? ' · Vegetarian' : ''}{rest.distanceKm !== null && rest.distanceKm !== undefined ? ` · ${rest.distanceKm} km` : ''}
                            </p>
                            {rest.priceRange && <p className="text-[9px] text-slate-400 truncate">{rest.priceRange}</p>}
                          </div>
                        </div>
                        <div className="flex flex-col items-end shrink-0">
                          {rest.rating && (
                            <span className="font-bold text-amber-600 text-[10px] inline-flex items-center gap-0.5">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> {rest.rating}
                            </span>
                          )}
                          {rest.mapUrl && (
                            <a href={rest.mapUrl} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-[#16A6A1] hover:underline">
                              Map
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 4. ROAD TRIP CARD */}
                {sData?.isRoadTrip && (
                  <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400 text-xs">
                      <Car className="w-4 h-4" /> Road Trip Telemetry
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-700 dark:text-slate-300">
                      <div>Total Distance: <b>{sData.totalDistanceKm} km</b></div>
                      <div>Total Driving: <b>~{sData.totalDrivingHours} hrs</b></div>
                      <div>Fuel Estimate: <b>₹{sData.fuelEstimateCost}</b></div>
                      <div>Tolls Estimate: <b>₹{sData.tollEstimateCost || 850}</b></div>
                    </div>
                  </div>
                )}

                {/* 5. BOOKING CHECKLIST */}
                {sData?.bookingChecklist?.length > 0 && (
                  <div className="mt-3 space-y-1.5 w-full bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <FileText className="w-3 h-3 text-secondary-500" /> Booking Requirements Checklist
                    </p>
                    {sData.bookingChecklist.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[11px] py-1 border-b border-slate-100 dark:border-slate-800 last:border-0">
                        <span className="flex items-center gap-2">
                          <span className={item.status === 'booked' ? 'text-emerald-500 font-bold' : 'text-amber-500'}>
                            {item.status === 'booked' ? '✓' : '○'}
                          </span>
                          <span>{item.item}</span>
                        </span>
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${item.status === 'booked' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* 6. TRAVEL REQUIREMENTS */}
                {sData?.travelRequirements && (
                  <div className="mt-3 space-y-2 w-full bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-[10px] text-slate-700 dark:text-slate-300">
                    <p className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-600" /> Entry & Requirement Summary
                    </p>
                    <p><b>Visa:</b> {sData.travelRequirements.visa}</p>
                    <p><b>Passport:</b> {sData.travelRequirements.passportValidity}</p>
                    <p><b>Currency:</b> {sData.travelRequirements.currencyAdvice}</p>
                    <p><b>Power Adapter:</b> {sData.travelRequirements.plugAdapter}</p>
                  </div>
                )}

                {/* 7. PACKING LIST */}
                {sData?.packingList?.length > 0 && (
                  <div className="mt-3 space-y-2 w-full bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-[10px]">
                    <p className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-teal-600" /> Trip Packing Blueprint
                    </p>
                    {sData.packingList.map((cat, idx) => (
                      <div key={idx} className="space-y-1">
                        <span className="font-bold text-secondary-600 dark:text-secondary-400 block">{cat.category}</span>
                        <div className="flex flex-wrap gap-1">
                          {cat.items.map((item, i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {item.packed ? '✓' : '○'} {item.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <span className="text-[10px] opacity-60 block text-right mt-1.5">{msg.time}</span>
              </div>
            </div>
          );
        })}
        {isExecuting && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-secondary-500" />
            <span>Updating persistent trip state...</span>
          </div>
        )}
      </div>

      {/* Command Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
        className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2"
      >
        <input
          type="text"
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          placeholder="Ask TripPilot anything... e.g. 'Make it cheaper' or 'Add Kyoto'..."
          className="flex-1 px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-secondary-500"
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          icon={Send}
          disabled={isExecuting || !promptInput.trim()}
        >
          Send
        </Button>
      </form>

      {/* Provider Handoff Modal */}
      {handoffModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold uppercase text-secondary-600 flex items-center gap-1">
                <ExternalLink className="w-4 h-4" /> Live Provider Handoff
              </span>
              <button onClick={() => setHandoffModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{handoffModalItem.title}</h3>
              <p className="text-xs text-slate-500">Live price check via provider integration</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Provider Partner:</span>
                <span className="font-bold text-slate-900 dark:text-white">{handoffModalItem.provider}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Estimated Price:</span>
                <span className="font-bold text-emerald-600">{handoffModalItem.price}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Context Status:</span>
                <span className="font-bold text-blue-600">Trip Context Preserved ✓</span>
              </div>
            </div>
            <div className="space-y-2">
              <a
                href={affiliateLinksService.getHotelRedirectUrl(destination || 'your destination')}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={() => setHandoffModalItem(null)}
                className="w-full py-2.5 rounded-xl bg-secondary-600 hover:bg-secondary-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition"
              >
                <span>Proceed to {handoffModalItem.provider}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={() => setHandoffModalItem(null)}
                className="w-full py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Return to Trip Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};

export default AiTripAssistant;

