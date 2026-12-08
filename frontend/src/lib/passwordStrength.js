export function analyzePasswordStrength(pwd) {
  if (!pwd) {
    return {
      score: 0,
      label: 'Too Short',
      entropy: 0,
      poolSize: 0,
      hasLower: false,
      hasUpper: false,
      hasNumber: false,
      hasSymbol: false,
      isLongEnough: false,
      hasRepetitive: false,
      color: 'bg-outline-variant/30',
      textColor: 'text-text-faint',
      textBg: 'bg-surface-container border-outline-variant/20',
      width: 'w-0',
    };
  }

  const hasLower = /[a-z]/.test(pwd);
  const hasUpper = /[A-Z]/.test(pwd);
  const hasNumber = /[0-9]/.test(pwd);
  const hasSymbol = /[^a-zA-Z0-9]/.test(pwd);
  const isLongEnough = pwd.length >= 12;
  const hasRepetitive = /(.)\1\1/.test(pwd) || /123|abc|qwerty/i.test(pwd);

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasNumber) poolSize += 10;
  if (hasSymbol) poolSize += 32;
  if (poolSize === 0) poolSize = 1;

  const entropy = pwd.length * Math.log2(poolSize);

  let score = 0;
  if (isLongEnough) score += 1;
  if (hasLower && hasUpper) score += 1;
  if (hasNumber) score += 1;
  if (hasSymbol) score += 1;
  if (hasRepetitive && score > 0) score -= 1;

  let label = 'Very Weak';
  let color = 'bg-error-red';
  let textColor = 'text-error-red';
  let textBg = 'bg-error-red/10 border-error-red/20';
  let width = 'w-1/4';

  if (entropy >= 80 && score >= 3) {
    label = 'Extremely Secure';
    color = 'bg-success-green';
    textColor = 'text-success-green';
    textBg = 'bg-success-green/10 border-success-green/20';
    width = 'w-full';
  } else if (entropy >= 60 && score >= 2) {
    label = 'Strong';
    color = 'bg-primary';
    textColor = 'text-primary';
    textBg = 'bg-primary/10 border-primary/20';
    width = 'w-3/4';
  } else if (entropy >= 40) {
    label = 'Weak / Medium';
    color = 'bg-yellow-500';
    textColor = 'text-yellow-500';
    textBg = 'bg-yellow-500/10 border-yellow-500/20';
    width = 'w-1/2';
  }

  return {
    score,
    label,
    entropy,
    poolSize,
    hasLower,
    hasUpper,
    hasNumber,
    hasSymbol,
    isLongEnough,
    hasRepetitive,
    color,
    textColor,
    textBg,
    width,
  };
}
