import React, { useEffect, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { EventCategory, EventItem } from '../../types';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

const categories: EventCategory[] = [
  'Music',
  'Nightlife',
  'Comedy',
  'Campus',
  'Tech',
  'Business',
  'Gaming',
  'Masterclass',
  'VIP & Luxury',
];

interface EditEventModalProps {
  event: EventItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: EventItem) => void;
}

export const EditEventModal: React.FC<EditEventModalProps> = ({
  event,
  isOpen,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<EventItem | null>(event);
  const [imageError, setImageError] = useState('');

  useEffect(() => {
    setFormData(event);
    setImageError('');
  }, [event, isOpen]);

  const handleImageChange = (file?: File) => {
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setImageError('Choose a JPG, PNG, WebP, or GIF image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageError('Image must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const imageData = reader.result;
      if (typeof imageData !== 'string' || !imageData.startsWith('data:image/')) {
        setImageError('The selected image could not be loaded. Please try another file.');
        return;
      }

      setFormData((current) => current ? { ...current, image: imageData } : current);
      setImageError('');
    };
    reader.onerror = () => {
      setImageError('The selected image could not be loaded. Please try another file.');
    };
    reader.readAsDataURL(file);
  };

  if (!formData) return null;

  const updateForm = (update: Partial<EventItem>) => {
    setFormData((current) => current ? { ...current, ...update } : current);
  };

  const updateLocation = (update: Partial<EventItem['location']>) => {
    setFormData((current) => current
      ? { ...current, location: { ...current.location, ...update } }
      : current);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      slug: formData.title.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-'),
      tags: [...new Set([...formData.tags.filter((tag) => tag !== event?.category && tag !== event?.location.city), formData.category, formData.location.city])],
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Event Details"
      subtitle="Only the organizer who created this event can make changes."
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Event Title"
          value={formData.title}
          required
          onChange={(e) => updateForm({ title: e.target.value })}
        />
        <Input
          label="Tagline"
          value={formData.tagline}
          onChange={(e) => updateForm({ tagline: e.target.value })}
        />
        <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Description
          <textarea
            value={formData.description}
            rows={5}
            onChange={(e) => updateForm({ description: e.target.value })}
            className="w-full resize-y rounded-xl border border-white/10 bg-[#101018] px-4 py-3 text-sm font-normal normal-case tracking-normal text-zinc-100 placeholder:text-zinc-500 focus:border-[#E5A93C] focus:outline-none focus:ring-2 focus:ring-[#E5A93C]/20"
          />
        </label>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Category
            <select
              value={formData.category}
              onChange={(e) => updateForm({ category: e.target.value as EventCategory })}
              className="w-full rounded-xl border border-white/10 bg-[#101018] px-4 py-3 text-sm text-zinc-100 focus:border-[#E5A93C] focus:outline-none"
            >
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <Input
            label="Event Date"
            type="date"
            value={formData.date.slice(0, 10)}
            required
            onChange={(e) => updateForm({ date: e.target.value })}
          />
          <Input
            label="Event Time"
            value={formData.time}
            required
            onChange={(e) => updateForm({ time: e.target.value })}
          />
          <Input
            label="Venue"
            value={formData.location.venue}
            required
            onChange={(e) => updateLocation({ venue: e.target.value })}
          />
          <Input
            label="City"
            value={formData.location.city}
            required
            onChange={(e) => updateLocation({ city: e.target.value })}
          />
          <Input
            label="State"
            value={formData.location.state}
            onChange={(e) => updateLocation({ state: e.target.value })}
          />
        </div>
        <Input
          label="Street Address"
          value={formData.location.address}
          onChange={(e) => updateLocation({ address: e.target.value })}
        />

        <div className="space-y-2">
          <label htmlFor="edit-event-image" className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Event Cover Image
          </label>
          <div className="h-48 overflow-hidden rounded-xl border border-white/10 bg-white/5">
            <img src={formData.image} alt={`${formData.title} cover preview`} className="h-full w-full object-cover" />
          </div>
          <input
            id="edit-event-image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => handleImageChange(e.target.files?.[0])}
            aria-describedby="edit-event-image-help"
            className="w-full rounded-xl border border-white/10 bg-[#101018] p-3 text-sm text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-[#E5A93C] file:px-3 file:py-2 file:text-xs file:font-bold file:text-black"
          />
          <p id="edit-event-image-help" className={`text-xs ${imageError ? 'text-rose-400' : 'text-zinc-500'}`}>
            {imageError || 'Optional: upload a JPG, PNG, WebP, or GIF up to 5 MB.'}
          </p>
        </div>

        <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="gold" disabled={Boolean(imageError)}>Save Changes</Button>
        </div>
      </form>
    </Modal>
  );
};
