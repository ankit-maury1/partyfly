import Link from "next/link";

export const metadata = {
  title: "FAQs | PartyFly Balloon Decoration",
  description:
    "Answers about PartyFly booking requests, Kolkata service area, event setup and payments.",
};

const questions = [
  {
    question: "Which areas do you serve?",
    answer:
      "PartyFly currently provides decoration services within Kolkata. Service requests outside Kolkata are not currently accepted.",
  },
  {
    question: "Does submitting a booking request confirm my event?",
    answer:
      "No. A request lets the team review your event details. Your date, availability, service scope and final quote are confirmed directly before the booking is accepted.",
  },
  {
    question: "How early should I send a request?",
    answer:
      "The booking form currently requires at least two days' notice. Earlier requests are recommended so the team can confirm availability and venue arrangements.",
  },
  {
    question: "Can I ask for a custom theme or setup?",
    answer:
      "Yes. Share the celebration type, preferred style, event date and venue details in the contact form so the team can discuss options.",
  },
  {
    question: "When will the team arrive, and when are props collected?",
    answer:
      "Arrival, setup and any prop collection or teardown timing depend on the event and venue. The team confirms these details with you before accepting the booking.",
  },
  {
    question: "How do payments work?",
    answer:
      "The website currently collects booking requests and does not provide online checkout. Payment amount, method and due dates are confirmed directly in your booking terms before you pay.",
  },
  {
    question: "What happens if I need to cancel or reschedule?",
    answer:
      "See the Cancellation and Refund Policy for the current terms. Ask the team to confirm any window or refund timing that is not listed there before making a payment.",
  },
  {
    question: "Is the AI Assistant's price or availability final?",
    answer:
      "No. AI responses and estimates are indicative only. PartyFly confirms final availability, scope and pricing directly.",
  },
];

export default function FAQPage() {
  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-4xl px-4 py-12 sm:px-8 sm:py-16">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-pf-accent">
        Planning help
      </p>
      <h1 className="text-3xl font-black text-pf-text sm:text-5xl">
        Frequently asked questions
      </h1>
      <div className="mt-8 space-y-3">
        {questions.map(({ question, answer }) => (
          <details
            key={question}
            className="group rounded-2xl border border-pf-border bg-pf-surface p-5 shadow-[var(--pf-card-shadow)]"
          >
            <summary className="cursor-pointer list-none font-bold text-pf-text marker:hidden">
              {question}
            </summary>
            <p className="mt-3 text-sm leading-7 text-pf-text-secondary">{answer}</p>
          </details>
        ))}
      </div>
      <p className="mt-8 text-sm text-pf-text-secondary">
        Still have a question? <Link href="/contact" className="font-semibold text-pf-accent underline">Contact PartyFly</Link>.
      </p>
    </main>
  );
}
