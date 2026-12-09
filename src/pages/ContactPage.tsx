import React, { useState } from 'react';
import { Mail, MapPin, Send } from 'lucide-react';
import { useAgriData } from '../context/AgriDataContext';

export const ContactPage: React.FC = () => {
  const { selectedDistrict, addToast } = useAgriData();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Dataset Contribution');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;

    addToast({
      title: 'Feedback Recorded',
      detail: `Thank you, ${name}. Your ${topic.toLowerCase()} note for ${selectedDistrict} has been logged locally.`,
      tone: 'success',
    });
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
          Contact &amp; Dataset Feedback
        </h1>
        <p className="text-sm text-[#546B5C] mt-1">
          Submit block-level dataset requests, KVK verification notes, or technical support inquiries.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ct-name" className="block text-xs font-medium mb-1">
                Full Name
              </label>
              <input
                id="ct-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ct-email" className="block text-xs font-medium mb-1">
                Email Address (Optional)
              </label>
              <input
                id="ct-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ct-topic" className="block text-xs font-medium mb-1">
              Inquiry Type
            </label>
            <select
              id="ct-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
            >
              <option value="Dataset Contribution">Official Dataset Contribution (CSV / XLSX)</option>
              <option value="KVK Agronomist Feedback">KVK / Extension Agronomist Feedback</option>
              <option value="Technical Support">Technical Support</option>
            </select>
          </div>

          <div>
            <label htmlFor="ct-msg" className="block text-xs font-medium mb-1">
              Message
            </label>
            <textarea
              id="ct-msg"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Describe your question or dataset note for ${selectedDistrict}, Bihar...`}
              className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#174D32] text-white text-sm font-semibold hover:bg-[#103B27]"
          >
            <Send className="w-4 h-4 text-[#F5C542]" />
            <span>Submit Inquiry</span>
          </button>
        </form>

        <div className="lg:col-span-5 bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#1C3025]">
            Official Bihar Agricultural Helpdesks
          </h2>
          <div className="space-y-3 text-sm text-[#4B6354]">
            <p className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#278A4D] shrink-0 mt-1" />
              <span>
                Department of Agriculture, Government of Bihar · Krishi Bhawan, Mithapur, Patna – 800001
              </span>
            </p>
            <p className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#278A4D] shrink-0 mt-1" />
              <span>
                For official DBT Farmer Registration &amp; scheme status, verify directly on dbtagriculture.bihar.gov.in.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
