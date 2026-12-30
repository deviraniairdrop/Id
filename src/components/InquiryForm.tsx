import { useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

interface InquiryConfirmation {
  referenceId: string;
  parentName: string;
  studentGrade: string;
}

const GRADE_OPTIONS = [
  'Early Years (Pre-K – KG)',
  'Primary (Grades 1 – 2)',
  'Primary (Grades 3 – 5)',
  'Middle Years (Grades 6 – 8)',
  'Senior Secondary (Grades 9 – 10)',
  'Senior Secondary (Grades 11 – 12)',
];

export function InquiryForm() {
  const [parentName, setParentName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [studentGrade, setStudentGrade] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<InquiryConfirmation | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (parentName.trim().length < 2) {
      setError('Please enter the parent or guardian name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid contact phone number.');
      return;
    }
    if (!studentGrade) {
      setError('Please select a grade level.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parentName: parentName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          studentGrade,
          message: message.trim(),
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        referenceId?: string;
        parentName?: string;
        studentGrade?: string;
      };
      if (!response.ok || !data.referenceId) {
        throw new Error(data.error || 'Could not submit inquiry. Please try again.');
      }
      setConfirmation({
        referenceId: data.referenceId,
        parentName: data.parentName || parentName.trim(),
        studentGrade: data.studentGrade || studentGrade,
      });
      setParentName('');
      setEmail('');
      setPhone('');
      setStudentGrade('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="bg-white border border-[#E2E0D8] rounded-lg p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#162B49] shrink-0 mt-0.5" />
          <div>
            <h3 className="font-serif text-2xl font-semibold text-[#162B49]">
              Inquiry received
            </h3>
            <p className="text-sm text-[#565A64] mt-2 leading-relaxed">
              Thank you, {confirmation.parentName}. Your demo inquiry for{' '}
              <span className="font-medium text-[#181A1F]">{confirmation.studentGrade}</span> has
              been recorded.
            </p>
            <p className="text-sm text-[#181A1F] mt-4 tabular-nums">
              Reference ID: <span className="font-semibold text-[#162B49]">{confirmation.referenceId}</span>
            </p>
            <p className="text-xs text-[#565A64] mt-2">
              Note: This is a demo submission stored temporarily for preview purposes.
            </p>
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="mt-6 px-4 py-2 text-sm font-medium text-[#162B49] border border-[#E2E0D8] hover:bg-[#F2F1EC] rounded-md transition-colors cursor-pointer"
            >
              Submit another inquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className="bg-white border border-[#E2E0D8] rounded-lg p-6 lg:p-8 space-y-5"
    >
      <div>
        <h3 className="font-serif text-2xl font-semibold text-[#162B49]">
          Request a campus tour
        </h3>
        <p className="text-sm text-[#565A64] mt-1">
          Share your details to try the admissions inquiry workflow.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3 rounded-md bg-red-50 border border-red-200 text-red-900 text-sm"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label htmlFor="parent-name" className="block text-sm font-medium text-[#181A1F] mb-1.5">
            Parent or guardian name
          </label>
          <input
            id="parent-name"
            type="text"
            value={parentName}
            onChange={(e) => setParentName(e.target.value)}
            placeholder="Enter full name"
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E2E0D8] rounded-md text-[#181A1F] placeholder:text-[#565A64]/65 focus:outline-none focus:border-[#162B49]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="parent-email" className="block text-sm font-medium text-[#181A1F] mb-1.5">
              Email address
            </label>
            <input
              id="parent-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E2E0D8] rounded-md text-[#181A1F] placeholder:text-[#565A64]/65 focus:outline-none focus:border-[#162B49]"
            />
          </div>
          <div>
            <label htmlFor="parent-phone" className="block text-sm font-medium text-[#181A1F] mb-1.5">
              Phone number
            </label>
            <input
              id="parent-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E2E0D8] rounded-md text-[#181A1F] placeholder:text-[#565A64]/65 focus:outline-none focus:border-[#162B49] tabular-nums"
            />
          </div>
        </div>

        <div>
          <label htmlFor="student-grade" className="block text-sm font-medium text-[#181A1F] mb-1.5">
            Grade applying for
          </label>
          <select
            id="student-grade"
            value={studentGrade}
            onChange={(e) => setStudentGrade(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E2E0D8] rounded-md text-[#181A1F] focus:outline-none focus:border-[#162B49]"
          >
            <option value="">Select a division &amp; grade</option>
            {GRADE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="inquiry-message" className="block text-sm font-medium text-[#181A1F] mb-1.5">
            Questions or preferred visit window <span className="text-[#565A64] font-normal">(optional)</span>
          </label>
          <textarea
            id="inquiry-message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Let us know how we can help prepare for your visit."
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E2E0D8] rounded-md text-[#181A1F] placeholder:text-[#565A64]/65 focus:outline-none focus:border-[#162B49] resize-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-medium text-white bg-[#162B49] hover:bg-[#0F1F36] rounded-md transition-colors disabled:opacity-60 cursor-pointer"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>{submitting ? 'Submitting inquiry…' : 'Submit Admissions Inquiry'}</span>
      </button>
    </form>
  );
}
