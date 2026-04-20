class AssetService {
  /**
   * Gold: API OR fallback growth 7%
   * Land: 8–12% appreciation
   * Vehicle: 10–15% depreciation
   */
  predictValue(assetType, current_value, years = 1) {
    let growth = 0;
    if (assetType === "Gold") {
      // Assuming API would be here, but we use fallback if no API
      growth = 0.07;
    } else if (assetType === "Land" || assetType === "House") {
      growth = 0.10; // avg of 8-12%
    } else if (assetType === "Vehicle" || assetType === "Car") {
      growth = -0.12; // avg of 10-15% depreciation
    } else {
      growth = 0.05; // generic 5%
    }

    const predicted_value = Math.round(current_value * Math.pow(1 + growth, years));
    return {
      current_value,
      predicted_value,
      growth_rate: growth
    };
  }
}

module.exports = new AssetService();
