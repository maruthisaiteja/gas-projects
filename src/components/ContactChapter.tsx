'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import gsaData from '@/data/gsa.json';

interface ContactChapterProps {
  preselectedType?: string;
}

export const ContactChapter: React.FC<ContactChapterProps> = ({ preselectedType }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [projectType, setProjectType] = useState(
    preselectedType || gsaData.contactSection.projectTypes[0]
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; phone?: string }>({});
  const [status, setStatus] = useState<{
    type: 'idle' | 'success' | 'error';
    text: string;
    whatsappHref?: string;
  }>({ type: 'idle', text: '' });

  useEffect(() => {
    if (preselectedType && gsaData.contactSection.projectTypes.includes(preselectedType)) {
      setProjectType(preselectedType);
    }
  }, [preselectedType]);

  const buildWhatsappUrl = () => {
    const text = [
      `Hello GSA PROJECTS,`,
      `Name: ${name || 'Prospective Client'}`,
      `Phone: ${phone || 'Not provided'}`,
      `Project Type: ${projectType}`,
      `Message: ${message || 'Requesting project quotation & consultation.'}`,
    ].join('\n');
    return `https://wa.me/${gsaData.company.contact.primaryWhatsapp}?text=${encodeURIComponent(text)}`;
  };

  const buildMailtoUrl = () => {
    const subject = `Project Inquiry: ${projectType} — ${name || 'GSA Projects Website'}`;
    const body = [
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Project Type: ${projectType}`,
      ``,
      `Details:`,
      message,
    ].join('\n');
    return `mailto:${gsaData.company.contact.emails[0]}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { name?: string; phone?: string } = {};
    if (!name.trim()) {
      errors.name = 'Enter your name or organization.';
    }
    const digits = phone.replace(/\D/g, '');
    if (!phone.trim() || digits.length < 7) {
      errors.phone = 'Enter a valid 7+ digit phone or WhatsApp number.';
    }

    if (errors.name || errors.phone) {
      setFieldErrors(errors);
      setStatus({
        type: 'error',
        text: 'Please complete the highlighted required fields before sending.',
      });
      return;
    }

    setFieldErrors({});
    const waHref = buildWhatsappUrl();
    setSubmitting(true);
    setStatus({ type: 'idle', text: '' });

    // Open WhatsApp synchronously on user gesture so popup blockers don't drop it
    const opened = window.open(waHref, '_blank', 'noopener,noreferrer');

    try {
      const res = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, projectType, message }),
      });

      if (!res.ok) {
        setStatus({
          type: 'error',
          text: 'Server log was unavailable, but you can continue directly on WhatsApp below.',
          whatsappHref: waHref,
        });
      } else {
        setStatus({
          type: 'success',
          text: opened
            ? 'Inquiry logged and WhatsApp project brief opened.'
            : 'Inquiry logged. Use the direct WhatsApp link below if a popup was blocked.',
          whatsappHref: waHref,
        });
      }
    } catch {
      setStatus({
        type: 'error',
        text: 'Network error while logging inquiry. Use the direct WhatsApp or Email option below.',
        whatsappHref: waHref,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col justify-between gap-4 text-[#F3F6EE] xl:gap-5 xl:pr-20">
      <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch lg:gap-5">
        {/* Left: Consolidated Architectural Studio Panel */}
        <div className="glass-panel-dark flex flex-col justify-between rounded-2xl p-5 lg:col-span-5 lg:p-5">
          <div>
            <span className="font-mono-label inline-flex items-center gap-2 text-xs font-medium text-[#E0B457]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C89B42]" />
              CHAPTER {gsaData.contactSection.chapterLabel} · PROJECT DESK &amp; DISPATCH
            </span>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#F7F9F4] xl:text-4xl">
              Start a Project{' '}
              <span className="italic font-medium text-[#E8C170]">Conversation</span>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#DCE6E0]">
              {gsaData.contactSection.subtitle}
            </p>
          </div>

          <div className="mt-4 space-y-3 border-t border-white/12 pt-4">
            {gsaData.company.contact.offices.map((office) => (
              <div key={office.id} className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E8C170]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 stroke-[2]" />
                  <span>{office.name}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#E6EEE9]">{office.address}</p>
                <a
                  href={`tel:${office.phone.replace(/\s+/g, '')}`}
                  className="font-mono-label inline-flex min-h-[38px] items-center text-xs font-semibold text-[#86EFAC] hover:underline"
                >
                  {office.phone}
                </a>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/12 pt-3 text-xs text-[#D6DFDA]">
            <span className="inline-flex min-h-[40px] items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#E0B457] stroke-[1.75]" />
              {gsaData.company.hours.weekdays}
            </span>
            <a
              href={gsaData.company.social.maps}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1 text-[#E8C170] hover:underline"
            >
              <span>Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5 stroke-[1.75]" />
            </a>
            <a
              href={gsaData.company.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1 text-[#E8C170] hover:underline"
            >
              <span>{gsaData.company.social.instagramHandle}</span>
              <ExternalLink className="h-3.5 w-3.5 stroke-[1.75]" />
            </a>
          </div>
        </div>

        {/* Right: OriginKit-Styled Architectural Night Contact Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="glass-panel-dark flex flex-col justify-between rounded-2xl p-5 lg:col-span-7 lg:p-5"
        >
          <div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ch7-name"
                  className="font-mono-label block text-xs font-medium text-[#E6EEE9]"
                >
                  Name / Organization <span className="text-[#E0B457]">*</span>
                </label>
                <input
                  id="ch7-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                  }}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'ch7-name-error' : undefined}
                  placeholder="Your name or company"
                  className={`mt-1.5 h-11 w-full rounded-xl border bg-black/40 px-3.5 text-sm text-white placeholder:text-white/45 transition-colors ${
                    fieldErrors.name
                      ? 'border-red-400 focus:border-red-300'
                      : 'border-white/22 focus:border-[#C89B42]'
                  }`}
                />
                {fieldErrors.name && (
                  <p id="ch7-name-error" role="alert" className="mt-1 text-xs text-red-300">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="ch7-phone"
                  className="font-mono-label block text-xs font-medium text-[#E6EEE9]"
                >
                  Phone / WhatsApp <span className="text-[#E0B457]">*</span>
                </label>
                <input
                  id="ch7-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? 'ch7-phone-error' : undefined}
                  placeholder="+91 98XXX XXXXX"
                  className={`mt-1.5 h-11 w-full rounded-xl border bg-black/40 px-3.5 text-sm text-white placeholder:text-white/45 transition-colors ${
                    fieldErrors.phone
                      ? 'border-red-400 focus:border-red-300'
                      : 'border-white/22 focus:border-[#C89B42]'
                  }`}
                />
                {fieldErrors.phone && (
                  <p id="ch7-phone-error" role="alert" className="mt-1 text-xs text-red-300">
                    {fieldErrors.phone}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="ch7-type"
                className="font-mono-label block text-xs font-medium text-[#E6EEE9]"
              >
                Project Type
              </label>
              <select
                id="ch7-type"
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-white/22 bg-[#12161E] px-3.5 text-sm text-white transition-colors focus:border-[#C89B42]"
              >
                {gsaData.contactSection.projectTypes.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#12161E] text-white">
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4">
              <label
                htmlFor="ch7-msg"
                className="font-mono-label block text-xs font-medium text-[#E6EEE9]"
              >
                Site Location &amp; Scope
              </label>
              <textarea
                id="ch7-msg"
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Location in Andhra Pradesh, approximate acreage/span, or machinery requirement..."
                className="dark-scrollbar mt-1.5 min-h-[76px] w-full rounded-xl border border-white/22 bg-black/40 px-3.5 py-2 text-sm text-white placeholder:text-white/45 transition-colors focus:border-[#C89B42] xl:min-h-[96px]"
              />
            </div>

            {status.type !== 'idle' && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  status.type === 'error'
                    ? 'border-red-400/50 bg-red-950/55 text-red-100'
                    : 'border-emerald-400/50 bg-emerald-950/55 text-emerald-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  {status.type === 'error' ? (
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-300" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  )}
                  <span>{status.text}</span>
                </span>
                {status.whatsappHref && (
                  <a
                    href={status.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-semibold text-white hover:bg-white/20"
                  >
                    <span>Open WhatsApp</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={submitting}
              className="press-tactile inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[#15803D] px-5 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60"
            >
              <MessageCircle className="h-4 w-4 shrink-0 stroke-[2]" />
              <span>{submitting ? 'Sending...' : 'Send via WhatsApp'}</span>
            </button>

            <a
              href={buildMailtoUrl()}
              className="press-tactile inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Mail className="h-3.5 w-3.5 shrink-0 stroke-[2]" />
              <span>Email Desk</span>
            </a>

            <a
              href={`tel:${gsaData.company.contact.phones[0].tel}`}
              className="press-tactile inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 stroke-[2]" />
              <span>Call</span>
            </a>
          </div>
        </form>
      </div>

      {/* Grounded Editorial Site Footer */}
      <footer className="flex flex-col justify-between gap-3 border-t border-white/15 pt-4 text-xs text-[#D6DFDA] sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-4">
          <img
            src={gsaData.company.logoLight}
            alt="GSA PROJECTS"
            className="h-8 w-auto object-contain"
          />
          <div>
            <div className="font-semibold text-[#F7F9F4]">{gsaData.company.certificationLine}</div>
            <div className="font-mono-label mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#DCE6E0]">
              <a
                href={`mailto:${gsaData.company.contact.emails[0]}`}
                className="inline-flex min-h-[36px] items-center hover:text-[#E8C170] hover:underline"
              >
                {gsaData.company.contact.emails[0]}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`mailto:${gsaData.company.contact.emails[1]}`}
                className="inline-flex min-h-[36px] items-center hover:text-[#E8C170] hover:underline"
              >
                {gsaData.company.contact.emails[1]}
              </a>
            </div>
          </div>
        </div>
        <div className="font-mono-label text-xs text-[#DCE6E0]">
          VIJAYAWADA HQ · CHALLAPALLI BRANCH · EST. 2015
        </div>
      </footer>
    </div>
  );
};
