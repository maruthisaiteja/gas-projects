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
      errors.name = 'Enter your name or organization';
    }
    const digits = phone.replace(/\D/g, '');
    if (!phone.trim() || digits.length < 7) {
      errors.phone = 'Enter a valid 7+ digit phone or WhatsApp number';
    }

    if (errors.name || errors.phone) {
      setFieldErrors(errors);
      setStatus({
        type: 'error',
        text: 'Complete the highlighted required fields before sending.',
      });
      return;
    }

    setFieldErrors({});
    const waHref = buildWhatsappUrl();
    setSubmitting(true);
    setStatus({ type: 'idle', text: '' });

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
          text: 'Server log unavailable, continue directly on WhatsApp below.',
          whatsappHref: waHref,
        });
      } else {
        setStatus({
          type: 'success',
          text: opened
            ? 'Inquiry logged and WhatsApp project brief opened.'
            : 'Inquiry logged. Open the direct WhatsApp link below.',
          whatsappHref: waHref,
        });
      }
    } catch {
      setStatus({
        type: 'error',
        text: 'Network error logging inquiry. Use the direct WhatsApp or Email option below.',
        whatsappHref: waHref,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col justify-between gap-4 text-[#F6FAF5] xl:gap-5 xl:pr-20">
      <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch lg:gap-5">
        {/* Left: Consolidated Deep-Canopy Architectural Office Panel */}
        <div className="glass-panel-dark flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
          <div>
            <h2 className="text-3xl font-medium tracking-tight text-[#F6FAF5] xl:text-4xl">
              Start a Project{' '}
              <span className="font-semibold text-[#74D395]">Conversation</span>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#CFE3D6]">
              {gsaData.contactSection.subtitle}
            </p>
          </div>

          <div className="mt-4 space-y-3 border-t border-white/12 pt-4">
            {gsaData.company.contact.offices.map((office) => (
              <div key={office.id} className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#A7E6BD]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" />
                  <span>{office.name}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#E6F1EA]">{office.address}</p>
                <a
                  href={`tel:${office.phone.replace(/\s+/g, '')}`}
                  className="font-mono-label inline-flex min-h-[38px] items-center text-xs font-medium text-[#86EFAC] hover:underline"
                >
                  {office.phone}
                </a>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/12 pt-3 text-xs text-[#CFE3D6]">
            <span className="inline-flex min-h-[40px] items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#A7E6BD] stroke-[1.75]" />
              {gsaData.company.hours.weekdays}
            </span>
            <a
              href={gsaData.company.social.maps}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1 text-[#A7E6BD] hover:underline"
            >
              <span>Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5 stroke-[1.75]" />
            </a>
            <a
              href={gsaData.company.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1 text-[#A7E6BD] hover:underline"
            >
              <span>{gsaData.company.social.instagramHandle}</span>
              <ExternalLink className="h-3.5 w-3.5 stroke-[1.75]" />
            </a>
          </div>
        </div>

        {/* Right: Deep-Canopy Architectural Inquiry Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="glass-panel-dark flex flex-col justify-between rounded-2xl p-5 lg:col-span-7"
        >
          <div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ch7-name"
                  className="block text-xs font-medium text-[#E6F1EA]"
                >
                  Name or organization <span className="text-[#74D395]">*</span>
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
                  className={`mt-1.5 h-11 w-full rounded-xl border bg-black/35 px-3.5 text-sm text-white placeholder:text-white/45 transition-colors ${
                    fieldErrors.name
                      ? 'border-red-400 focus:border-red-300'
                      : 'border-white/20 focus:border-[#74D395]'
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
                  className="block text-xs font-medium text-[#E6F1EA]"
                >
                  Phone or WhatsApp <span className="text-[#74D395]">*</span>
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
                  className={`mt-1.5 h-11 w-full rounded-xl border bg-black/35 px-3.5 text-sm text-white placeholder:text-white/45 transition-colors ${
                    fieldErrors.phone
                      ? 'border-red-400 focus:border-red-300'
                      : 'border-white/20 focus:border-[#74D395]'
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
                className="block text-xs font-medium text-[#E6F1EA]"
              >
                Project discipline
              </label>
              <select
                id="ch7-type"
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-white/20 bg-[#0B1C12] px-3.5 text-sm text-white transition-colors focus:border-[#74D395]"
              >
                {gsaData.contactSection.projectTypes.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#0B1C12] text-white">
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4">
              <label
                htmlFor="ch7-msg"
                className="block text-xs font-medium text-[#E6F1EA]"
              >
                Site location and scope
              </label>
              <textarea
                id="ch7-msg"
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Location in Andhra Pradesh, approximate span or machinery requirement"
                className="dark-scrollbar mt-1.5 min-h-[76px] w-full rounded-xl border border-white/20 bg-black/35 px-3.5 py-2 text-sm text-white placeholder:text-white/45 transition-colors focus:border-[#74D395] xl:min-h-[92px]"
              />
            </div>

            {status.type !== 'idle' && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  status.type === 'error'
                    ? 'border-red-400/50 bg-red-950/55 text-red-100'
                    : 'border-emerald-400/45 bg-emerald-950/60 text-emerald-100'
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
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-medium text-white hover:bg-white/20"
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
              className="press-tactile inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[#0F6A31] px-5 text-sm font-medium text-white hover:bg-[#168743] disabled:opacity-60"
            >
              <MessageCircle className="h-4 w-4 shrink-0 stroke-[1.75]" />
              <span>{submitting ? 'Sending...' : 'Send via WhatsApp'}</span>
            </button>

            <a
              href={buildMailtoUrl()}
              className="press-tactile inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/22 bg-white/10 px-4 text-xs font-medium text-white hover:bg-white/20"
            >
              <Mail className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" />
              <span>Email Desk</span>
            </a>

            <a
              href={`tel:${gsaData.company.contact.phones[0].tel}`}
              className="press-tactile inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/22 bg-white/10 px-4 text-xs font-medium text-white hover:bg-white/20"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" />
              <span>Call</span>
            </a>
          </div>
        </form>
      </div>

      {/* Grounded Editorial Site Footer */}
      <footer className="flex flex-col justify-between gap-3 border-t border-white/14 pt-4 text-xs text-[#CFE3D6] sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-4">
          <img
            src={gsaData.company.logoLight}
            alt="GSA PROJECTS"
            className="h-8 w-auto object-contain"
          />
          <div>
            <div className="font-medium text-[#F6FAF5]">{gsaData.company.certificationLine}</div>
            <div className="font-mono-label mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#CFE3D6]">
              <a
                href={`mailto:${gsaData.company.contact.emails[0]}`}
                className="inline-flex min-h-[36px] items-center hover:text-[#A7E6BD] hover:underline"
              >
                {gsaData.company.contact.emails[0]}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`mailto:${gsaData.company.contact.emails[1]}`}
                className="inline-flex min-h-[36px] items-center hover:text-[#A7E6BD] hover:underline"
              >
                {gsaData.company.contact.emails[1]}
              </a>
            </div>
          </div>
        </div>
        <div className="font-mono-label text-xs text-[#CFE3D6]">
          Vijayawada HQ · Challapalli Branch · Est. 2015
        </div>
      </footer>
    </div>
  );
};
