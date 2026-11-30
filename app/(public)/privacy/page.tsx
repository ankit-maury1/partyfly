import PolicyPage from "@/components/public/policy-page";

export const metadata = {
  title: "Privacy Policy | PartyFly Balloon Decoration",
  description:
    "Privacy, personal-data use, retention and deletion information for PartyFly Balloon Decoration.",
};

const privacyPolicy = `This policy applies to the PartyFly Balloon Decoration Android app and PartyFly website. Business operator and Grievance Officer details are provided below. It explains how we handle information when you browse the website, submit a booking or contact request, or use PartyFly Assistant.`;

const appPrivacyDisclosures = `Information we collect
Booking requests may include your name, phone number, email address, event address, event date and time, selected service and any message or requirements you submit. Contact requests may include your name, phone number, email, celebration type, preferred date, address and message. PartyFly Assistant may store chat messages and details you choose to share, such as event type, theme, date, location, budget, guest count, name, phone number and notes.

When you use the website or assistant, we also process a randomly generated browser identifier used to find your chat history, browser/device and operating-system details, and a hashed network address and approximate region derived from request headers for abuse prevention and service operation. We do not request precise device location.

How we use information
We use submitted information to respond to questions, review and manage booking requests, contact you about the event, operate chat history, prevent abuse, maintain the service, and meet legal or accounting obligations. We do not sell personal information.

PartyFly Assistant and external services
Assistant messages are sent to Google's Gemini service to generate replies and recommendations. Do not enter payment-card details, passwords or information you do not want processed by the AI provider. AI-generated availability and price estimates are indicative only; PartyFly confirms final availability and quotes directly. If you choose a WhatsApp action, a pre-filled message may include details you submitted; it is not sent until you choose to send it in WhatsApp. WhatsApp and other service providers handle information under their own privacy terms. Hosting, database, email and review providers may process information as needed to provide their services.

App permissions and accounts
The current PartyFly Balloon Decoration customer app does not offer customer account creation or login. Staff-only administration login is not a customer account. The customer app does not currently register consumer FCM push tokens, request camera or photo-library access, or upload customer photos. These statements must be updated before any such feature is enabled.

Storage and retention
Assistant conversations are scheduled for deletion after 90 days without an update by default; the configured server retention setting may change this period. Deleting a conversation from chat history currently hides it from your history but does not immediately erase the administrator's copy. Booking records are kept while needed to handle the request and related business or legal records; records marked for deletion are automatically purged after 30 days. Contact and booking notifications are automatically purged after 30 days. Some records may be retained when required by law or to resolve disputes.

Your choices and data requests
You may ask us to access, correct or erase personal information, withdraw consent where processing is based on consent, or raise a privacy concern. There is no customer account to delete at present. For deletion of a booking inquiry, contact submission or chat data, email the Grievance Officer using the contact details below with the information needed to locate the record. We will acknowledge grievances within 48 hours and resolve them within 30 days where applicable; privacy-rights requests will be handled within the timeframes required by applicable law.

Contact
The operator, business address and Grievance Officer contact details are published below. This policy may be updated when the app or its data practices change.`;

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy Policy"
      field="privacy"
      fallbackContent={privacyPolicy}
      supplementalContent={appPrivacyDisclosures}
    />
  );
}
