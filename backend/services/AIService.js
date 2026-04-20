const axios = require('axios');

// ─── Simple in-memory cache ───────────────────────────────────────────────────
const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getCached(key) {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.ts < CACHE_TTL_MS) return entry.val;
  cache.delete(key);
  return null;
}

function setCache(key, val) {
  cache.set(key, { val, ts: Date.now() });
}

// ─── Request queue / throttle ────────────────────────────────────────────────
let _inFlight = false;
let _queue    = [];
const MIN_DELAY_MS = 400; // 400ms between requests (was 1200ms — too slow)

function enqueue(fn) {
  return new Promise((resolve, reject) => {
    _queue.push({ fn, resolve, reject });
    drainQueue();
  });
}

async function drainQueue() {
  if (_inFlight || _queue.length === 0) return;
  _inFlight = true;
  const { fn, resolve, reject } = _queue.shift();
  try {
    const result = await fn();
    resolve(result);
  } catch (err) {
    reject(err);
  } finally {
    setTimeout(() => {
      _inFlight = false;
      drainQueue();
    }, MIN_DELAY_MS);
  }
}

// ─── AIService class ──────────────────────────────────────────────────────────
class AIService {
  constructor() {
    this.apiUrl = 'https://api.groq.com/openai/v1/chat/completions';
    this.model  = 'llama-3.3-70b-versatile';
  }

