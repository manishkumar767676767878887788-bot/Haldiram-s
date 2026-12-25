import React from 'react';
import { Award, ArrowRight, Globe2, Leaf, ShieldCheck, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import SafeImage from '../components/SafeImage';

const TIMELINE = [
  {
    year: '1937',
    title: 'A Humble Beginning in Bikaner',
    detail:
      'Shri Ganga Bhishen Agarwal opens a small shop in Bikaner, Rajasthan, perfecting his signature moth-flour Bikaneri Bhujia.',
  },
  {
    year: '1950s–1970s',
    title: 'Expansion to Kolkata & Nagpur',
    detail:
      'Family kitchens bring traditional Indian sweets, namkeen, and regional mixtures to wider households across India.',
  },
  {
    year: '1980s–1990s',
    title: 'Modern Hygienic Packaging',
    detail:
      'Automated nitrogen-flushed packing locks in freshness and extends shelf life while keeping recipes strictly authentic.',
  },
  {
    year: 'Today',
    title: 'A Complete Indian Pantry Worldwide',
    detail:
      'From savories and artisanal bakery to pure cow ghee, dry fruits, beverages, ready-to-eat meals, and festive gift hampers.',
  },
];

const GALLERY = [
  { src: '/src/assets/images/heritage_craftsmanship_1798218024655.jpg', alt: 'Traditional spice roasting' },
  { src: '/src/assets/images/category_bikaneri_namkeen_1798218022910.jpg', alt: 'Classic Bikaneri namkeen' },
  { src: '/src/assets/images/collection_ghee_1798218893101.jpg', alt: 'Pure golden cow ghee' },
  { src: '/src/assets/images/hamper_diwali_festival_1798218438506.jpg', alt: 'Festive celebration hampers' },
];

export default function AboutPage() {
  const { settings, navigate } = useStore();

  return (
    <div className="bg-[#FFFCF7]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#4A0A0C] text-[#FFFCF7]">
        <div className="absolute inset-0">
          <SafeImage
            src="/src/assets/images/heritage_craftsmanship_1798218024655.jpg"
            alt="Haldiram's heritage craftsmanship since 1937"
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#2D0507]/95 via-[#4A0A0C]/80 to-[#4A0A0C]/40" />
        </div>
        <div className="relative mx-auto max-w-[1400px] px-4 py-16 sm:px-6 md:py-24 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E6B84F]">
            Our Heritage · Established 1937
          </p>
          <h1 className="mt-2 max-w-3xl font-serif text-4xl font-semibold text-white sm:text-5xl">
            {settings.aboutTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#F5E8D5]/90">
            {settings.aboutIntro}
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="border border-[#E8DAC5] bg-white p-8">
            <Sparkles className="h-6 w-6 text-[#C9942A]" />
            <h2 className="mt-3 font-serif text-2xl font-semibold text-[#231916]">Our Mission</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#52423A]">{settings.mission}</p>
          </div>
          <div className="border border-[#E8DAC5] bg-white p-8">
            <Globe2 className="h-6 w-6 text-[#C9942A]" />
            <h2 className="mt-3 font-serif text-2xl font-semibold text-[#231916]">Our Vision</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#52423A]">{settings.vision}</p>
          </div>
        </div>
      </section>

      {/* Journey Timeline */}
      <section className="border-y border-[#E8DAC5] bg-[#FAF5EC] py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A1215]">
            Our Journey
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#231916]">
            Generations of Craftsmanship
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {TIMELINE.map((step) => (
              <div key={step.year} className="border border-[#E8DAC5] bg-white p-6">
                <span className="font-serif text-2xl font-semibold text-[#7A1215]">{step.year}</span>
                <h3 className="mt-2 font-serif text-lg font-semibold text-[#231916]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5C4A40]">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quality Standards */}
      <section className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="border border-[#E8DAC5] bg-white p-7">
            <Leaf className="h-6 w-6 text-[#7A1215]" />
            <h3 className="mt-3 font-serif text-xl font-semibold text-[#231916]">
              Strictly Vegetarian
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4A40]">
              Every kitchen line, utensil, and ingredient follows pure vegetarian culinary integrity.
            </p>
          </div>
          <div className="border border-[#E8DAC5] bg-white p-7">
            <ShieldCheck className="h-6 w-6 text-[#7A1215]" />
            <h3 className="mt-3 font-serif text-xl font-semibold text-[#231916]">
              Modern Food Standards
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4A40]">
              Multi-stage lab testing, batch traceability, and airtight packaging protect freshness and safety.
            </p>
          </div>
          <div className="border border-[#E8DAC5] bg-white p-7">
            <Award className="h-6 w-6 text-[#7A1215]" />
            <h3 className="mt-3 font-serif text-xl font-semibold text-[#231916]">
              Authentic Ingredients
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4A40]">
              Whole roasted spices, graded nuts, and traditional slow-simmered recipes preserve true regional taste.
            </p>
          </div>
        </div>
      </section>

      {/* Brand Gallery */}
      <section className="border-t border-[#E8DAC5] bg-[#FAF5EC] py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A1215]">
                Brand Gallery
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#231916]">
                From Our Kitchen to Your Table
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('products')}
              className="inline-flex cursor-pointer items-center gap-2 bg-[#7A1215] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#5E0E10]"
            >
              Explore Our Products <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {GALLERY.map((img) => (
              <div key={img.src} className="overflow-hidden border border-[#E8DAC5] bg-white">
                <SafeImage
                  src={img.src}
                  alt={img.alt}
                  className="aspect-square w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
