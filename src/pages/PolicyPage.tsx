import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface PolicyPageProps {
  kind: 'privacy' | 'terms' | 'shipping-policy' | 'returns' | 'faq';
}

export default function PolicyPage({ kind }: PolicyPageProps) {
  const { settings, navigate } = useStore();
  const [openFaq, setOpenFaq] = useState<string | null>(settings.faqs?.[0]?.id ?? null);

  const meta = {
    privacy: {
      eyebrow: 'Legal & Trust',
      title: 'Privacy Policy',
      content: settings.privacyPolicy || 'Privacy details are maintained in Admin → Website Content.',
    },
    terms: {
      eyebrow: 'Legal & Trust',
      title: 'Terms & Conditions',
      content: settings.termsConditions || 'Terms & conditions are maintained in Admin → Website Content.',
    },
    'shipping-policy': {
      eyebrow: 'Delivery Guide',
      title: 'Shipping Policy',
      content: settings.shippingPolicy || 'Shipping policy details are maintained in Admin → Website Content.',
    },
    returns: {
      eyebrow: 'Customer Protection',
      title: 'Return & Refund Policy',
      content: settings.returnPolicy || 'Return and refund details are maintained in Admin → Website Content.',
    },
    faq: {
      eyebrow: 'Consumer Care',
      title: 'Frequently Asked Questions',
      content: '',
    },
  }[kind];

  return (
    <div className="min-h-[70vh] bg-[#FFFCF7]">
      <section className="bg-[#4A0A0C] py-12 text-white">
        <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E6B84F]">
            {meta.eyebrow}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">{meta.title}</h1>
        </div>
      </section>

      <div className="mx-auto max-w-[1000px] px-4 py-12 sm:px-6 lg:px-8">
        {kind === 'faq' ? (
          <div className="space-y-3">
            {(settings.faqs ?? []).map((item) => {
              const isOpen = openFaq === item.id;
              return (
                <div key={item.id} className="border border-[#E8DAC5] bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : item.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left font-serif text-lg font-semibold text-[#231916]"
                  >
                    <span>{item.question}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#7A1215]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#7A1215]" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#F0E5D5] px-5 py-4 text-sm leading-relaxed text-[#52423A]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
            {(!settings.faqs || settings.faqs.length === 0) && (
              <p className="text-sm text-[#6B574C]">No FAQs have been added yet.</p>
            )}
          </div>
        ) : (
          <article className="border border-[#E8DAC5] bg-white p-7 sm:p-10">
            <p className="whitespace-pre-line text-sm leading-7 text-[#3F3029] sm:text-base">
              {meta.content}
            </p>
            <div className="mt-8 border-t border-[#F0E5D5] pt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B574C]">
              <span>Questions? Contact {settings.contactEmail} · {settings.contactPhone}</span>
              <button
                type="button"
                onClick={() => navigate('contact')}
                className="cursor-pointer font-bold uppercase tracking-[0.14em] text-[#7A1215] hover:underline"
              >
                Contact Support →
              </button>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
