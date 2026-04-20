class LoanService {
  /**
   * Processes an EMI payment enforcing the strict rules:
   * interest = remaining * rate
   * principal = emi - interest
   * remaining -= principal
   */
  processEMISplit(loan, paymentAmount) {
    let emi = paymentAmount || loan.emi;
    // Monthly interest (rate is annual percentage)
    let monthlyRate = (loan.interest_rate || 10) / 100 / 12;
    let interest = loan.remaining_amount * monthlyRate;
    
    let principal = 0;
    if (interest >= emi) {
      // Very bad loan, negative amortization or interest only
      interest = emi;
      principal = 0;
    } else {
      principal = emi - interest;
    }

    if (principal > loan.remaining_amount) {
      principal = loan.remaining_amount; // Cap it
      emi = principal + interest;
    }

    const newRemaining = Math.max(0, loan.remaining_amount - principal);

    return {
      interest_paid: Math.round(interest),
      principal_paid: Math.round(principal),
      total_emi: Math.round(emi),
      newRemaining: Math.round(newRemaining)
    };
  }
}

module.exports = new LoanService();
