
/**
 * Quantum Intelligence Quantitative Utility Library (v1.0)
 * Specialized financial math functions for risk assessment and performance auditing.
 */

export const calculateSharpeRatio = (returns: number[], riskFreeRate: number = 0.02): number => {
    if (returns.length < 2) return 0;
    const n = returns.length;
    const mean = returns.reduce((a, b) => a + b, 0) / n;
    const std = Math.sqrt(returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n);
    return std === 0 ? 0 : (mean - (riskFreeRate / 365)) / std;
};

export const calculateMaxDrawdown = (equityCurve: number[]): number => {
    if (equityCurve.length < 2) return 0;
    let maxDrawdown = 0;
    let peak = equityCurve[0];
    
    for (const val of equityCurve) {
        if (val > peak) peak = val;
        const drawdown = (peak - val) / peak;
        if (drawdown > maxDrawdown) maxDrawdown = drawdown;
    }
    return maxDrawdown;
};

export const calculateKellyCriterion = (winRate: number, riskRewardRatio: number): number => {
    // Kelly % = (bp - q) / b where b is odds, p is win rate, q is fail rate
    const p = winRate;
    const q = 1 - p;
    const b = riskRewardRatio;
    const f = (b * p - q) / b;
    return Math.max(0, f);
};
