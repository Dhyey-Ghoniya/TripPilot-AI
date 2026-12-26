import React, { useState } from 'react';
import Card from '../../components/common/Card';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Button from '../../components/ui/Button';
import { Mail, Send, CheckCircle2, MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';
import { Reveal } from '../../components/common/MotionPrimitives';

const Contact = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSent(true);
  };

  return (
    <div className="relative overflow-hidden bg-[#F6F1E8] dark:bg-[#171613]">
      <div className="pointer-events-none absolute inset-0 bg-editorial-grid opacity-60" aria-hidden="true" />
      <div className="relative max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-8">
        <Reveal className="text-center space-y-3" y={14}>
          <span className="section-kicker">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Contact Desk
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
            Contact TripPilot AI Team
          </h1>
          <p className="text-[#6B6257] dark:text-[#C4BCAF] text-sm sm:text-base max-w-xl mx-auto">
            Questions about planning routes across India, destination data accuracy, or collaboration tools? Send us a note.
          </p>
        </Reveal>

        <Reveal delay={120} y={18}>
          <Card className="p-6 sm:p-8 shadow-card">
            {sent ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="py-8 text-center space-y-3"
              >
                <div className="w-12 h-12 mx-auto rounded-xl bg-[#F6E7DD] dark:bg-[#B85C3B]/25 text-[#B85C3B] dark:text-[#E8A87C] flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="font-headline text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3]">Message Prepared</h2>
                <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF] max-w-md mx-auto">
                  Thank you, {name}. Your inquiry has been noted for our India travel desk.
                </p>
                <Button variant="outline" size="sm" onClick={() => { setSent(false); setMessage(''); }}>
                  Send another note
                </Button>
              </motion.div>
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit}>
                <Input
                  label="Your Name"
                  placeholder="Aarav Mehta"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@example.in"
                  icon={Mail}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Textarea
                  label="Message"
                  placeholder="Tell us how we can help..."
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
                <Button type="submit" variant="primary" size="md" icon={Send} className="w-full">
                  Send Message
                </Button>
              </form>
            )}
          </Card>
        </Reveal>
      </div>
    </div>
  );
};

export default Contact;
