// Mock rule-based assistant. To connect a real AI backend later, replace the body of
// getReply() with a fetch() to YOUR server (never put an API key in frontend code).

export const SUGGESTED_QUERIES = ['Our services', 'Our platforms', 'Talk to a human'];

const RULES = [
  {
    test: /(service|cloud|software|ai\b|automation|devops)/i,
    reply:
      'We deliver Cloud Solutions, Custom Software, AI & Automation, DevOps & CI/CD, Cybersecurity Solutions, and Mobile App Development. Visit the Services section to explore each capability.',
  },
  {
    test: /(platform|bytalk|student|product)/i,
    reply:
      'Our platform catalogue currently includes BYTALK, Student Email Blast, AI-Powered Solutions and Custom Enterprise Platforms. Some product details are still being confirmed; open the Platforms section to review each brief.',
  },
  {
    test: /(human|talk|contact|enquiry|inquiry|call|office|address|reach)/i,
    reply:
      'I can point you to our team. Use Customer Enquiry in the menu, or visit our Pune Center of Excellence: Office 122, Gera Imperium, Opposite Wipro Circle, Hinjawadi Phase 2, Pune 411057.',
  },
  {
    test: /(cost|price|pricing|estimate|quote|budget)/i,
    reply:
      'Our team provides a 48-hour feasibility and cost estimation, with a mutual NDA signed before the first session. Book a scoping call from the announcement panel or the Customer Enquiry option.',
  },
  {
    test: /(career|job|hiring|role|opening|vacanc)/i,
    reply:
      'We are hiring a Staff Distributed Systems Architect (Go, Rust, Kafka, Pune / Hybrid) and a Lead AI/ML Research Engineer (PyTorch, vLLM, on-premise LLM). Check Careers for open requisitions.',
  },
  {
    test: /(iso|secur|complian|certif|nda)/i,
    reply: 'AparaiTech is ISO 27001 and 9001 certified, MSME registered, and every engagement is covered by a mutual NDA.',
  },
];

const FALLBACK =
  'Thanks for your question. I can help with our services, our live platforms, careers or contacting the team. Which would you like to know more about?';

const API_URL = import.meta.env.VITE_CHAT_API_URL;
let history = [];

async function mockReply(message) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  const rule = RULES.find((r) => r.test.test(message));
  return rule ? rule.reply : FALLBACK;
}

async function ragReply(message) {
  const question = message.trim().slice(0, 500);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 40000);

  try {
    const res = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, history: history.slice(-6) }),
      signal: controller.signal,
    });

    if (res.status === 429) {
      return 'You are sending messages too quickly. Please wait a moment.';
    }

    if (!res.ok) {
      return await mockReply(question);
    }

    const data = await res.json();
    const answer = (data.answer || '').replace(/\*\*/g, '');
    history.push(
      { role: 'user', content: question },
      { role: 'assistant', content: answer }
    );
    history = history.slice(-6);
    return answer;
  } catch {
    return await mockReply(question);
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function getReply(message) {
  return API_URL ? ragReply(message) : mockReply(message);
}
