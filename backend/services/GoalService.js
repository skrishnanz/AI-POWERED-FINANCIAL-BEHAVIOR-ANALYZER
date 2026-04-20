class GoalService {
  /**
   * Calculate required monthly savings and completion rate.
   */
  calculateMetrics(target_amount, saved_amount, deadline_date) {
    const today = new Date();
    const deadline = new Date(deadline_date);
    const months = (deadline.getFullYear() - today.getFullYear()) * 12 + (deadline.getMonth() - today.getMonth());
    
    let monthly_required = 0;
    if (months > 0) {
      monthly_required = (target_amount - saved_amount) / months;
    } else if (target_amount > saved_amount) {
      monthly_required = target_amount - saved_amount; // Due immediately
    }

    const completion_rate = target_amount > 0 ? (saved_amount / target_amount) * 100 : 0;

    return {
      monthly_required: Math.max(0, Math.round(monthly_required)),
      completion_rate: Math.min(100, Math.max(0, completion_rate)).toFixed(1)
    };
  }
}

module.exports = new GoalService();
