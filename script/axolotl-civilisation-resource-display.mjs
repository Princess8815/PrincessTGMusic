// Whole stock counts are presentation only. The economy still tracks fractional resources.
const whole=new Intl.NumberFormat("en-US",{maximumFractionDigits:0});
const compact=new Intl.NumberFormat("en-US",{notation:"compact",maximumFractionDigits:0,roundingMode:"trunc"});
export function cityResourceTotal(amount,capacity){
  const values=capacity===null?[amount]:[amount,capacity];
  const exact=values.map(n=>whole.format(Math.floor(n))).join(" / ");
  const text=exact.length>19?values.map(n=>compact.format(Math.floor(n))).join(" / "):exact;
  return {text,exact,wide:text.length>9};
}

export function cityResourceRate(rate){
  if(rate===0)return "0/s";
  const sign=rate>0?"+":"−",size=Math.abs(rate);
  if(Number.isInteger(size))return sign+whole.format(size)+"/s";
  if(size>=1/60)return sign+whole.format(size*60)+"/min";
  if(size>=1/3600)return sign+whole.format(size*3600)+"/h";
  return sign+"<1/h";
}
