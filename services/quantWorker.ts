/**
 * Quantum Trade Intelligence - Institutional Quant Worker
 * Refactored for BlackRock standards: Detrended Fluctuation Analysis (DFA)
 */

const getStandardDeviation = (data: number[]): number => {
  const n = data.length;
  if (n === 0) return 0;
  const mean = data.reduce((a, b) => a + b, 0) / n;
  const variance = data.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n;
  return Math.sqrt(variance);
};

// MULTI-SCALE DFA (Detrended Fluctuation Analysis)
// [EVIDENCE: DFA minimizes noise from long-term trends, isolating intrinsic correlation]
const calculateDFAHurst = (closePrices: number[]): number => {
  const n = closePrices.length;
  if (n < 64) return 0.5;

  // 1. Integrate the series (Profile)
  const mean = closePrices.reduce((a, b) => a + b, 0) / n;
  const profile = new Float64Array(n);
  let cumulativeSum = 0;
  for (let i = 0; i < n; i++) {
    cumulativeSum += (closePrices[i] - mean);
    profile[i] = cumulativeSum;
  }

  // 2. Define scales (N)
  const scales = [8, 16, 32, 64].filter(s => s <= n / 4);
  const fluctuations: number[] = [];

  for (const s of scales) {
    const numSegments = Math.floor(n / s);
    let segmentFluctuationSum = 0;

    for (let segment = 0; segment < numSegments; segment++) {
      const start = segment * s;
      const end = start + s;
      const xSegment = Array.from({length: s}, (_, i) => i);
      const ySegment = Array.from(profile.slice(start, end));
      
      // Linear Fit: y = mx + b
      let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
      for (let i = 0; i < s; i++) {
        sumX += xSegment[i];
        sumY += ySegment[i];
        sumXY += xSegment[i] * ySegment[i];
        sumXX += xSegment[i] * xSegment[i];
      }
      const m = (s * sumXY - sumX * sumY) / (s * sumXX - sumX * sumX);
      const b = (sumY - m * sumX) / s;

      let sqDiffSum = 0;
      for (let i = 0; i < s; i++) {
        const fitValue = m * i + b;
        sqDiffSum += Math.pow(ySegment[i] - fitValue, 2);
      }
      segmentFluctuationSum += (sqDiffSum / s);
    }
    fluctuations.push(Math.sqrt(segmentFluctuationSum / numSegments));
  }

  if (fluctuations.length < 2) return 0.5;

  // 3. Regression: log(Fluctuation) vs log(Scale)
  const logScales = scales.map(s => Math.log(s));
  const logFlucts = fluctuations.map(f => Math.log(f));
  
  let sX = 0, sY = 0, sXY = 0, sXX = 0;
  const count = logScales.length;
  for (let i = 0; i < count; i++) {
    sX += logScales[i];
    sY += logFlucts[i];
    sXY += logScales[i] * logFlucts[i];
    sXX += logScales[i] * logScales[i];
  }
  
  const alpha = (count * sXY - sX * sY) / (count * sXX - sX * sX);
  return Math.max(0, Math.min(1.5, alpha)); // DFA alpha ~ Hurst
};

const runSpectralAnalysis = (data: number[]) => {
    const n = data.length;
    if (n < 20) return { dominantPeriod: 0, signalToNoiseRatio: 0, isCyclic: false, spectralEntropy: 1 };
    
    let maxMag = 0, domPeriod = 0, totalEnergy = 0;
    const magnitudes = [];

    // Periodogram
    for (let period = 4; period < n / 2; period++) {
        let real = 0, imag = 0;
        const freq = (2 * Math.PI) / period;
        for (let i = 0; i < n; i++) {
            real += data[i] * Math.cos(freq * i);
            imag += data[i] * Math.sin(freq * i);
        }
        const mag = Math.sqrt(real * real + imag * imag);
        magnitudes.push(mag);
        totalEnergy += mag;
        if (mag > maxMag) { maxMag = mag; domPeriod = period; }
    }
    
    const snr = maxMag / (totalEnergy / magnitudes.length || 1);
    
    return {
        dominantPeriod: domPeriod,
        signalToNoiseRatio: snr,
        isCyclic: snr > 3.8, // Institutional cyclic threshold
        spectralEntropy: magnitudes.reduce((acc, m) => acc + (m/totalEnergy) * Math.log(m/totalEnergy || 1), 0) * -1
    };
};

const calculatePearsonCorrelation = (x: number[], y: number[]): number => {
  const n = Math.min(x.length, y.length);
  if (n < 2) return 0;
  const muX = x.slice(0, n).reduce((a, b) => a + b, 0) / n;
  const muY = y.slice(0, n).reduce((a, b) => a + b, 0) / n;
  let num = 0, denX = 0, denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - muX, dy = y[i] - muY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  return num / (Math.sqrt(denX * denY) || 1);
};

self.onmessage = (e: MessageEvent) => {
  const { type, payload, id } = e.data;

  if (type === 'CALCULATE_REGIME') {
    const { symbol, candles } = payload;
    const closePrices = candles.map((c: any) => c.close);
    const returns = closePrices.slice(-30).map((p: number, i: number, arr: number[]) => i > 0 ? (p - arr[i-1])/arr[i-1] : 0);
    
    const hurst = calculateDFAHurst(closePrices);
    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / returns.length;
    
    self.postMessage({
      type: 'REGIME_RESULT',
      id,
      payload: { 
        symbol, 
        hurst, 
        garchVol: Math.sqrt(variance),
        spectral: runSpectralAnalysis(closePrices) 
      }
    });
  }

  if (type === 'CALCULATE_CORRELATION_MATRIX') {
    const { assetHistory } = payload;
    const symbols = Object.keys(assetHistory);
    const matrix: any = {};

    for (const base of symbols) {
      matrix[base] = {};
      for (const target of symbols) {
        if (base === target) matrix[base][target] = 1.0;
        else matrix[base][target] = calculatePearsonCorrelation(assetHistory[base], assetHistory[target]);
      }
    }

    self.postMessage({
      type: 'CORRELATION_MATRIX_RESULT',
      id,
      payload: { matrix }
    });
  }
};