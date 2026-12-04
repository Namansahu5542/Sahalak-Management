export function getMarketCities(markets) {
  return [...new Set(markets.map((market) => market.city).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
}

export function filterMarkets(markets, { query = "", city = "all" } = {}) {
  const term = query.trim().toLocaleLowerCase();
  return markets.filter((market) => {
    const matchesCity = city === "all" || market.city === city;
    const matchesQuery = !term || [market.name, market.areaName, market.city]
      .filter(Boolean).some((value) => value.toLocaleLowerCase().includes(term));
    return matchesCity && matchesQuery;
  });
}