  // ── Core Groq call with retry on 429 ────────────────────────────────────────
  async invokeGroq(prompt, opts = {}) {
    if (!process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY is missing');

    const maxRetries = opts.maxRetries ?? 1;
    const maxTokens  = opts.maxTokens  ?? 1024;

    const doRequest = async (attempt) => {
      try {
        const response = await axios.post(
          this.apiUrl,
          {
            model:       this.model,
            messages:    [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens:  maxTokens,
          },
          {
            headers: {
              Authorization:  `Bearer ${process.env.GROQ_API_KEY}`,
              'Content-Type': 'application/json',
            },
            timeout: 12000, // 12s hard timeout (was 20s)
          }
        );

        if (!response.data?.choices?.[0]?.message) {
          throw new Error('Invalid response format from Groq API');
        }

        return response.data.choices[0].message.content;

      } catch (err) {
        const status = err?.response?.status;

        if (status === 429 && attempt < maxRetries) {
          // Short wait — 2s first retry, 4s second (was exponentially huge)
          const wait = 2000 * (attempt + 1);
          console.warn(`[AIService] Rate limited. Retrying in ${wait / 1000}s… (attempt ${attempt + 1})`);
          await new Promise(r => setTimeout(r, wait));
          return doRequest(attempt + 1);
        }

        console.error('[AIService] Groq API Error:', err?.response?.data?.error?.message || err.message);
        throw err;
      }
    };

    // Throttle via queue so we never hammer the API
    return enqueue(() => doRequest(0));
  }

  // ── Financial Advice ─────────────────────────────────────────────────────────
  async getFinancialAdvice(data) {
    // Use a cache key based on a digest of the data
    const cacheKey = 'advisor:' + JSON.stringify(data).length + ':' + (data.incomes?.length || 0);
    const cached = getCached(cacheKey);
    if (cached) return cached;

    try {
      const totalIncome   = (data.incomes   || []).reduce((s, i) => s + (i.amount || 0), 0);
      const totalExpenses = (data.expenses  || []).reduce((s, e) => s + (e.amount || 0), 0);
      const totalEMI      = (data.loans     || []).reduce((s, l) => s + (l.emi    || 0), 0);
      const totalInsurance= (data.insurances|| []).reduce((s, i) => s + (i.premium|| 0) / 12, 0);
      const totalOutflow  = totalExpenses + totalEMI + totalInsurance;
      const savings       = totalIncome - totalOutflow;
      const savingsRatio  = totalIncome > 0 ? ((savings / totalIncome) * 100).toFixed(1) : 0;
      const emiRatio      = totalIncome > 0 ? ((totalEMI / totalIncome) * 100).toFixed(1) : 0;

      const prompt = `You are an expert financial advisor. Based on this user's financial data:
- Monthly Income: Rs.${totalIncome}
- Total Expenses: Rs.${totalExpenses}
- Monthly EMI: Rs.${totalEMI}
- Monthly Insurance: Rs.${Math.round(totalInsurance)}
- Net Savings: Rs.${savings}
- Savings Ratio: ${savingsRatio}%
- EMI-to-Income Ratio: ${emiRatio}%
- Number of Active Loans: ${(data.loans || []).length}
- Number of Goals: ${(data.goals || []).length}
- Number of Assets: ${(data.assets || []).length}

Return ONLY a pure JSON object in this EXACT format, no markdown, no explanation:
{
  "score": <integer 0-100>,
  "isFallback": false,
  "risks": ["<risk1>", "<risk2>", "<risk3>"],
  "recommendations": ["<rec1>", "<rec2>", "<rec3>"],
  "insights": ["<insight1>", "<insight2>"]
}`;

      const text = await this.invokeGroq(prompt, { maxTokens: 800 });

      const jsonStart = text.indexOf('{');
      const jsonEnd   = text.lastIndexOf('}') + 1;
      if (jsonStart === -1 || jsonEnd === 0) throw new Error('No JSON in response');

      const result = JSON.parse(text.slice(jsonStart, jsonEnd));
      setCache(cacheKey, result);
      return result;

    } catch (err) {
      console.error('[AIService] Financial Advice Error:', err.message);
      return this._advisorFallback(data);
    }
  }

  // ── Deterministic fallback so the advisor never shows nothing ────────────────
  _advisorFallback(data) {
    const totalIncome   = (data.incomes   || []).reduce((s, i) => s + (i.amount || 0), 0);
    const totalExpenses = (data.expenses  || []).reduce((s, e) => s + (e.amount || 0), 0);
    const totalEMI      = (data.loans     || []).reduce((s, l) => s + (l.emi    || 0), 0);
    const totalOutflow  = totalExpenses + totalEMI;
    const savings       = totalIncome - totalOutflow;
    const savingsRatio  = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;
    const emiRatio      = totalIncome > 0 ? (totalEMI / totalIncome) * 100 : 0;

    let score = 60;
    const risks           = [];
    const recommendations = [];
    const insights        = [];

    if (savingsRatio >= 30)      { score += 15; insights.push(`Excellent savings ratio of ${savingsRatio.toFixed(1)}% — well above the 20% benchmark.`); }
    else if (savingsRatio >= 20) { score += 8;  insights.push(`Good savings ratio of ${savingsRatio.toFixed(1)}%. Keep maintaining this discipline.`); }
    else if (savingsRatio >= 10) { score -= 5;  risks.push(`Savings ratio is only ${savingsRatio.toFixed(1)}%. Target at least 20% of income.`); }
    else                         { score -= 15; risks.push(`Critical: savings ratio is ${savingsRatio.toFixed(1)}%. Immediate expense reduction needed.`); }

    if (emiRatio > 50)       { score -= 15; risks.push(`EMI-to-income ratio is dangerously high at ${emiRatio.toFixed(1)}%. Consider prepaying high-interest loans.`); }
    else if (emiRatio > 40)  { score -= 8;  risks.push(`EMI ratio of ${emiRatio.toFixed(1)}% is above the safe 40% threshold.`); }
    else if (emiRatio > 0)   { score += 5;  insights.push(`EMI ratio of ${emiRatio.toFixed(1)}% is within a healthy range.`); }

    if ((data.goals || []).length > 0)   { score += 5;  insights.push(`You have ${data.goals.length} financial goal(s) set. Stay consistent to achieve them.`); }
    if ((data.assets || []).length > 0)  { score += 5;  insights.push(`You have ${data.assets.length} asset(s) in your portfolio — great wealth building!`); }

    if (savings > 0) recommendations.push(`Invest Rs.${Math.round(savings * 0.5).toLocaleString()} monthly in a Nifty 50 Index Fund SIP.`);
    recommendations.push('Keep 3-6 months of expenses as an emergency fund in a liquid account.');
    recommendations.push('Review variable expenses monthly and target 5-10% reduction.');
    if (totalEMI > 0) recommendations.push('Consider making partial prepayments on your highest-interest loan to save on interest.');

    return {
      score:           Math.max(0, Math.min(100, score)),
      isFallback:      true,
      risks:           risks.length > 0 ? risks : ['Ensure you maintain an adequate emergency fund.'],
      recommendations: recommendations,
      insights:        insights.length > 0 ? insights : ['Add more financial data to get personalised insights.'],
    };
  }

  // ── Chat copilot ──────────────────────────────────────────────────────────────
  async chat(userId, message, contextData) {
    try {
      const totalIncome   = (contextData.incomes   || []).reduce((s, i) => s + (i.amount || 0), 0);
      const totalExpenses = (contextData.expenses  || []).reduce((s, e) => s + (e.amount || 0), 0);
      const totalEMI      = (contextData.loans     || []).reduce((s, l) => s + (l.emi    || 0), 0);
      const savings       = totalIncome - totalExpenses - totalEMI;

      const prompt = `You are a friendly, professional AI financial advisor chatbot for an Indian personal finance app.

User's financial snapshot:
- Monthly Income: Rs.${totalIncome || 'unknown'}
- Monthly Expenses: Rs.${totalExpenses || 'unknown'}
- Monthly EMI: Rs.${totalEMI > 0 ? totalEMI : 'none'}
- Net Savings: Rs.${totalIncome > 0 ? savings : 'unknown'}
- Active Loans: ${(contextData.loans || []).length}
- Financial Goals: ${(contextData.goals || []).length}

User's question: "${message}"

Instructions:
- Answer ONLY the user's question directly and concisely (2-4 sentences max).
- Use specific numbers from their data where relevant.
- If data is zero or missing, give general best-practice advice.
- Never use markdown formatting like ** or ##.
- End with one actionable next step.`;

      const reply = await this.invokeGroq(prompt, { maxTokens: 512 });
      return reply.replace(/\*\*/g, '').replace(/#+\s/g, '').trim();

    } catch (err) {
      console.error('[AIService] Chat Error:', err.message);
      return this._chatFallback(message, contextData);
    }
  }

  // ── Smart keyword-based chat fallback ─────────────────────────────────────────
  _chatFallback(message, contextData) {
    const msg = (message || '').toLowerCase();
    const totalIncome   = (contextData.incomes  || []).reduce((s, i) => s + (i.amount || 0), 0);
    const totalExpenses = (contextData.expenses || []).reduce((s, e) => s + (e.amount || 0), 0);
    const totalEMI      = (contextData.loans    || []).reduce((s, l) => s + (l.emi    || 0), 0);
    const savings       = totalIncome - totalExpenses - totalEMI;
    const savingsRatio  = totalIncome > 0 ? ((savings / totalIncome) * 100).toFixed(1) : 0;

    if (msg.includes('saving') || msg.includes('save')) {
      if (totalIncome > 0)
        return `Your current savings are Rs.${savings.toLocaleString()}/month (${savingsRatio}% ratio). The recommended target is 20% or higher. Try automating a SIP of at least Rs.${Math.round(totalIncome * 0.2).toLocaleString()} monthly.`;
      return 'Aim to save at least 20% of your monthly income. Automate your savings via a recurring SIP before spending.';
    }

    if (msg.includes('invest') || msg.includes('sip') || msg.includes('mutual fund')) {
      const sipAmount = totalIncome > 0 ? Math.round(savings * 0.5) : 5000;
      return `Start a monthly SIP of Rs.${sipAmount.toLocaleString()} in a Nifty 50 index fund. Over 10 years at 12% returns, this could grow to Rs.${Math.round(sipAmount * 230).toLocaleString()}. Consistency is key!`;
    }

    if (msg.includes('loan') || msg.includes('emi') || msg.includes('debt')) {
      if (totalEMI > 0)
        return `Your current monthly EMI is Rs.${totalEMI.toLocaleString()} (${totalIncome > 0 ? ((totalEMI/totalIncome)*100).toFixed(1) : '?'}% of income). Safe EMI limit is 40% of income. Focus on prepaying your highest interest loan first.`;
      return 'Keep your total EMI below 40% of your income. Prioritise clearing high-interest debt (above 12%) before investing.';
    }

    if (msg.includes('tax') || msg.includes('80c') || msg.includes('income tax')) {
      return 'Maximise your Section 80C limit of Rs.1.5 lakh via ELSS, PPF, or EPF. Add Section 80D for health insurance (up to Rs.25,000). NPS gives an additional Rs.50,000 deduction under 80CCD(1B).';
    }

    if (msg.includes('emergency') || msg.includes('fund')) {
      const emergencyNeeded = (totalExpenses + totalEMI) * 6;
      return `Your target emergency fund should be Rs.${emergencyNeeded.toLocaleString()} (6 months of expenses + EMI). Keep it in a liquid mutual fund or high-interest savings account so it earns while staying accessible.`;
    }

    if (msg.includes('budget') || msg.includes('expense') || msg.includes('spend')) {
      return `A healthy budget follows the 50/30/20 rule: 50% needs, 30% wants, 20% savings. Your current expense ratio is ${totalIncome > 0 ? ((totalExpenses/totalIncome)*100).toFixed(1) : '?'}%. Track your spending category by category in the Expense section to identify where to cut.`;
    }

    if (msg.includes('goal') || msg.includes('target') || msg.includes('plan')) {
      return "Set SMART financial goals: Specific, Measurable, Achievable, Relevant, Time-bound. Use the Goal Planner in this app to track your targets. Start with your most important goal and automate monthly contributions toward it.";
    }

    if (msg.includes('gold') || msg.includes('real estate') || msg.includes('property')) {
      return "A balanced portfolio includes 5-10% in Gold (via Sovereign Gold Bonds or Gold ETF for best returns with zero making charges). Real estate is illiquid — only invest if you plan to hold for 7+ years. Diversify across asset classes.";
    }

    return `Great question! Here is a key financial principle: ${totalIncome > 0 ? `With your income of Rs.${totalIncome.toLocaleString()}, aim to save Rs.${Math.round(totalIncome * 0.2).toLocaleString()} monthly (20%), keep EMI below Rs.${Math.round(totalIncome * 0.4).toLocaleString()} (40%), and build a Rs.${Math.round((totalExpenses + totalEMI) * 6).toLocaleString()} emergency fund.` : 'Save 20% of income, keep EMI below 40% of salary, maintain a 6-month emergency fund, and invest consistently in index funds.'} Ask me a more specific question for personalised advice!`;
  }

  // ── Receipt OCR ───────────────────────────────────────────────────────────────
  async extractReceipt(text, imageBase64, mimeType) {
    try {
      const prompt = `Extract receipt/bill details from this text and return ONLY valid JSON:
Text: ${text}

JSON format required:
{
  "name": "Merchant or Supplier name",
  "amount": <total amount as number>,
  "category": "One of: Food, Groceries, Utilities, Transport, Healthcare, Entertainment, Shopping, Education, Other",
  "date": "YYYY-MM-DD"
}`;
      const textResponse = await this.invokeGroq(prompt, { maxTokens: 256 });

      const jsonStart = textResponse.indexOf('{');
      const jsonEnd   = textResponse.lastIndexOf('}') + 1;
      if (jsonStart === -1 || jsonEnd === 0) throw new Error('No JSON in receipt response');

      return JSON.parse(textResponse.slice(jsonStart, jsonEnd));
    } catch (err) {
      console.error('[AIService] extractReceipt Error:', err.message);
      return { name: 'Manual Entry Required', amount: null, category: 'Other', date: new Date().toISOString().split('T')[0] };
    }
  }
}

module.exports = new AIService();