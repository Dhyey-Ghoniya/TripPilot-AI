import React, { useState } from 'react';
import Card from '../../components/common/Card';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Button from '../../components/ui/Button';
import { Mail, Send, CheckCircle2 } from 'lucide-react';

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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-8">
      <div className="text-center space-y-3">
        <span className="section-kicker">Contact Desk</span>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
          Contact TripPilot AI Team
        </h1>
        <p className="text-[#57534E] dark:text-[#C4C6CC] text-sm sm:text-base max-w-xl mx-auto">
          Questions about planning routes across India, destination data accuracy, or collaboration tools? Send us a note.
        </p>
      </div>

      <Card className="p-6 sm:p-8">
        {sent ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-lg bg-[#E6F4F3] dark:bg-[#00504F] text-[#226867] dark:text-[#90D2D0] flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-headline text-lg font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">Message Prepared</h2>
            <p className="text-sm text-[#57534E] dark:text-[#C4C6CC] max-w-md mx-auto">
              Thank you, {name}. Your inquiry has been noted for our India travel desk.
            </p>
            <Button variant="outline" size="sm" onClick={() => { setSent(false); setMessage(''); }}>
              Send another note
            </Button>
          </div>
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
    </div>
  );
};

export default Contact;
