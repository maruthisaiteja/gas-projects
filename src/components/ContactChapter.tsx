'use client';

import React, { useEffect, useState } from 'react';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import gsaData from '@/data/gsa.json';
import { MagneticButton } from './ScrollChrome';

interface ContactChapterProps {
  preselectedType: string;
}

export const ContactChapter: React.FC<ContactChapterProps> = ({ preselectedType }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [projectType, setProjectType] = useState(gsaData.contactSection.projectTypes[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (preselectedType) {
      setProjectType(preselectedType);
    }
  }, [preselectedType]);

  const buildWhatsappUrl = () => {
    const body = encodeURIComponent(
      `Hello GSA Projects,\nName: ${name.trim() || 'Prospective Client'}\nPhone: ${phone.trim() || 'Not provided'}\nProject Type: ${projectType}\nMessage: ${message.trim() || 'Requesting project consultation'}`
    );
    return `https://wa.me/${gsaData.company.contact.primaryWhatsapp}?text=${body}`;
  };

  const buildMailtoUrl = () => {
    const subject = encodeURIComponent(`Project Inquiry — ${projectType} (${name.trim() || 'Client'})`);
    const body = encodeURIComponent(
      `Name: ${name.trim()}\nPhone: ${phone.trim()}\nProject Type: ${projectType}\n\n${message.trim()}`
    );
    return `mailto:${gsaData.company.contact.emails[0]}?subject=${subject}&body=${body}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusNote('');

    if (!name.trim() || !phone.trim()) {
      setError('Please enter your name and contact phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          projectType,
          message: message.trim(),
        }),
      });
      if (res.ok) {
        setStatusNote('Inquiry validated. Opening WhatsApp project desk...');
      }
    } catch {
      // Non-blocking: WhatsApp deep link still opens immediately
    } finally {
      setSubmitting(false);
    }

    window.open(buildWhatsappUrl(), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col justify-between gap-6 text-[#F3F6EE]">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Office Locations, Phones, Maps, Socials */}
        <div className="space-y-4 lg:col-span-5">
          <div className="glass-panel-dark rounded-2xl p-5">
            <span className="font-mono-label inline-flex items-center gap-2 text-xs text-[#E0B457]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C89B42]" />
              CHAPTER {gsaData.contactSection.chapterLabel} · NIGHT COMMAND
            </span>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#F7F9F4] sm:text-4xl">
              Start a Project{' '}
              <span className="italic font-medium text-[#E8C170]">Conversation</span>
            </h2>
            <p className="mt-2 text-sm text-[#DCE6E0]">{gsaData.contactSection.subtitle}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {gsaData.company.contact.offices.map((office) => (
              <div key={office.id} className="glass-panel-dark rounded-2xl p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E0B457]">
                  <MapPin className="h-3.5 w-3.5 stroke-[1.75]" />
                  <span>{office.name}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#F3F6EE]">{office.address}</p>
                <div className="font-mono-label mt-2 text-[11px] text-[#86EFAC]">{office.phone}</div>
              </div>
            ))}
          </div>

          <div className="glass-panel-dark flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-4 py-3 text-xs text-[#D6DFDA]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#E0B457]" />
              {gsaData.company.hours.weekdays}
            </span>
            <a
              href={gsaData.company.social.maps}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#E0B457] hover:underline"
            >
              <span>Google Maps</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={gsaData.company.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#E0B457] hover:underline"
            >
              <span>{gsaData.company.social.instagramHandle}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Right: Night Glass Contact Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="glass-panel-dark rounded-2xl p-5 sm:p-6 lg:col-span-7"
        >
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="ch7-name" className="font-mono-label block text-[11px] text-[#D6DFDA]">
                NAME / ORGANIZATION *
              </label>
              <input
                id="ch7-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name or company"
                className="mt-1 h-11 w-full rounded-xl border border-white/25 bg-black/35 px-3.5 text-sm text-white placeholder:text-white/45"
              />
            </div>

            <div>
              <label htmlFor="ch7-phone" className="font-mono-label block text-[11px] text-[#D6DFDA]">
                PHONE / WHATSAPP *
              </label>
              <input
                id="ch7-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXX XXXXX"
                className="mt-1 h-11 w-full rounded-xl border border-white/25 bg-black/35 px-3.5 text-sm text-white placeholder:text-white/45"
              />
            </div>
          </div>

          <div className="mt-3.5">
            <label htmlFor="ch7-type" className="font-mono-label block text-[11px] text-[#D6DFDA]">
              PROJECT TYPE
            </label>
            <select
              id="ch7-type"
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-white/25 bg-[#12161C] px-3.5 text-sm text-white"
            >
              {gsaData.contactSection.projectTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3.5">
            <label htmlFor="ch7-msg" className="font-mono-label block text-[11px] text-[#D6DFDA]">
              SITE LOCATION &amp; SCOPE
            </label>
            <textarea
              id="ch7-msg"
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Location in AP, approximate acreage/span, or machinery requirement..."
              className="mt-1 w-full rounded-xl border border-white/25 bg-black/35 p-3 text-sm text-white placeholder:text-white/45"
            />
          </div>

          {error && (
            <p className="mt-3 rounded-lg border border-red-400/50 bg-red-950/60 px-3 py-2 text-xs text-red-100">
              {error}
            </p>
          )}
          {statusNote && (
            <p className="mt-3 rounded-lg border border-emerald-400/40 bg-emerald-950/60 px-3 py-2 text-xs text-emerald-100">
              {statusNote}
            </p>
          )}

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <MagneticButton
              type="submit"
              disabled={submitting}
              className="press-tactile inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#15803D] px-5 text-xs font-semibold text-white hover:bg-[#16A34A] sm:w-auto sm:flex-1"
            >
              <MessageCircle className="h-4 w-4 shrink-0 stroke-[1.75]" />
              <span>{submitting ? 'Sending...' : 'Send via WhatsApp'}</span>
            </MagneticButton>

            <div className="flex gap-2.5">
              <a
                href={buildMailtoUrl()}
                className="press-tactile inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/30 bg-white/10 px-4 text-xs font-medium text-white hover:bg-white/20 sm:flex-initial"
              >
                <Mail className="h-4 w-4 shrink-0 stroke-[1.75]" />
                <span>Email Desk</span>
              </a>

              <a
                href={`tel:${gsaData.company.contact.phones[0].tel}`}
                className="press-tactile inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/30 bg-white/10 px-4 text-xs font-medium text-white hover:bg-white/20"
              >
                <Phone className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" />
                <span>Call</span>
              </a>
            </div>
          </div>
        </form>
      </div>

      {/* Footer with Clean Brand-Only Logo + ISO Certification Line */}
      <footer className="glass-panel-dark flex flex-col items-start justify-between gap-4 rounded-2xl px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-4">
          <img
            src={gsaData.company.logoLight}
            alt="GSA PROJECTS"
            className="h-10 w-auto object-contain"
          />
          <div>
            <p className="text-xs font-medium text-[#F3F6EE]">
              {gsaData.company.certificationLine}
            </p>
            <p className="font-mono-label mt-0.5 text-[11px] text-[#D6DFDA]">
              {gsaData.company.contact.emails.join(' · ')}
            </p>
          </div>
        </div>
        <div className="font-mono-label text-[11px] text-[#D6DFDA]">
          VIJAYAWADA HQ · CHALLAPALLI BRANCH · EST. {gsaData.company.establishedYear}
        </div>
      </footer>
    </div>
  );
};
