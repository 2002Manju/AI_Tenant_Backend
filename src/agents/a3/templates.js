/**
 * Agent A3: Multi-Day Follow-up Sequence Templates Engine
 * Generates personalized Day 1, Day 3, and Day 7 re-engagement messages.
 */

export function generateSequenceMessage(lead, sequenceDay = 1, customOffer = "special 15% renewal discount") {
  const leadName = lead.name || "there";

  const templates = {
    1: {
      subject: `Hi ${leadName}, quick question regarding your account`,
      body: `Hi ${leadName},\n\nI noticed you inquired about our services recently. We are currently offering a ${customOffer} for active registrations this month.\n\nWould you have 5 minutes for a quick chat this week?\n\nBest regards,\nSales Advisory Team`,
      channel: "EMAIL_SMS"
    },
    3: {
      subject: `Following up on our earlier note, ${leadName}`,
      body: `Hi ${leadName},\n\nJust following up to see if you had any questions about the ${customOffer}. Our team is ready to help customize the plan to fit your requirements.\n\nReply directly to this message or call us anytime!`,
      channel: "EMAIL_SMS"
    },
    7: {
      subject: `Final follow-up: ${customOffer} ending soon`,
      body: `Hi ${leadName},\n\nThis is my final follow-up regarding the ${customOffer}. If you're still interested, please reply 'YES' and we'll reserve your pricing.\n\nHave a great week!`,
      channel: "EMAIL_SMS"
    }
  };

  const selected = templates[sequenceDay] || templates[1];

  return {
    sequenceDay,
    leadId: lead.leadId,
    recipient: lead.phone || lead.email,
    subject: selected.subject,
    messageBody: selected.body,
    channel: selected.channel,
    generatedAt: new Date().toISOString()
  };
}
