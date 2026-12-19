import React, { useState } from 'react';
import { ArrowUp, ArrowUpRight, CheckCircle2, MessageCircle, Send, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { VIDEO_CATEGORIES } from '../types/portfolio';
import { EditableText } from './EditableText';

export const ContactSection: React.FC = () => {
  const { state, updateState, notify } = usePortfolio();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    projectType: 'Brand Commercials',
    budget: '$2,500 – $5,000',
    deadline: '',
    description: '',
    referenceLink: '',
    honeypot: '', // spam trap
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Please enter your name.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.description.trim() || form.description.trim().length < 15) {
      next.description = 'Please share a brief overview (at least 15 characters).';
    }
    if (form.referenceLink.trim() && !/^https?:\/\//i.test(form.referenceLink.trim())) {
      next.referenceLink = 'Reference link must start with https:// or http://';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Honeypot check silently drops bot submissions
    if (form.honeypot) {
      setSubmitted(true);
      return;
    }
    if (!validate()) return;

    updateState((prev) => ({
      ...prev,
      enquiries: [
        {
          id: `enq-${Date.now()}`,
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          company: form.company.trim(),
          projectType: form.projectType,
          budget: form.budget,
          deadline: form.deadline,
          description: form.description.trim(),
          referenceLink: form.referenceLink.trim(),
          status: 'new',
          createdAt: new Date().toISOString(),
        },
        ...prev.enquiries,
      ],
    }));

    setSubmitted(true);
    notify('Project enquiry saved and sent to studio inbox', 'success');
    setForm({
      name: '',
      email: '',
      phone: '',
      company: '',
      projectType: 'Brand Commercials',
      budget: '$2,500 – $5,000',
      deadline: '',
      description: '',
      referenceLink: '',
      honeypot: '',
    });
  };

  const inputCls =
    'w-full px-3.5 py-3 text-sm bg-[var(--bg-primary)] border border-white/12 rounded-md text-[var(--text-primary)] placeholder:text-white/30 focus:outline-none focus:border-[var(--accent)] transition-colors';

  return (
    <section
      id="contact"
      className="py-24 md:py-32 px-5 md:px-10 max-w-[1440px] mx-auto border-t border-white/[0.08]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
        {/* Left Editorial Prompt */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-10">
          <div>
            <EditableText
              id="contact.sectionTitle"
              label="Contact Heading"
              value={state.contact.sectionTitle}
              onChange={(val) =>
                updateState((prev) => ({
                  ...prev,
                  contact: { ...prev.contact, sectionTitle: val },
                }))
              }
              as="h2"
              multiline
              className="font-heading text-[clamp(2.5rem,4.5vw,4rem)] font-bold tracking-[-0.03em] leading-[1.03] [text-wrap:balance] text-[var(--text-primary)] mb-6"
            />
            <EditableText
              id="contact.subtitle"
              label="Contact Subtitle"
              value={state.contact.subtitle}
              onChange={(val) =>
                updateState((prev) => ({
                  ...prev,
                  contact: { ...prev.contact, subtitle: val },
                }))
              }
              as="p"
              multiline
              className="text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-md mb-10"
            />

            <div className="space-y-4 pt-6 border-t border-white/[0.08]">
              <div>
                <p className="text-xs text-[var(--text-secondary)] mb-1">Direct Studio Email</p>
                <a
                  href={`mailto:${state.contact.email}`}
                  className="font-heading text-lg font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                >
                  <EditableText
                    id="contact.email"
                    label="Studio Email"
                    value={state.contact.email}
                    onChange={(val) =>
                      updateState((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, email: val },
                      }))
                    }
                  />
                </a>
              </div>
              {((state.contact.phone || state.contact.whatsappNumber) || false) && (
                <div>
                  <p className="text-xs text-[var(--text-secondary)] mb-1">Phone / WhatsApp</p>
                  <a
                    href={`tel:${(state.contact.phone || state.contact.whatsappNumber).replace(/[^\d+]/g, '')}`}
                    className="font-heading text-lg font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors tabular-nums"
                  >
                    <EditableText
                      id="contact.phone"
                      label="Phone Number"
                      value={state.contact.phone || state.contact.whatsappNumber}
                      onChange={(val) =>
                        updateState((prev) => ({
                          ...prev,
                          contact: { ...prev.contact, phone: val },
                        }))
                      }
                    />
                  </a>
                </div>
              )}
              {(state.contact.availabilityNote || false) && (
                <EditableText
                  id="contact.availabilityNote"
                  label="Availability Note"
                  value={state.contact.availabilityNote}
                  onChange={(val) =>
                    updateState((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, availabilityNote: val },
                    }))
                  }
                  as="p"
                  className="text-xs text-[var(--accent)]"
                />
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-6 border-t border-white/[0.08]">
            {state.contact.socialLinks.map((soc) => (
              <a
                key={soc.id}
                href={soc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <EditableText
                  id={`social.${soc.id}.label`}
                  label="Social Link Label"
                  value={soc.label}
                  onChange={(val) =>
                    updateState((prev) => ({
                      ...prev,
                      contact: {
                        ...prev.contact,
                        socialLinks: prev.contact.socialLinks.map((item) =>
                          item.id === soc.id ? { ...item, label: val } : item
                        ),
                      },
                    }))
                  }
                />
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        </div>

        {/* Right Validated Enquiry Form */}
        <div className="lg:col-span-7">
          {submitted ? (
            <div className="h-full min-h-[420px] flex flex-col items-center justify-center text-center p-10 rounded-xl bg-[var(--bg-secondary)] border border-[var(--accent)]/30">
              <CheckCircle2 className="w-12 h-12 text-[var(--accent)] mb-5" />
              <h3 className="font-heading text-2xl font-bold text-[var(--text-primary)] mb-2">
                Enquiry Received
              </h3>
              <p className="text-sm text-[var(--text-secondary)] max-w-md mb-8 leading-relaxed">
                Thank you for sharing your brief. Your project details are safely logged in the
                studio inbox and ready for review inside the Admin Studio.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-6 py-2.5 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
              >
                Send Another Enquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="p-6 sm:p-8 md:p-10 rounded-xl bg-[var(--bg-secondary)] border border-white/[0.08] space-y-5"
            >
              {/* Hidden Honeypot Anti-Spam Field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website_url">Leave blank</label>
                <input
                  id="website_url"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.honeypot}
                  onChange={(e) => setForm({ ...form, honeypot: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Alex Mercer"
                    className={inputCls}
                  />
                  {errors.name && <p className="mt-1 text-[11px] text-red-400">{errors.name}</p>}
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="alex@company.com"
                    className={inputCls}
                  />
                  {errors.email && <p className="mt-1 text-[11px] text-red-400">{errors.email}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+1 555 234 5678"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                    Company / Brand
                  </label>
                  <input
                    type="text"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="Atelier Vane"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                    Project Type
                  </label>
                  <select
                    value={form.projectType}
                    onChange={(e) => setForm({ ...form, projectType: e.target.value })}
                    className={inputCls}
                  >
                    {VIDEO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                    Budget Range
                  </label>
                  <select
                    value={form.budget}
                    onChange={(e) => setForm({ ...form, budget: e.target.value })}
                    className={inputCls}
                  >
                    <option value="Under $1,000">Under $1,000</option>
                    <option value="$1,000 – $2,500">$1,000 – $2,500</option>
                    <option value="$2,500 – $5,000">$2,500 – $5,000</option>
                    <option value="$5,000 – $12,000">$5,000 – $12,000</option>
                    <option value="$12,000+">$12,000+</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                    Target Deadline
                  </label>
                  <input
                    type="date"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                  Project Description *
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Share deliverables, runtime, mood, and any key launch dates..."
                  className={`${inputCls} resize-y`}
                />
                {errors.description && (
                  <p className="mt-1 text-[11px] text-red-400">{errors.description}</p>
                )}
              </div>

              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                  Reference Link (optional)
                </label>
                <input
                  type="url"
                  value={form.referenceLink}
                  onChange={(e) => setForm({ ...form, referenceLink: e.target.value })}
                  placeholder="https://vimeo.com/..."
                  className={inputCls}
                />
                {errors.referenceLink && (
                  <p className="mt-1 text-[11px] text-red-400">{errors.referenceLink}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded text-sm font-semibold bg-[var(--accent)] text-[#090909] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send Project Brief</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export const FooterSection: React.FC = () => {
  const { state, updateState, setPrivacyModalOpen } = usePortfolio();

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer className="border-t border-white/[0.08] bg-[#060606] pt-24 pb-12 px-5 md:px-10">
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10 pb-16 border-b border-white/[0.08]">
          <div className="max-w-3xl">
            <EditableText
              id="footer.headline"
              label="Footer Headline"
              value={state.footer.headline}
              onChange={(val) =>
                updateState((prev) => ({
                  ...prev,
                  footer: { ...prev.footer, headline: val },
                }))
              }
              as="h2"
              className="font-heading font-bold tracking-[-0.04em] leading-[0.98] [text-wrap:balance] text-[clamp(2.75rem,6.5vw,5.75rem)] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors duration-500 cursor-default mb-6"
            />
            <EditableText
              id="footer.introText"
              label="Footer Intro Text"
              value={state.footer.introText}
              onChange={(val) =>
                updateState((prev) => ({
                  ...prev,
                  footer: { ...prev.footer, introText: val },
                }))
              }
              as="p"
              multiline
              className="text-sm md:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed"
            />
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-2 px-5 py-3 rounded border border-white/15 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors self-start lg:self-end whitespace-nowrap cursor-pointer"
          >
            <span>Back to Top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1">
              © {new Date().getFullYear()}{' '}
              <EditableText
                id="footer.copyrightName"
                label="Copyright Name"
                value={state.footer.copyrightName}
                onChange={(val) =>
                  updateState((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, copyrightName: val },
                  }))
                }
              />
            </span>
            <span aria-hidden="true">·</span>
            <a
              href={`mailto:${state.contact.email}`}
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              {state.contact.email}
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(true)}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
          </div>

          <div className="flex items-center gap-5">
            {state.contact.socialLinks.map((soc) => (
              <a
                key={soc.id}
                href={soc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--accent)] transition-colors"
              >
                {soc.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export const WhatsAppFloat: React.FC = () => {
  const { state } = usePortfolio();
  const digits = state.contact.whatsappNumber.replace(/\D/g, '');
  if (!digits) return null;

  return (
    <a
      href={`https://wa.me/${digits}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Message on WhatsApp"
      className="fixed bottom-6 right-6 z-40 w-13 h-13 rounded-full bg-[var(--accent)] text-[#090909] shadow-2xl flex items-center justify-center hover:scale-105 transition-transform"
    >
      <MessageCircle className="w-6 h-6" />
    </a>
  );
};

export const PrivacyPolicyModal: React.FC = () => {
  const { state, privacyModalOpen, setPrivacyModalOpen } = usePortfolio();
  if (!privacyModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[1100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={() => setPrivacyModalOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-[#141414] border border-white/15 p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-xl font-bold text-[var(--text-primary)]">
            Privacy Policy
          </h3>
          <button
            type="button"
            onClick={() => setPrivacyModalOpen(false)}
            className="text-[var(--text-secondary)] hover:text-white cursor-pointer"
            aria-label="Close privacy policy"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
          {state.contact.privacyPolicy}
        </p>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => setPrivacyModalOpen(false)}
            className="px-4 py-2 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
