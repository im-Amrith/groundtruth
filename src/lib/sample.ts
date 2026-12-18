import { now, uid } from "./client";
import { parseTranscript } from "./transcript";
import type { Project } from "./types";

// Fictional demo data so anyone (judges included) can try the full loop
// without running real interviews. All people and businesses are invented.

const MARIE = `Founder: Thanks for taking the time. Could you walk me through the last time you made the staff schedule?
Marie: Sunday night, like every week. I sat at the bar after closing with a notebook and WhatsApp open. It took me about two and a half hours.
Founder: What made it take that long?
Marie: Students. Half my team are students and their availability changes every week. Exams, holidays. Then someone swaps a shift on WhatsApp and I don't see it.
Founder: What happened the last time that went wrong?
Marie: Two weeks ago, Saturday lunch, we were two people short. I worked the floor and the kitchen. We lost maybe 400 euros of covers because I closed the terrace.
Founder: Have you tried anything to fix it?
Marie: I tried a free app, Planday I think, for a month. The team didn't install it. They live on WhatsApp, so it died.
Founder: Do you pay for anything related to staff today?
Marie: My accountant charges me 90 euros a month extra to handle the hours for payroll because my sheets are a mess.
Founder: If you could wave a magic wand, what would change?
Marie: That the swaps happen where they already talk, on WhatsApp, and I just see the final schedule.
Founder: Who else should I talk to?
Marie: Karim at Le Comptoir, he has the same problem but worse, 22 staff.`;

const KARIM = `Founder: I'm building an app that automatically schedules restaurant staff. Would you use something like that?
Karim: Sure, that sounds great, honestly.
Founder: Don't you hate spending hours on the rota every week?
Karim: Yes, of course, everybody hates it.
Founder: So you'd pay maybe 30 euros a month for it?
Karim: Yeah, probably, why not. It's a good idea.
Founder: Great. How do you do it today?
Karim: My manager Sophie does it. I don't really touch it.
Founder: How long does it take her?
Karim: I don't know exactly. She never complained to me.
Founder: Would it help if it was on mobile?
Karim: Mobile is good, yes. Everything should be on mobile.`;

const LEA = `Founder: Tell me about how you plan shifts at the bakery.
Lea: Honestly it's simple. Same four people, same hours, for three years. I printed the schedule once and it's on the wall.
Founder: When did it last change?
Lea: When Paul left in spring. I fixed it in ten minutes.
Founder: What is the hardest part of running the bakery right now?
Lea: Flour prices and the energy bill. Staff is fine. My problem is margins, not planning.
Founder: Have you ever looked for a tool for scheduling?
Lea: No, never. I wouldn't pay for that, it's a piece of paper.`;

const THOMAS = `Founder: Can you tell me about the last week you built the schedule?
Thomas: Last Thursday. I use Google Sheets, a template I made. Maybe one hour a week, it's ok.
Founder: What happens when someone can't make a shift?
Thomas: They text me, I post in the team WhatsApp group, someone usually takes it. It's messy but it works.
Founder: How often does it not work?
Thomas: Once a month maybe someone doesn't show up. That hurts, I'm short on a Friday night.
Founder: What did you do about it?
Thomas: I started paying a 20 euro bonus for last-minute swaps. That costs me around 80 euros a month.
Founder: Have you looked at scheduling software?
Thomas: I looked at Skello. Too expensive and too complicated for 9 people. I need something smaller.`;

export function demoProject(): Project {
  const iv = (name: string, role: string, text: string) => ({
    id: uid(),
    name,
    role,
    source: "text" as const,
    consent: true,
    lines: parseTranscript(text),
    createdAt: now(),
  });
  return {
    id: uid(),
    name: "Demo: restaurant shift scheduling",
    idea:
      "A WhatsApp-first shift scheduling assistant for independent restaurants in Lyon with mostly student staff. Staff swap shifts in WhatsApp; the owner just approves and sees the final rota, which is exported for payroll.",
    icp: {
      description: "Owners or managers of independent restaurants and cafés (8-25 staff, many part-time students) in Lyon",
      osmTags: ["amenity=restaurant", "amenity=cafe"],
      customerKind: "business",
      location: "Lyon, France",
    },
    hypotheses: [
      { id: "H1", type: "customer", text: "Independent restaurant owners in Lyon with 8+ mostly part-time staff build the schedule themselves every week." },
      { id: "H2", type: "problem", text: "Building and fixing the weekly schedule takes them 2+ hours a week and causes understaffed shifts at least monthly." },
      { id: "H3", type: "solution", text: "Existing scheduling apps fail because staff won't leave WhatsApp, so owners fall back to paper, sheets and group chats." },
      { id: "H4", type: "willingness_to_pay", text: "They already spend money because of scheduling problems (payroll fixes, bonuses, lost covers) and would pay €30+/month to stop it." },
    ],
    prospects: [],
    interviews: [
      iv("Marie (demo)", "Owner, bistro, 14 staff", MARIE),
      iv("Karim (demo)", "Owner, brasserie, 22 staff", KARIM),
      iv("Léa (demo)", "Owner, bakery, 4 staff", LEA),
      iv("Thomas (demo)", "Manager, café-bar, 9 staff", THOMAS),
    ],
    runLog: [],
    createdAt: now(),
  };
}

