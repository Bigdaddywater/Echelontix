import React, { useState } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  UploadCloud,
  Building2,
  ArrowRight,
  ArrowLeft,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import { EventCategory, EventItem, TicketTier, UserProfile } from '../types';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { BANK_LIST } from '../utils/banks';
import { ApiError, createEventWithTiers, isApiConfigured } from '../services/api';

export interface CreateEventPageProps {
  currentUser: UserProfile;
  onEventCreated: (newEvent: EventItem) => void;
  onNavigate: (route: string) => void;
}

export const CreateEventPage: React.FC<CreateEventPageProps> = ({
  currentUser,
  onEventCreated,
  onNavigate,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFree, setIsFree] = useState(false);
  const [imageUploadError, setImageUploadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    tagline: '',
    description: '',
    category: 'Nightlife' as EventCategory,
    date: '2026-12-19',
    time: '20:00',
    timeOut: '23:59',
    venue: '',
    city: 'Lagos',
    state: 'Lagos State',
    address: '',
    isCampus: false,
    campusName: '',
    image: '',
    organizerName: currentUser.brandname || currentUser.organizationName || currentUser.name,
    bankName: 'GUARANTY TRUST BANK',
    accountNumber: '',
    accountName: '',
  });

  const [tiers, setTiers] = useState<TicketTier[]>([
    {
      id: 'tier-reg',
      name: 'Regular',
      price: 10000,
      description: 'Standard access to dance deck and open cocktail bars.',
      available: 300,
      total: 300,
      perks: ['Fast-track digital QR entry', 'General access'],
      isPopular: true,
    },
    {
      id: 'tier-vip',
      name: 'VIP',
      price: 25000,
      description: 'Elevated mezzanine lounge with private bar.',
      available: 50,
      total: 50,
      perks: ['VIP mezzanine', '2 Drink vouchers', 'Valet parking'],
      isPopular: false,
    },
  ]);

  const handleImageUpload = (file?: File) => {
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setImageUploadError('Choose a JPG, PNG, WebP, or GIF image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageUploadError('Image must be 5 MB or smaller.');
      return;
    }

    setImageFile(file);

    const reader = new FileReader();
    reader.onload = () => {
      const imageData = reader.result;
      if (typeof imageData !== 'string' || !imageData.startsWith('data:image/')) {
        setImageUploadError('The selected image could not be loaded. Please try another file.');
        return;
      }

      setFormData((current) => ({ ...current, image: imageData }));
      setImageUploadError('');
    };
    reader.onerror = () => {
      setImageUploadError('The selected image could not be loaded. Please try another file.');
    };
    reader.readAsDataURL(file);
  };

  const handleFreeToggle = (checked: boolean) => {
    setIsFree(checked);
    if (checked) {
      setTiers([
        {
          id: 'tier-free',
          name: 'Free Entry',
          price: 0,
          description: 'Complimentary event admission pass.',
          available: 100,
          total: 100,
          perks: ['Digital QR entry'],
          isPopular: true,
        },
      ]);
    } else {
      setTiers([
        {
          id: 'tier-reg',
          name: 'Regular',
          price: 10000,
          description: 'Standard access to the venue.',
          available: 300,
          total: 300,
          perks: ['Fast-track digital QR entry'],
          isPopular: true,
        },
      ]);
    }
  };

  const handleAddTier = () => {
    const newTier: TicketTier = {
      id: `tier-${Date.now()}`,
      name: 'VIP Table for 6',
      price: 180000,
      description: 'Reserved couch with private host & champagne.',
      available: 10,
      total: 10,
      perks: ['Table service', '1 Premium Champagne', 'Express VIP line'],
    };
    setTiers([...tiers, newTier]);
  };

  const handleRemoveTier = (idx: number) => {
    setTiers(tiers.filter((_, i) => i !== idx));
  };

  const handleFinalSubmit = async () => {
    setSubmitError('');

    if (!formData.title.trim()) {
      setSubmitError('Please enter an event title in Step 1.');
      return;
    }

    if (!isFree && (!formData.bankName || !formData.accountNumber.trim() || !formData.accountName.trim())) {
      setSubmitError('Please complete all payout bank details for paid events.');
      return;
    }

    setIsSubmitting(true);

    const resolvedAddress =
      formData.address.trim() ||
      [formData.venue.trim(), formData.city.trim()].filter(Boolean).join(', ') ||
      'Victoria Island, Lagos';

    try {
      let createdId = `event-${Date.now()}`;

      if (isApiConfigured()) {
        const result = await createEventWithTiers({
          brandName:
            currentUser.brandname || currentUser.organizationName || formData.organizerName,
          eventName: formData.title.trim(),
          date: formData.date,
          timeIn: formData.time,
          timeOut: formData.timeOut,
          eventAddress: resolvedAddress,
          summary: formData.description.trim() || formData.tagline.trim() || formData.title.trim(),
          category: formData.category,
          accountName: formData.accountName.trim(),
          accountNumber: formData.accountNumber.trim(),
          bank: formData.bankName,
          isFree,
          imageFile,
          tiers,
        });

        if (result.eventId) {
          createdId = result.eventId;
        }
      }

      const minPrice = tiers.length > 0 ? Math.min(...tiers.map((t) => t.price)) : 0;

      const createdEvent: EventItem = {
        id: createdId,
        slug: `${(formData.title || 'event').toLowerCase().replace(/[^\w\s]/gi, '').replace(/\s+/g, '-')}-${createdId}`,
        title: formData.title || 'The Midnight Frequency: Lagos',
        tagline: formData.tagline || 'Experience the pinnacle of live rhythm and luxury.',
        description:
          formData.description ||
          'An exclusive gathering of sound, culture, and high vibrations in Nigeria.',
        category: formData.category,
        image: formData.image,
        galleryImages: formData.image ? [formData.image] : [],
        date: formData.date,
        time: formData.time,
        timeOut: formData.timeOut,
        doorsOpen: formData.time,
        location: {
          venue: formData.venue || resolvedAddress,
          city: formData.city,
          state: formData.state,
          country: 'Nigeria',
          address: resolvedAddress,
          isCampus: formData.isCampus,
          campusName: formData.isCampus ? formData.campusName : undefined,
        },
        startingPrice: minPrice,
        ticketTiers: tiers,
        organizer: {
          id: currentUser.brandname || currentUser.id,
          name: formData.organizerName,
          avatar:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
          verified: true,
          rating: 5.0,
          followersCount: 200,
          eventsHosted: 1,
        },
        rating: 5.0,
        reviewsCount: 0,
        attendeesCount: 0,
        maxCapacity: tiers.reduce((acc, t) => acc + t.total, 0),
        isFeatured: true,
        isTrending: true,
        tags: ['New', formData.category, formData.city],
        payout: isFree
          ? undefined
          : {
              bank: formData.bankName,
              accountName: formData.accountName,
              accountNumber: formData.accountNumber,
            },
      };

      onEventCreated(createdEvent);
      onNavigate('organizer');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : (err as Error).message || 'Could not publish event. Please check your details.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 text-center sm:text-left">
        <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-mono uppercase text-[#E5A93C] tracking-widest mb-1.5">
          <Sparkles className="w-4 h-4" />
          <span>Promoter Launchpad</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black font-serif text-white tracking-tight">
          CREATE YOUR EVENT <span className="text-gold-metallic">IN 5 MINUTES</span>
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Set up ticket tiers, zero setup fees, and instant bank settlements via Paystack
        </p>
      </div>

      {/* Step Indicators */}
      <div className="grid grid-cols-4 gap-2 mb-8">
        {[
          { num: 1, label: 'Event Details' },
          { num: 2, label: 'Media & Cover' },
          { num: 3, label: 'Ticket Tiers' },
          { num: 4, label: 'Bank Payout' },
        ].map((s) => (
          <div
            key={s.num}
            className={`p-3 rounded-2xl text-center border transition-all ${
              step === s.num
                ? 'bg-[#E5A93C]/15 border-[#E5A93C] text-[#FDE68A] shadow-md shadow-[#E5A93C]/10'
                : step > s.num
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-white/5 border-white/8 text-zinc-500'
            }`}
          >
            <span className="text-[10px] font-mono block">STEP 0{s.num}</span>
            <span className="text-xs font-bold">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Step Content Container */}
      <div className="bg-[#0E0E18] rounded-3xl border border-white/10 p-6 sm:p-10 shadow-2xl space-y-6">
        {step === 1 && (
          <div className="space-y-4">
            <Input
              label="Event Title"
              placeholder="e.g. FLOW D'ÉTAT : The Sovereign Rave"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />

            <Input
              label="Tagline / Short Hook"
              placeholder="e.g. Lagos most exclusive electronic Afro-house experience."
              value={formData.tagline}
              onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
            />

            <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Event Description
              <textarea
                rows={3}
                maxLength={300}
                placeholder="What's this event about?"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full resize-none rounded-xl border border-white/10 bg-[#161622] px-4 py-3 text-sm font-normal normal-case tracking-normal text-zinc-100 placeholder:text-zinc-500 focus:border-[#E5A93C] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block mb-1.5">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as EventCategory })}
                  className="w-full bg-[#161622] text-white rounded-xl border border-white/10 p-3 text-xs focus:border-[#E5A93C] focus:outline-none"
                >
                  <option value="Nightlife">Nightlife & Raves</option>
                  <option value="Music">Music & Concerts</option>
                  <option value="Campus">Campus Life</option>
                  <option value="Tech">Tech & Summits</option>
                  <option value="Comedy">Comedy & Gala</option>
                  <option value="VIP & Luxury">VIP & Luxury</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block mb-1.5">
                  Host Organization (Brand Name)
                </label>
                <Input
                  placeholder="e.g. Echelon Nightlife Collective"
                  value={formData.organizerName}
                  onChange={(e) => setFormData({ ...formData, organizerName: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Event Date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
              <Input
                label="Start Time"
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              />
              <Input
                label="End Time"
                type="time"
                value={formData.timeOut}
                onChange={(e) => setFormData({ ...formData, timeOut: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Venue Name"
                placeholder="e.g. The Monarch Dome"
                value={formData.venue}
                onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                leftIcon={<Building2 className="w-4 h-4" />}
              />
              <Input
                label="City / State"
                placeholder="e.g. Victoria Island, Lagos"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                leftIcon={<MapPin className="w-4 h-4" />}
              />
            </div>

            <Input
              label="Full Venue Street Address"
              placeholder="e.g. Plot 15 Water Corporation Drive, Victoria Island, Lagos"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              leftIcon={<MapPin className="w-4 h-4" />}
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label htmlFor="event-cover-image" className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block mb-2">
                Upload Event Cover Image
              </label>
              <div className="relative h-56 rounded-2xl overflow-hidden border border-white/15 mb-4 bg-white/5">
                {formData.image ? (
                  <img
                    src={formData.image}
                    alt="Event cover preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center gap-2 text-zinc-400">
                    <UploadCloud className="w-8 h-8 text-[#E5A93C]" />
                    <span className="text-sm">Your cover image preview will appear here</span>
                  </div>
                )}
              </div>

              <input
                id="event-cover-image"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => handleImageUpload(e.target.files?.[0])}
                aria-invalid={Boolean(imageUploadError)}
                aria-describedby="event-cover-image-help"
                className="w-full bg-[#101018] text-zinc-300 rounded-xl border border-white/10 p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#E5A93C] file:px-3 file:py-2 file:text-xs file:font-bold file:text-black hover:border-white/20"
              />
              <p id="event-cover-image-help" className={`mt-2 text-xs ${imageUploadError ? 'text-rose-400' : 'text-zinc-500'}`}>
                {imageUploadError || 'Upload a JPG, PNG, WebP, or GIF up to 5 MB.'}
              </p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#141422] border border-white/10 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">Free Event</span>
                <span className="text-[11px] text-zinc-400">Enable if attendees do not pay for tickets</span>
              </div>
              <input
                type="checkbox"
                checked={isFree}
                onChange={(e) => handleFreeToggle(e.target.checked)}
                className="w-5 h-5 accent-[#E5A93C] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-white">Ticket Categories & Pricing</h4>
                <p className="text-xs text-zinc-400">Set multiple admission tiers for your guests</p>
              </div>

              {!isFree && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAddTier}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Tier
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {tiers.map((tier, idx) => (
                <div key={tier.id} className="p-4 rounded-2xl bg-[#141422] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-[#E5A93C]">Tier #{idx + 1}</span>
                    {tiers.length > 1 && (
                      <button onClick={() => handleRemoveTier(idx)} className="text-zinc-500 hover:text-rose-400 p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <Input
                      label="Tier Name"
                      value={tier.name}
                      onChange={(e) => {
                        const updated = [...tiers];
                        updated[idx].name = e.target.value;
                        setTiers(updated);
                      }}
                    />
                    <Input
                      label="Price (₦ NGN)"
                      type="number"
                      disabled={isFree}
                      value={tier.price}
                      onChange={(e) => {
                        const updated = [...tiers];
                        updated[idx].price = Number(e.target.value);
                        setTiers(updated);
                      }}
                    />
                    <Input
                      label="Quantity Available"
                      type="number"
                      value={tier.available}
                      onChange={(e) => {
                        const updated = [...tiers];
                        updated[idx].available = Number(e.target.value);
                        updated[idx].total = Number(e.target.value);
                        setTiers(updated);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            {isFree ? (
              <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <h3 className="text-base font-bold text-white">Free Event Ready to Launch</h3>
                <p className="text-xs text-zinc-300">
                  No bank payout details are required for complimentary events.
                </p>
              </div>
            ) : (
              <>
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                  <span className="font-bold block text-emerald-200">⚡ Direct Bank Settlement via Paystack</span>
                  Ticket revenue is verified and settled into your registered Nigerian bank account.
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block mb-1.5">
                      Select Settlement Bank
                    </label>
                    <select
                      value={formData.bankName}
                      onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                      className="w-full bg-[#161622] text-white rounded-xl border border-white/10 p-3 text-xs focus:border-[#E5A93C] focus:outline-none"
                    >
                      <option value="">Select Bank</option>
                      {BANK_LIST.map((bank) => (
                        <option key={bank} value={bank}>
                          {bank}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Input
                    label="NUBAN Account Number (10 Digits)"
                    placeholder="0123456789"
                    maxLength={10}
                    value={formData.accountNumber}
                    onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                    required
                  />

                  <Input
                    label="Account Beneficiary Name"
                    placeholder="e.g. ECHELON ENTERTAINMENT LTD"
                    value={formData.accountName}
                    onChange={(e) => setFormData({ ...formData, accountName: e.target.value })}
                    required
                  />
                </div>
              </>
            )}

            {submitError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                {submitError}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-6 border-t border-white/8 flex items-center justify-between">
          {step > 1 ? (
            <Button
              size="md"
              variant="ghost"
              onClick={() => setStep((step - 1) as 1 | 2 | 3 | 4)}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Previous
            </Button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <Button
              size="md"
              variant="gold"
              onClick={() => setStep((step + 1) as 1 | 2 | 3 | 4)}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              disabled={step === 2 && !formData.image}
            >
              Continue
            </Button>
          ) : (
            <Button
              size="lg"
              variant="gold"
              isLoading={isSubmitting}
              onClick={handleFinalSubmit}
              leftIcon={<Sparkles className="w-4 h-4" />}
              className="font-bold px-8 shadow-xl shadow-[#E5A93C]/30"
            >
              {isSubmitting ? 'Publishing...' : 'Publish Event Live'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
