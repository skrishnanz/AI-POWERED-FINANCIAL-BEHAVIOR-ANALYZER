class InvestmentService {
  /**
   * SIP Formula: M = P × [((1+r)^n - 1)/r] × (1+r)
   * Where r = expected_return / 12 / 100
   * n = duration (months)
   */
  calculateSIP(monthly_amount, expected_return_annual_percentage, duration_months) {
    const P = monthly_amount;
    const r = (expected_return_annual_percentage / 100) / 12;
    const n = duration_months;

    let totalInvestment = P * n;
    let expectedCorpus = 0;

    if (r === 0) {
      expectedCorpus = totalInvestment;
    } else {
      expectedCorpus = P * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    }

    return {
      total_investment: Math.round(totalInvestment),
      expected_corpus: Math.round(expectedCorpus),
      wealth_gained: Math.round(expectedCorpus - totalInvestment)
    };
  }
}

module.exports = new InvestmentService();