// ---------------- Bengaluru demo (fictional) ----------------

const RAMESH = `Founder: Can you walk me through how you handled udhaar last week?
Ramesh: Every night after closing I sit with the khata notebook. Around 40 families take things on credit. Writing and checking takes me 30-40 minutes daily.
Founder: What happened the last time someone didn't pay?
Ramesh: Last Diwali one customer said he paid 2,300 rupees already. My notebook said no. We argued, I lost the customer. In total last year I think 6,000 rupees I never collected, I simply forgot who owed.
Founder: Have you tried anything to keep track?
Ramesh: My son installed Khatabook. It sends SMS reminders, but nobody reads SMS, bhai. Everyone is on WhatsApp. After two months I went back to the notebook.
Founder: How do you remind people today?
Ramesh: I send a WhatsApp voice note, very politely, otherwise they feel bad and go to the other shop.
Founder: Do you pay for any tool or service for the shop?
Ramesh: I pay 299 rupees a month for the billing software on the computer, only for GST.
Founder: Who else should I talk to?
Ramesh: Talk to Suresh in 4th Block, his shop is bigger.`;

const SURESH = `Founder: I am building a WhatsApp app that will automatically remind your customers to pay their udhaar. Will you use it?
Suresh: Haan, sounds nice. Very useful idea.
Founder: You must be losing a lot of money because of unpaid credit, no?
Suresh: Yes yes, everybody loses some.
Founder: So you would pay 199 rupees a month for this, right?
Suresh: Maybe, why not. If it is good.
Founder: Great. And it should support Kannada also?
Suresh: Kannada is good, yes.`;

const FATIMA = `Founder: Tell me about how customers pay at your store.
Fatima: Almost everything is UPI now. PhonePe, Google Pay. Cash maybe 15 percent.
Founder: When did someone last take goods on credit?
Fatima: We stopped udhaar after Covid. Too many people left the area without paying. Now only two old customers, I know them for 20 years, they pay on the 1st.
Founder: What takes most of your time running the store?
Fatima: Stock. Ordering from distributors, checking expiry dates. Credit is not my problem.`;

const LAKSHMI = `Founder: पिछली बार उधार का हिसाब आपने कैसे किया, बताइए?
Lakshmi: मैं Khatabook इस्तेमाल करती हूँ, तीन साल से। हर ग्राहक का नाम डाल देती हूँ, फ्री है।
Founder: पैसे वापस लेने में क्या दिक्कत आती है?
Lakshmi: याद दिलाना पड़ता है। महीने के आखिर में मैं खुद फोन करती हूँ, हर हफ्ते दो घंटे लग जाते हैं।
Founder: क्या आपने इसके लिए कभी पैसे खर्च किए हैं?
Lakshmi: नहीं, पैसे क्यों दूँ? Khatabook फ्री में काम कर रहा है।
Founder: सबसे बड़ा नुकसान कब हुआ था?
Lakshmi: पिछले साल एक परिवार 4,500 रुपये छोड़कर चला गया। फोन भी बंद था।`;

export function demoProjectIndia(): Project {
  const iv = (name: string, role: string, text: string) => ({
    id: uid(),
    name,
    role,
    source: "text" as const,
    consent: true,
    lines: parseTranscript(text),
    createdAt: now(),
  });
  return {
    id: uid(),
    name: "Demo: kirana credit (udhaar) in Bengaluru",
    idea:
      "A WhatsApp-based udhaar (credit) assistant for kirana stores in Bengaluru: the owner logs credit with a voice note, the assistant sends polite WhatsApp reminders in the customer's language, and shows who owes what.",
    icp: {
      description: "Owners of independent kirana / provision stores in Bengaluru who give goods on credit to regular customers",
      osmTags: ["shop=convenience", "shop=supermarket"],
      customerKind: "business",
      location: "Bengaluru, India",
    },
    hypotheses: [
      { id: "H1", type: "customer", text: "Kirana owners in Bengaluru give goods on credit (udhaar) to 30+ regular customers every month." },
      { id: "H2", type: "problem", text: "Tracking and collecting credit takes them 3+ hours a week, and they lose money every year to forgotten or disputed dues." },
      { id: "H3", type: "solution", text: "Free ledger apps don't solve collection because customers ignore SMS/app reminders; owners already chase dues on WhatsApp." },
      { id: "H4", type: "willingness_to_pay", text: "Owners already pay for shop software and would pay ₹199+/month for a tool that measurably increases collections." },
    ],
    prospects: [],
    interviews: [
      iv("Ramesh (demo)", "Owner, kirana store, Jayanagar", RAMESH),
      iv("Suresh (demo)", "Owner, provision store, 4th Block", SURESH),
      iv("Fatima (demo)", "Manager, supermarket, Indiranagar", FATIMA),
      iv("Lakshmi (demo, Hindi)", "Owner, kirana store, Malleshwaram", LAKSHMI),
    ],
    runLog: [],
    createdAt: now(),
  };
}
